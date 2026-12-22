"""Close-range kit, garment compression and helmet hair for the texture study."""
def groom():
    from random import Random
    from math import sqrt
    rng=Random(740)
    for item in list(head.children):
        if item.name.startswith(('Hair | Lock','Hair | Temple','Hair | Nape')):
            bpy.data.objects.remove(item,do_unlink=True)
    palette=[mat('Groom | '+n,c,0,.47) for n,c in [
        ('Coffee','201515'),('Walnut','372321'),('Copper','573225'),('Amber','754931')]]
    pts=[];polys=[];tones=[]
    def strand(path,wide,tone):
        start=len(pts)
        for j,p in enumerate(path):
            tangent=path[min(j+1,7)]-path[max(0,j-1)]
            width=wide*(1-(j/7)**1.8)*.001+.000004
            edge=tangent.cross(V((0,1,0))).normalized()*width
            pts.extend((p-edge,p+edge,p+V((0,math.copysign(width*.72,p.y),0))))
            if j:
                a=start+(j-1)*3
                polys.extend([(a,a+2,a+5,a+3),(a+2,a+1,a+4,a+5)])
                tones.extend((tone,tone))
    for side in (-1,1):
        for bundle in range(170):
            temple=bundle<50
            u=rng.random()
            end_x=30+14*u if temple else -80+70*u
            end_z=(.14*(end_x-33)**2+.5 if temple else -28+20*u**2)-rng.uniform(0,8)
            bend=rng.uniform(-4,4)
            for k in range(24):
                x0=end_x+rng.gauss(0,1.8)
                z0=end_z+rng.gauss(0,2.6)
                height=rng.uniform(44,60)
                lift=rng.uniform(1.5,6.8)
                phase=rng.uniform(0,tau)
                line=[]
                for j in range(8):
                    t=j/7
                    z=height+(z0-height)*t
                    x=x0+(1-t)*(13 if temple else 19)+bend*sin(pi*t)+.65*sin(phase+6*t)
                    if temple:
                        y=74.5-.19*(x-30)+.036*z
                    else:
                        y=76*sqrt(max(.003,1-((x-5)/87)**2-((z-31)/115)**2))
                    y+=lift*(.52+.48*sin(pi*t))+.48*sin(phase+4*t)
                    line.append(V((x,side*y,z))*.001)
                strand(line,rng.uniform(.086,.225),rng.choices(range(4),[37,38,20,5])[0])
    hair=mesh('Groom | Swept fibres',pts,polys,palette[0])
    hair.parent=head
    for m in palette[1:]:hair.data.materials.append(m)
    for p,c in zip(hair.data.polygons,tones):p.material_index=c

def tailor():
    import numpy as np
    shell=bpy.data.objects['Apex | four-way stretch jersey']
    # A flat pattern in millimetres stays registered to the cloth when skinned.
    rest=shell.data.attributes.new('Tailor rest','FLOAT_VECTOR','POINT')
    for v in shell.data.vertices:rest.data[v.index].vector=v.co
    uv=shell.data.uv_layers.new(name='Cut')
    for loop in shell.data.loops:
        p=shell.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(.5+p.y/.8,(p.z-.1)/.8)
    size=1024
    y,z=np.meshgrid((np.arange(size)+.5)*800/size-400,(np.arange(size)+.5)*800/size+100)
    a=np.abs(y)
    # Tapered ridges with a shallow valley on the compression side.
    def fold(d,width):
        return np.exp(-(d/width)**2)-.42*np.exp(-((d+width*1.65)/width)**2)
    field=np.zeros_like(y)
    for mid,centre,tilt,length,width,amp in [
        (123,522,.48,62,7,1),(131,544,.63,57,5,.69),(146,570,.83,41,4,.55),
        (108,489,.27,54,6,.76),(98,405,-.3,70,9,.85),(85,370,-.21,69,8,.68),
        (96,336,-.41,80,6,1),(117,320,-.56,44,6,.6),(162,607,-.34,45,6,.44)]:
        s=a-mid
        d=z-centre-tilt*s-.0019*s*s+np.sin(.052*s+.08*y)*2
        field+=amp*fold(d,width)*np.exp(-(s/length)**2)
    for mid,tilt in [(223,-.24),(243,-.42),(264,-.36),(287,-.17)]:
        d=a-mid-tilt*(z-559)+3*np.sin(z*.057)
        field+=.67*fold(d,5)*np.exp(-((z-552)/44)**2)
    field*=np.clip((a-14)/38,0,1)*np.clip((318-a)/29,0,1)
    # Raised twin raglan seams are a permanent feature, independent of load.
    seam=a-84-.87*(680-z)+.0023*(620-z)**2
    tape=(np.exp(-((seam-3)/1.55)**2)+np.exp(-((seam+3)/1.55)**2))*np.exp(-((z-597)/102)**6)
    def packed(name,values):
        image=bpy.data.images.new(name,width=size,height=size,alpha=False)
        image.colorspace_settings.name='Non-Color'
        rgba=np.ones((size,size,4),dtype='f')
        rgba[:,:,:3]=np.clip(values[:,:,None],0,1)
        image.pixels.foreach_set(rgba.ravel());image.update();image.pack()
        return image
    creases=packed('Compression ridges',.5+.415*field)
    seam_map=packed('Twin needle seam',tape)
    sub=shell.modifiers.new('Fold resolution','SUBSURF')
    sub.subdivision_type='SIMPLE';sub.levels=sub.render_levels=2
    shell.modifiers.move(len(shell.modifiers)-1,len(shell.modifiers)-2)
    tex=bpy.data.textures.new('Diagonal gathers',type='IMAGE')
    tex.image=creases;tex.extension='EXTEND'
    for side,sign in [('R',-1),('L',1)]:
        region=shell.vertex_groups.new(name='Front '+side)
        for v in shell.data.vertices:
            x,y,z=v.co*1000
            weight=ease((x-(8 if abs(y)>190 else 28))/47)*ease((sign*y-6)/30)
            if weight:region.add([v.index],weight,'REPLACE')
        dis=shell.modifiers.new('Compression '+side,'DISPLACE')
        dis.texture=tex;dis.texture_coords='UV';dis.uv_layer=uv.name
        dis.vertex_group=region.name
        shell.modifiers.move(len(shell.modifiers)-1,len(shell.modifiers)-2)
        spans=reach_samples[side]
        for k,reach in enumerate(spans):
            slack=(max(spans)-reach)/max(.01,max(spans)-min(spans))
            dis.strength=.003+.006*slack
            dis.keyframe_insert(data_path='strength',frame=k+1)
    # Dedicated fabric materials keep textile relief off the underlying skin.
    for slot in shell.material_slots:
        m=slot.material.copy();slot.material=m
        nodes=m.node_tree.nodes;link=m.node_tree.links.new
        bs=nodes.get('Principled BSDF')
        coords=nodes.new('ShaderNodeUVMap');coords.uv_map=uv.name
        seam_tex=nodes.new('ShaderNodeTexImage');seam_tex.image=seam_map
        link(coords.outputs[0],seam_tex.inputs[0])
        noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=650
        noise.inputs['Detail'].default_value=1.5
        anchor=nodes.new('ShaderNodeAttribute');anchor.attribute_name='Tailor rest'
        link(anchor.outputs['Vector'],noise.inputs[0])
        normal=bs.inputs['Normal'].links[0].from_socket
        for height,distance in [(noise.outputs[0],.00043),(seam_tex.outputs[0],.0012)]:
            b=nodes.new('ShaderNodeBump');b.inputs['Distance'].default_value=distance
            b.inputs['Strength'].default_value=.65
            link(height,b.inputs['Height']);link(normal,b.inputs['Normal'])
            normal=b.outputs[0]
        link(normal,bs.inputs['Normal'])
        bs.inputs['Sheen Weight'].default_value=.24
    scene.frame_set(1)
groom()
tailor()
