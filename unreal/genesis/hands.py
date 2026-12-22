"""Deform the existing weighted hand topology around the brake hoods."""
def _fit_grips():
    # Rest-space knuckle centres and target joints, in wrist-local mm.
    # Mirror the right hand into this system so positive Y is always outboard.
    source = [
        [(32,-30,0),(65,-56,1),(92,-83,-4),(118,-104,-9)],
        [(117,-26,-20),(147,-37,-32),(168,-49,-43),(192,-60,-54)],
        [(113,-6,-39),(145,-15,-62),(168,-22,-79),(193,-28,-93)],
        [(99,9,-54),(127,6,-78),(147,3,-96),(171,-2,-116)],
        [(82,18,-69),(101,18,-89),(112,16,-104),(127,12,-119)],
    ]
    # Thumb opposes the palm inside the hood. Index and middle curl onto
    # the lever, ring and little finger close beneath the bar.
    target = [
        [(23,-19,0),(40,-38,-13),(56,-42,-36),(60,-32,-56)],
        [(84,-12,3),(104,-9,-8),(115,-8,-24),(115,-10,-44)],
        [(78,10,-16),(103,12,-30),(111,11,-49),(103,6,-67)],
        [(64,18,-31),(83,17,-49),(84,11,-68),(70,3,-79)],
        [(48,19,-44),(59,17,-61),(59,10,-75),(49,1,-82)],
    ]
    # Each phalanx has its own rigid rotation and longitudinal scale.
    transforms={}
    for finger,(src_pts,dst_pts) in enumerate(zip(source,target),1):
        for k in range(3):
            a,b=map(V,src_pts[k:k+2])
            c,d=map(V,dst_pts[k:k+2])
            axis=(b-a).normalized()
            transforms['finger%d-%d'%(finger,k+1)]=(a,c,axis,(b-a).rotation_difference(d-c),(d-c).length/(b-a).length)
    influence=defaultdict(list)
    for name,weights in w.items():
        if name[:-2] in transforms:
            for i,weight in weights:
                if i<13380 and weight>0:
                    influence[i].append((transforms[name[:-2]],weight))
    detail=body.data.attributes.new('Glove panels','FLOAT','POINT')
    for side,suffix in ((1,'.L'),(-1,'.R')):
        origin=joint('wrist'+suffix)
        direction=(joint('finger3-1'+suffix)-origin).rotation_difference(V((.076,0,-.024)))
        for i,weight in groups['hand'+suffix].items():
            if weight<=0:
                continue
            v=body.data.vertices[i]
            p=direction@((v.co-origin)*1000)
            p.y*=side
            x,y,z=p
            # Narrow the distal palm progressively. The transition starts
            # at the wrist rather than pinching the forearm at the cuff.
            t=ease((x+10)/70)
            palm=p.lerp(V((.715*x+.10*z,.71*y+10,.70*z+11)),t)
            fitted=V()
            amount=0.
            for (a,c,axis,rotation,length),k in influence[i]:
                delta=p-a
                axial=axis*delta.dot(axis)
                fitted+=(c+rotation@(axial*length+(delta-axial)*.73))*k
                amount+=k
            fitted+=palm*(1.-amount)
            # Keep a channel between thumb and fingers for the rubber hood.
            if 27<fitted.x<105:
                h=ease((fitted.x-27)/14)*ease((105-fitted.x)/12)
                u=ease((fitted.x-35)/63)
                cy=-13+3*u
                cz=-59+32*u
                normal=V((0.,fitted.y-cy,fitted.z-cz))
                if .001<normal.length<21:
                    fitted+=normal.normalized()*((21-normal.length)*h)
            fitted.y*=side
            v.co=origin+direction.inverted()@(fitted*.001)
            # Continuous coordinates for the glove knit, independent of
            # the steering pose and of mesh subdivision.
            detail.data[i].value=max(0.,min(1.,(.5*y+x+24)/220))*min(1.,weight*2)
    # Release local tension in the web between the opposed thumb and palm.
    # Leave undistorted edges alone, preserving the nail and fingertip shape.
    seams=[]
    for edge in body.data.edges:
        i,j=edge.vertices
        if i in influence or j in influence:
            seams.append((i,j,(vertices[i]-vertices[j]).length*1.45))
    for _ in range(4):
        offsets=defaultdict(V)
        for i,j,limit in seams:
            delta=body.data.vertices[j].co-body.data.vertices[i].co
            if delta.length>limit:
                share=delta.normalized()*((delta.length-limit)*.36)
                offsets[i]+=share
                offsets[j]-=share
        for i,offset in offsets.items():
            body.data.vertices[i].co+=offset
    body.data.update()


def glove_details():
    # Add bands to the existing material instead of rigid geometry. The
    # underlying glove follows the wrist through seated and standing poses.
    tree=body.data.materials[5].node_tree
    inp=tree.nodes.get('Principled BSDF').inputs['Base Color']
    old=inp.links[0].from_socket
    coord=tree.nodes.new('ShaderNodeAttribute')
    coord.attribute_name='Glove panels'
    layer=tree.nodes.new('ShaderNodeValToRGB')
    ramp=layer.color_ramp
    ramp.interpolation='LINEAR'
    ramp.elements[0].color=glove.diffuse_color
    ramp.elements[1].color=glove.diffuse_color
    panel=(.024,.055,.069,1)
    for at,color in ((.19,glove.diffuse_color),(.2,panel),(.295,panel),
                     (.298,orange.diffuse_color),(.318,orange.diffuse_color),(.321,panel),
                     (.338,panel),(.341,white.diffuse_color),(.347,white.diffuse_color),
                     (.35,panel),(.485,panel),(.496,glove.diffuse_color),
                     (.62,glove.diffuse_color),(.64,(.019,.026,.04,1))):
        ramp.elements.new(at).color=color
    tree.links.new(coord.outputs['Fac'],layer.inputs['Fac'])
    mask=tree.nodes.new('ShaderNodeAttribute')
    mask.attribute_name='Pattern'
    threshold=tree.nodes.new('ShaderNodeMath')
    threshold.operation='GREATER_THAN'
    threshold.inputs[1].default_value=(11.77+10)/26
    tree.links.new(mask.outputs['Fac'],threshold.inputs[0])
    mix=tree.nodes.new('ShaderNodeMixRGB')
    tree.links.new(threshold.outputs[0],mix.inputs[0])
    tree.links.new(old,mix.inputs[1])
    tree.links.new(layer.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],inp)


_fit_grips()
