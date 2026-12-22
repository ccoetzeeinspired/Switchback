"""Offline close-up gallery from the saved scene, without modifying it."""
import bpy,sys
from pathlib import Path
base=Path(__file__).resolve().parents[2]/'out/genesis'
detail='texture' in sys.argv
root=base/('texture' if detail else 'human')
if 'transfer' in sys.argv:root=base/('texture' if 'previous' in sys.argv else 'transfer')
if detail and 'previous' in sys.argv:root=base/'expression'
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
if 'transfer' in sys.argv:
 sys.path.insert(0,str(Path(__file__).parent))
 import transfer
 if 'previous' in sys.argv:transfer.setup(sc)
 transfer.run(sc,base/'transfer',sys.argv)
else:sc.cycles.samples=20
sc.render.resolution_x=1620;sc.render.resolution_y=1080
if detail:
 from mathutils import Vector
 dest=base/'texture'
 prefix='before' if 'previous' in sys.argv else ''
 cam=bpy.data.objects['Breath'].copy()
 cam.data=cam.data.copy();cam.animation_data_clear()
 sc.collection.objects.link(cam)
 sc.camera=cam
 sc.render.resolution_x=1500;sc.render.resolution_y=1000
 if 'draft' in sys.argv:
  sc.cycles.samples=7;sc.render.resolution_percentage=62
 for name,frame,pos,aim in [
  ('Nape',1,(-.69,-.59,.06),(-.035,0,-.044)),
  ('Temple',1,(.23,-.66,-.01),(.05,0,.012)),
  ('Shoulder',36,(.60,-.91,.03),(-.161,-.119,-.157)),
  ('Knit',1,(1.08,-.61,-.40),(-.135,0,-.245)),
  ('Skin',44,(.67,-.39,-.04),(.094,0,-.018))]:
  sc.frame_set(frame)
  anchor=bpy.data.objects['Helmet mount'].matrix_world.translation
  cam.location=anchor+Vector(pos)
  cam.rotation_euler=(Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=str(dest/(prefix+name+'.png'))
  bpy.ops.render.render(write_still=True)
for shot in () if detail or 'transfer' in sys.argv else ('Eyes','Grip','Face','Pockets','Jersey','Chase'):
 sc.frame_set(1)
 sc.camera=bpy.data.objects['Face' if shot=='Eyes' else shot]
 for o in bpy.data.objects:
  if o.name.startswith('Prism |'):o.hide_render=shot=='Eyes'
 sc.render.filepath=str(root/(shot+'.png'))
 bpy.ops.render.render(write_still=True)
