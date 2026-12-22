"""Export the studio bicycle as a portable static GLB."""
import bpy
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'out/genesis'
bpy.ops.wm.open_mainfile(filepath=str(out/'Veyra.blend'))
bpy.ops.object.select_all(action='DESELECT')
floor=bpy.data.collections['Studio']
for o in bpy.context.scene.objects:
 if floor not in o.users_collection and o.type in {'MESH','EMPTY','CURVE','FONT'}:
  o.select_set(True)
  if o.type=='MESH':bpy.context.view_layer.objects.active=o
bpy.ops.object.convert(target='MESH')
for o in bpy.context.scene.objects:
 if o.type=='EMPTY':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'Veyra.glb'),use_selection=True,export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_apply=True)
