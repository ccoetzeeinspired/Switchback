"""Offline close-up gallery from the saved scene, without modifying it."""
import bpy,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'out/genesis/human'
bpy.ops.wm.open_mainfile(filepath=str(root/'Genesis.blend'))
sc=bpy.context.scene
if 'cpu' in sys.argv:
 sc.cycles.device='CPU'
else:
 prefs=bpy.context.preferences.addons['cycles'].preferences
 for kind in ['HIP','OPTIX','CUDA','METAL']:
  try:
   devices=[d for d in prefs.get_devices_for_type(kind) if d.type==kind]
   if devices:
    prefs.compute_device_type=kind
    for d in prefs.devices:d.use=d==devices[0]
    sc.cycles.device='GPU'
    break
  except (TypeError,RuntimeError):pass
sc.render.use_persistent_data=True
sc.cycles.samples=20
sc.render.resolution_x=1620;sc.render.resolution_y=1080
for shot in ('Eyes','Grip','Face','Pockets','Jersey','Chase'):
 sc.frame_set(1)
 sc.camera=bpy.data.objects['Face' if shot=='Eyes' else shot]
 for o in bpy.data.objects:
  if o.name.startswith('Prism |'):o.hide_render=shot=='Eyes'
 sc.render.filepath=str(root/(shot+'.png'))
 bpy.ops.render.render(write_still=True)
