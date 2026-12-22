"""Optional comparison against a saved Studio 02 scene, same lighting and cameras."""
from pathlib import Path
import bpy
from mathutils import Vector as V
src=Path(__file__).resolve().parent
out=src.parents[1]/'out/genesis'
bpy.ops.wm.open_mainfile(filepath=str(out/'motion/Rider.blend'))
scene=bpy.context.scene
def obj(name,data,pos):
 o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=pos
 return o
def camera(name,pos,aim,lens):
 o=obj(name,bpy.data.cameras.new(name),pos);o.data.lens=lens
 o.rotation_euler=(V(aim)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
for v in bpy.data.objects['Cyclorama'].data.vertices:
 v.co.x*=6
 if v.co.z>7:v.co.z=45
exec(compile((src/'shoot.py').read_text(),'shoot.py','exec'))
scene.render.use_persistent_data=True
scene.cycles.device='CPU'
scene.cycles.samples=10
scene.render.resolution_x=1152;scene.render.resolution_y=768
for title in ['Grip','Face','Pockets','Jersey','Chase']:
 scene.camera=shots[title]
 scene.render.filepath=str(out/'human'/('old'+title+'.png'))
 bpy.ops.render.render(write_still=True)
