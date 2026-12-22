"""Matched cameras for 7.4 and 7.5, independent of either rider's motion."""
import bpy, math
from mathutils import Vector

def setup(scene):
    camera=bpy.data.objects['Breath'].copy()
    camera.data=camera.data.copy()
    camera.name='Wheel view'
    camera.animation_data_clear()
    scene.collection.objects.link(camera)
    scene.camera=camera
    camera.data.lens=56
    for i in range(81):
        a=math.tau*i/80
        yaw=.52*(1-math.cos(a))
        aim=Vector((.115+.04*(1-math.cos(a)),0,1.35-.035*math.sin(a)**2))
        camera.location=aim+Vector((-1.97*math.cos(yaw),-1.97*math.sin(yaw),1.02-.16*(1-math.cos(a))))
        camera.rotation_euler=(aim-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.keyframe_insert(data_path='location',frame=i+1)
        camera.keyframe_insert(data_path='rotation_euler',frame=i+1)
    scene.frame_set(1)
    scene.render.resolution_x=1152
    scene.render.resolution_y=768
    scene.cycles.samples=8
    scene.render.use_persistent_data=True

def run(scene,dest,flags):
    name='old' if 'previous' in flags else 'new'
    dest.mkdir(exist_ok=True)
    if 'proof' in flags:
        for f in (1,31,41):
            scene.frame_set(f)
            scene.render.filepath=str(dest/(name+str(f)+'.png'))
            bpy.ops.render.render(write_still=True)
    if 'sequence' in flags:
        scene.render.filepath=str(dest/(name+'_'))
        bpy.ops.render.render(animation=True)
