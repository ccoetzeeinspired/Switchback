"""Bake a fixed-topology, bike-local vertex clip from the Genesis rig."""
exec(compile((src.parent/'apex'/'pattern.py').read_text(),'pattern.py','exec'),globals())
def bake():
    import numpy as np, struct
    dest=src.parents[1]/'out'/'Apex90'/'Saved'
    dest.mkdir(parents=True,exist_ok=True)
    # The base skin carries the same continuous suit pattern as the shell.
    # Keep the sewn panels but omit the duplicate fabric under them.
    parts=[body,bpy.data.objects['Apex | jersey tailoring']]
    for obj0 in list(head.children):
        if obj0.type=='MESH' and obj0.name.startswith(('Apex | Shell','EPS undercut','Hair |','Temple strap','Jaw strap','Rear strap','Chin buckle','Prism | Solar','Fit cradle','Occipital dial')):
            parts.append(obj0)
    for side in ('R','L'):
        for part in bpy.data.objects['Pedal.'+side].children:
            if part.type=='MESH' and part.name.startswith(('Carbon | bevelled','Upper |','Toe shield','Closure | padded','Heel | bonded','Dial | rim')):
                parts.append(part)
    parts.sort(key=lambda item:item.name)
    for part in parts:
        for mod in part.modifiers:
            if mod.type in ('SUBSURF','BEVEL','SOLIDIFY'):mod.show_viewport=False
    # Preserve animation but drop the high-density portrait accessories.
    for part in bpy.data.objects:
        if part.type=='MESH' and part not in parts:part.hide_viewport=True
    garment,swatches,remap=cut_pattern(body.data,np)
    batches=[];indices=[];colors=[]
    for frame in range(1,21):
        scene.frame_set(frame)
        deps=bpy.context.evaluated_depsgraph_get()
        inv=rocker.matrix_world.inverted()
        frame_data=[]
        for part in parts:
            ob=part.evaluated_get(deps)
            data=ob.data
            count=len(data.vertices)
            if frame==1:
                assert len(part.data.vertices)==count,part.name
                if part==body:
                    indices.extend(tuple(len(colors)+k for k in face) for face in garment)
                for poly in ([] if part==body else part.data.polygons):
                    ids=poly.vertices[:]
                    indices.extend((len(colors)+ids[0],len(colors)+ids[j],len(colors)+ids[j+1]) for j in range(1,len(ids)-1))
                    if 'strap' in part.name:
                        indices.extend((len(colors)+ids[0],len(colors)+ids[j+1],len(colors)+ids[j]) for j in range(1,len(ids)-1))
                if part==body:colors.extend(swatches)
                else:
                    table=[]
                    for m in part.data.materials:
                        rgb=tuple(round(255*min(1,max(.0,c))**.4545) for c in m.diffuse_color[:3])
                        table.append((*rgb,1 if m.name.startswith(('Apex | deep petrol','Apex | pocket knit')) else 0))
                    vals=[table[0]]*count
                    for p in data.polygons:
                        if p.material_index:
                            for k in p.vertices:vals[k]=table[p.material_index]
                    if part.name.startswith('Prism | Solar'):
                        for vertex in data.vertices:
                            t=max(0,min(1,vertex.co.z/.06))
                            vals[vertex.index]=(int(99+153*t),int(17+130*t*t),int(49-29*t),0)
                    colors.extend(vals)
            transform=np.array(inv@ob.matrix_world)
            co=np.empty(count*3,dtype='f');normal=np.empty_like(co)
            data.vertices.foreach_get('co',co);data.vertices.foreach_get('normal',normal)
            pos=co.reshape(-1,3)@transform[:3,:3].T+transform[:3,3]
            n=normal.reshape(-1,3)@np.linalg.inv(transform[:3,:3])
            n/=np.maximum(1e-8,np.linalg.norm(n,axis=1,keepdims=True))
            values=np.column_stack((pos*10000,n*32767))*[1,-1,1,1,-1,1]
            frame_data.append(remap(values) if part==body else values)
        batch=np.vstack(frame_data)
        assert len(batch)==len(colors) and np.isfinite(batch).all() and np.max(abs(batch))<32768
        batches.append(np.rint(batch).astype('<i2').tobytes())
    header=struct.pack('<4sIII',b'SB90',len(colors),len(indices)*3,20)+np.array(colors,dtype='u1').tobytes()+np.array(indices,dtype='<u4').tobytes()
    print('Baked',len(colors),'vertices',len(indices),'triangles',flush=True)
    (dest/('up.clip' if 'up' in args else 'down.clip')).write_bytes(header+b''.join(batches))
bake()
