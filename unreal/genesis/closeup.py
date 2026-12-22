"""Stabilised portrait orbit for Genesis 7.3."""
def close_camera():
    for name,power in [('Silk',86),('Edge',197),('Fill',21),('Eye light',9),('Cold rim',65)]:
        bpy.data.lights[name].energy=power
    bpy.data.lights['Edge'].color=(1,.84,.68)
    bpy.data.lights['Cold rim'].color=(.48,.78,1)
    cam=camera('Breath',(1,0,1),(0,0,0),78)
    for k in range(81):
        scene.frame_set(k+1)
        centre=bpy.data.objects['Helmet mount'].matrix_world.translation
        az=.61+.27*cos(tau*k/80)
        pos=centre+V((cos(az),-sin(az),-.015))*(1.39-.21*sin(tau*k/80)**2)
        cam.location=pos
        target=centre+V((.014,0,-.026+.006*sin(tau*k/40)))
        cam.rotation_euler=(target-pos).to_track_quat('-Z','Y').to_euler()
        cam.keyframe_insert(data_path='location',frame=k+1)
        cam.keyframe_insert(data_path='rotation_euler',frame=k+1)
    for item in bpy.data.objects:
        if item.name.startswith('Prism |'):item.hide_render=True;item.hide_set(True)
    for k,title in [(17,'Blink'),(44,'Eyes lead'),(55,'Glance')]:
        scene.timeline_markers.new(title,frame=k)
    scene.frame_set(1)
    scene.camera=cam
    return cam
breath_cam=close_camera()
def shoot_expression():
    scene.render.use_persistent_data=True
    if 'proof' in args:
        for f in (36,17,55,1):
            scene.frame_set(f)
            render(breath_cam,'proof'+str(f),960,640,9)
    if 'sequence' in args and 'texture' not in args:
        obj=bpy.data.objects
        keys=obj['Apex | race suit'].data.shape_keys.key_blocks
        traces=[]
        for frame in range(1,81):
            scene.frame_set(frame)
            traces.append([round(keys[name].value,4) for name in ['Lid sweep','Open jaw','Concentration']]+[
                round(math.degrees(obj[name].rotation_quaternion.to_euler().z if name=='Eye | Iris'
                                   else obj[name].rotation_euler.z),3)
                for name in ['Eye | Iris','Helmet mount']])
        (out/'curves.json').write_text(json.dumps(traces))
    if 'sequence' in args:
        scene.frame_set(1)
        scene.camera=breath_cam
        scene.render.resolution_x=1200;scene.render.resolution_y=800
        scene.cycles.samples=10
        scene.render.filepath=str(out/'take_')
        bpy.ops.render.render(animation=True)
