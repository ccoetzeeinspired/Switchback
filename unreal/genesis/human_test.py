"""Check the actual saved athlete, including skinned surfaces and contacts."""
import bpy, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import sys
textured='texture' in sys.argv
acting=textured or 'expression' in sys.argv
root=Path(__file__).resolve().parents[2]/'out/genesis'/('texture' if textured else 'expression' if acting else 'human')
bpy.ops.wm.open_mainfile(filepath=str(root/'Genesis.blend'))
sc=bpy.context.scene
ob=bpy.data.objects
assert sc.frame_end==80 and sc.render.fps==24
rig=ob['Rider | performance rig'];bones=rig.pose.bones
athlete=ob['Apex | race suit']
assert all(athlete.data.attributes.get(a) for a in ['Dermis','Complexion','Glove panels','Pattern'])
assert len([o for o in ob if o.name.startswith('Eye | Iris')])==2
assert all(ob[a].parent==ob['Helmet mount'] for a in ['Brow | Swept strands','Jaw | Stubble'])
keys=athlete.data.shape_keys.key_blocks
tracked=[athlete,ob['Apex | four-way stretch jersey'],ob['Apex | jersey tailoring']]
if acting:
 # A new attribute can invalidate earlier RNA handles during construction.
 attrs=athlete.data.attributes
 assert .15<attrs['Complexion'].data[0].color[0]<.8
 assert attrs['Dermis'].data[0].vector.x>.10
 assert max(v.value for v in attrs['Moisture'].data)>.7
 tracked.extend(o for o in ob if o.name.startswith(('Eye | Lashes','Jaw | Stubble','Brow |')))
 iris=[o for o in ob if o.name.startswith('Eye | Iris')]
 assert sc.camera.name=='Breath'
 gaze=[];acting_keys=[]
reference={};last={};height=[];pitch=[];quad=[]
straps=[o for o in ob if o.name.startswith('Jaw strap')]
assert len(straps)==2
if textured:
 cloth=tracked[1]
 groom=ob['Groom | Swept fibres']
 assert groom.parent==ob['Helmet mount'] and len(groom.data.vertices)==8160*24
 assert all(bpy.data.images[n].packed_file for n in ('Compression ridges','Twin needle seam'))
 assert cloth.data.uv_layers.get('Cut') and cloth.data.attributes.get('Tailor rest')
 strength=[];spans=[]
clearances=[]
for k in range(81):
 sc.frame_set(k+1)
 if acting:
  acting_keys.append([keys[n].value for n in ['Lid sweep','Open jaw','Concentration']])
  gaze.append([eye.rotation_quaternion.to_euler().z for eye in iris])
  assert abs(gaze[-1][0]-gaze[-1][1])<1e-5
 if textured:
  strength.append([cloth.modifiers['Compression '+s].strength for s in 'RL'])
  spans.append([(bones['hand.'+s].head-bones['upperarm.'+s].head).length for s in 'RL'])
 rot=ob['Tyre contact axis'].matrix_world
 height.append(bones['pelvis'].head.z)
 quad.append(keys['Quad.R'].value)
 pitch.append(rot.to_euler().x)
 for side,sign in [('R',1),('L',-1)]:
  pedal=ob['Pedal.'+side].matrix_world
  angle=math.tau*k/20
  spindle=Vector((-.055+sign*.17*math.cos(angle),-sign*.109,.282-sign*.17*math.sin(angle)))
  assert (pedal.translation-rot@spindle).length<1e-5
  assert (bones['foot.'+side].head-pedal@Vector((-.088,0,.092))).length<1e-5
  assert (bones['hand.'+side].head-rot@Vector((.462,-sign*.212,.957))).length<1e-5
  assert abs(bones['foot.'+side].matrix.to_quaternion().dot(pedal.to_quaternion()))>.99999
 deps=bpy.context.evaluated_depsgraph_get()
 # Sample both webbing centrelines against the deformed head, in body space.
 surface=BVHTree.FromObject(athlete,deps)
 for strap in straps:
  local=athlete.matrix_world.inverted()@strap.matrix_world
  verts=strap.data.vertices
  for j in range(0,len(verts),2):
   point=local@((verts[j].co+verts[j+1].co)*.5)
   hit,normal,_,_=surface.find_nearest(point)
   clearances.append((point-hit).dot(normal)*1000)
 for part in tracked:
  data=part.evaluated_get(deps).data
  points=np.empty(3*len(data.vertices),dtype=np.float32)
  data.vertices.foreach_get('co',points)
  assert len(points)>300 and np.isfinite(points).all()
  if not k:reference[part.name]=points
  else:
   step=np.linalg.norm((points-last[part.name]).reshape(-1,3),axis=1)
   assert step.max()<.12,(part.name,k,step.max())
  if k==80:assert np.max(np.abs(points-reference[part.name]))<1e-5
  last[part.name]=points
assert max(height)-min(height)>.07 and max(pitch)>.05 and min(pitch)<-.05
assert min(quad)<.05 and max(quad)>.95
if acting:
 blink,mouth,focus=np.array(acting_keys).T
 assert np.argmax(blink)==16 and blink[16]>.99 and blink[20]<.12
 assert mouth[49]>.75 and focus[38]>.8 and focus[0]==0
 assert gaze[43][0]<-.22 and abs(gaze[54][0])<.1
 assert np.allclose(acting_keys[0],acting_keys[-1]) and np.allclose(gaze[0],gaze[-1])
 print('PASS blink, breath, brow and gaze')
if textured:
 assert np.allclose(strength[0],strength[-1])
 for values,reach in zip(np.array(strength).T,np.array(spans).T):
  assert np.ptp(values)>.003 and np.corrcoef(values,reach)[0,1]<-.99
 assert np.max(np.abs(np.diff(strength,axis=1)))>.0001
 print('PASS groom, embedded maps and independent sleeve compression')
print('Jaw strap centre clearance (mm)',min(clearances),max(clearances))
assert min(clearances)>0 and max(clearances)<7
print('PASS 81 poses, 2 pedal and grip contacts, lean, 3 continuous surfaces, muscle keys and loop closure')
