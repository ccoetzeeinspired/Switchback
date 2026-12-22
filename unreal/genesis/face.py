"""Rider portrait details. Coordinates follow the same head mount as the helmet."""
def rider_portrait():
    from math import exp, sin, cos, sqrt, tau
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from random import Random
    rng=Random(713)
    root=Vector((.36,0,7.87))*scale
    def keep(o):
        o.parent=head
        return o
    def ease(t):
        t=max(0,min(1,t))
        return t*t*(3-2*t)
    def oval(x,y,w,h):
        return exp(-(x/w)**2-(y/h)**2)
    def beard(x,y,z):
        if x<28 or z>13 or z < -102:return 0.
        jaw=ease((.74*(y-34)-17-z)/14)*ease((z+104)/24)
        moustache=oval(y,z+22,22,6)
        return max(jaw,moustache)*ease((abs(z+38)-11+max(y-16,0))/9)

    # The point attributes move with the skinned mesh, including creases and
    # pores. Neither camera movement nor pedalling changes the noise field.
    body.data.attributes.new('Complexion','FLOAT_COLOR','POINT')
    body.data.attributes.new('Dermis','FLOAT_VECTOR','POINT')
    complexion=body.data.attributes['Complexion']
    position=body.data.attributes['Dermis']
    acting='expression' in args
    if acting:
        moisture=body.data.attributes.new('Moisture','FLOAT','POINT')
        # Creating an attribute can invalidate earlier RNA references.
        complexion=body.data.attributes['Complexion']
        position=body.data.attributes['Dermis']
    for i,v in enumerate(body.data.vertices):
        p=v.co-root
        position.data[i].vector=p
        x,y,z=p*1000
        y=abs(y)
        tone=Vector((.501,.216,.129))
        if z>-140:
            warmth=oval(y-43,z-5,21,18)*ease((x-76)/23)+.6*oval(y,z-1,19,16)*ease((x-122)/12)
            warmth+=.45*oval(y-87,z,10,27)
            tone+=Vector((.067,-.015,-.006))*warmth
            tone*=1-.24*oval(y-33,z-33,19,10)*ease((x-79)/25)
            tone=tone.lerp(Vector((.23,.137,.103)),beard(x,y,z)*.42)
            if x>101:
                dz=z+38
                mouth=ease((30-y)/8)*ease((10-abs(dz)+.65*exp(-((y-6)/4)**2))/3)
                tone=tone.lerp(Vector((.403,.102,.085)),mouth*.89)
                tone*=1-.68*mouth*oval(y,dz,34,1.7)
        if acting:
            moisture.data[i].value=ease((x-77)/27)*min(1.,
                oval(y-48,z-12,16,12)+oval(y-25,z-58,42,10)+oval(y,z-6,8,17))
        if 'texture' in args and z>-110:
            socket=oval(y-34,z-31,20,7)*ease((x-91)/15)
            tone*=1-.19*socket
            tone+=Vector((.035,-.018,-.013))*oval(y-47,z-6,19,21)*ease((x-87)/26)
        complexion.data[i].color=(*tone,1)
    for material in body.data.materials:
        if not material or not material.use_nodes:continue
        graph=material.node_tree
        new=graph.nodes.new
        link=graph.links.new
        socket=next(n for n in graph.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output).inputs['Surface']
        previous=socket.links[0].from_socket
        def attr(name,mode='Fac'):
            n=new('ShaderNodeAttribute');n.attribute_name=name
            return n.outputs[mode]
        def op(name,a,b):
            n=new('ShaderNodeMath');n.operation=name
            for k,s in enumerate([a,b]):
                if isinstance(s,(float,int)):n.inputs[k].default_value=s
                else:link(s,n.inputs[k])
            return n.outputs[0]
        collar=attr('Collar')
        fabric=attr('Pattern')
        mask=op('GREATER_THAN',collar,6.80)
        for lo,hi in [(-5.28,-1.96),(8.25,11.77)]:
            zone=op('MULTIPLY',op('GREATER_THAN',fabric,(lo+10)/26),op('LESS_THAN',fabric,(hi+10)/26))
            mask=op('MAXIMUM',zone,mask)
        uv=attr('Dermis','Vector')
        def texture(frequency):
            q=new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=frequency
            q.inputs['Detail'].default_value=2.2
            link(uv,q.inputs['Vector'])
            return q.outputs['Fac']
        shader=new('ShaderNodeBsdfPrincipled')
        shader.inputs['Subsurface Weight'].default_value=.125
        shader.inputs['Subsurface Scale'].default_value=.00155
        shader.inputs['Subsurface Radius'].default_value=(1,.46,.26)
        shader.inputs['Specular IOR Level'].default_value=.33
        variation=new('ShaderNodeMixRGB')
        variation.blend_type='MULTIPLY'
        variation.inputs[0].default_value=.78
        link(attr('Complexion','Color'),variation.inputs[1])
        link(op('ADD',.76,op('MULTIPLY',texture(245),.48)),variation.inputs[2])
        if 'texture' in args:
            pigment=new('ShaderNodeMixRGB')
            pigment.blend_type='MULTIPLY'
            pigment.inputs[0].default_value=.7
            link(variation.outputs[0],pigment.inputs[1])
            speckle=op('MAXIMUM',0,op('SUBTRACT',texture(530),.64))
            link(op('SUBTRACT',op('ADD',.79,op('MULTIPLY',texture(75),.42)),op('MULTIPLY',speckle,1.9)),pigment.inputs[2])
            link(pigment.outputs[0],shader.inputs['Base Color'])
        else:
            link(variation.outputs[0],shader.inputs['Base Color'])
        pores=texture(1940)
        if acting:
            # Skin-space microbeads on the upper cheeks, forehead and nose.
            cells=new('ShaderNodeTexVoronoi')
            cells.inputs['Scale'].default_value=210
            link(uv,cells.inputs['Vector'])
            bead=op('MAXIMUM',0,op('SUBTRACT',1,op('MULTIPLY',cells.outputs['Distance'],7)))
            sweat=op('MULTIPLY',attr('Moisture'),op('MULTIPLY',bead,texture(95)))
            coat=op('ADD',op('MULTIPLY',attr('Moisture'),.26),op('MULTIPLY',sweat,3))
            link(coat,shader.inputs['Coat Weight'])
            shader.inputs['Coat Roughness'].default_value=.16
            wet=new('ShaderNodeBump')
            wet.inputs['Distance'].default_value=.00065
            link(sweat,wet.inputs['Height'])
            link(wet.outputs['Normal'],shader.inputs['Coat Normal'])
        link(op('ADD',.36,op('MULTIPLY',pores,.26)),shader.inputs['Roughness'])
        bump=new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.42 if 'texture' in args else .21
        bump.inputs['Distance'].default_value=.00008
        link(pores,bump.inputs['Height'])
        link(bump.outputs[0],shader.inputs['Normal'])
        mix=new('ShaderNodeMixShader')
        link(mask,mix.inputs[0]);link(previous,mix.inputs[1]);link(shader.outputs[0],mix.inputs[2])
        link(mix.outputs[0],socket)

    sclera=mat('Eye | Porcelain','#c5b9a9',0,.25)
    iris=mat('Eye | Hazel','#514436',0,.22)
    fleck=mat('Eye | Copper','#87643a',0,.22)
    pupil=mat('Eye | Pupil','#0e0b0c',0,.14)
    limbus=mat('Eye | Limbus','#261e1b',0,.2)
    glint=mat('Eye | Catchlight','#fff7e8',0,.12)
    brow=mat('Brow | Walnut','#30211b',0,.58)
    fuzz=mat('Beard | Bronze','#46352d',0,.67)
    for side in (-1,1):
        center=Vector((.0976,side*.033,.0343))
        radius=.0155
        keep(ball("Eye | Globe",center,(radius,)*3,sclera))
        # Look ahead below the brow. Iris fibres lie on the corneal arc.
        gaze=Vector((1,-side*.035,.075)).normalized()
        across=Vector((0,0,1)).cross(gaze).normalized()
        up=gaze.cross(across)
        def cornea(r,a):
            return center+gaze*(sqrt(radius**2-r**2)+.00019)+r*(across*cos(a)+up*sin(a))
        rings=[.000001,.00275,.003,.00495,.00535,.00585]
        points=[cornea(r,k*tau/96) for r in rings for k in range(96)]
        quads=[]
        for row in range(len(rings)-1):
            for k in range(96):
                a=row*96+k;b=row*96+(k+1)%96
                quads.append((a,a+96,b+96,b))
        disk=keep(mesh("Eye | Iris",points,quads,iris))
        for m in (fleck,pupil,limbus):disk.data.materials.append(m)
        for f in disk.data.polygons:
            row=f.index//96
            f.material_index=2 if not row else 3 if row==4 else int(rng.random()<(.72 if row==1 else .29))
        keep(ball('Eye | Highlight',cornea(.002,2.2),(.00025,.00052,.00033),glint))

    # Fit short tapered hair ribbons to the relaxed neutral face, never to
    # a frame of the motion study. Work on a temporary copy for the BVH.
    ref=body.copy()
    ref.data=body.data
    ref.animation_data_clear()
    bpy.context.collection.objects.link(ref)
    try:
        for mod in list(ref.modifiers):
            if mod.type=='ARMATURE':ref.modifiers.remove(mod)
        deps=bpy.context.evaluated_depsgraph_get()
        tree=BVHTree.FromObject(ref,deps)
    finally:
        bpy.data.objects.remove(ref,do_unlink=True)
    def surface(y,z):
        pt,n,_,_=tree.ray_cast(root+Vector((.2,y*.001,z*.001)),Vector((-1,0,0)))
        if pt is None:return None
        return pt-root
    def hairs(name,strands,material):
        vs=[];fs=[]
        for a,b,width in strands:
            axis=(b-a).cross(Vector((1,0,0))).normalized()*width
            mid=a.lerp(b,.53)+Vector((width*.7,0,0))
            i=len(vs)
            vs.extend([a-axis,a+axis,mid-axis*.7,mid+axis*.7,b])
            fs.extend([(i,i+1,i+3,i+2),(i+2,i+3,i+4)])
        if vs:keep(mesh(name,vs,fs,material,False))
    strands=[]
    for side in (-1,1):
        for _ in range(840):
            t=rng.random()
            y=14+40*t
            z=49+5*sin(t*2.95)-3*t+rng.gauss(0,1.42)*(1-.45*t)
            root_h=surface(side*y,z)
            tip=surface(side*(y+rng.uniform(1.4,4)),z+2.1-4*t+rng.uniform(-.5,.5))
            if root_h and tip:
                strands.append((root_h+Vector((.00015,0,0)),tip+Vector((.00055,0,0)),.00013))
        if 'expression' in args:
            hairs('Brow | Swept strands' if side<0 else 'Brow | Left',strands,brow)
            strands=[]
        for i in range(80):
            t=i/79
            y=22+23*t
            z=34.5+4.35*sin(t*pi)+1.3*t
            base=surface(side*y,z)
            if base and base.x>.105:
                strands.append((base,base+Vector((.002,side*t*.0016,.0009+rng.random()*.001)),.00012))
        if 'expression' in args:
            hairs('Eye | Lashes',strands,brow)
            strands=[]
    hairs('Brow | Swept strands',strands,brow)
    strands=[]
    for _ in range(11000):
        y=rng.uniform(-72,72);z=rng.uniform(-93,6)
        if beard(100,abs(y),z)<rng.random():continue
        base=surface(y,z)
        if base and base.x>.036:
            end=base+Vector((.00028,.000004*y,-rng.uniform(.0002,.00075)))
            strands.append((base,end,.000071))
    hairs("Jaw | Stubble",strands,fuzz)


rider_portrait()
