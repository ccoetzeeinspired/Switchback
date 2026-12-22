"""Optional comparison against the first studio preview from the same camera."""
import bpy
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]/'out/genesis'
for file,label in [(root/'Rider.blend','before'),(root/'motion/Rider.blend','after')]:
 bpy.ops.wm.open_mainfile(filepath=str(file))
 scene=bpy.context.scene
 scene.frame_set(1)
 cam=scene.camera
 cam.location=(.205,-1.04,.468)
 cam.rotation_euler=(Vector((.067,-.107,.347))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=86
 scene.render.engine='BLENDER_WORKBENCH'
 scene.display.shading.light='STUDIO'
 scene.display.shading.color_type='MATERIAL'
 scene.display.shading.show_cavity=True
 scene.display.shading.show_object_outline=True
 scene.render.resolution_x=1040;scene.render.resolution_y=720
 scene.render.filepath=str(root/'motion'/(label+'.png'))
 bpy.ops.render.render(write_still=True)
