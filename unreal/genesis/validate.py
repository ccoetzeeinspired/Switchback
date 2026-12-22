"""Background integration checks against saved assets, including loop closure."""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[2]/'out/genesis'
import numpy as np

def section(points,edges,level):
 a,b=points[edges[:,0]],points[edges[:,1]]
 mask=(a[:,2]<level)!=(b[:,2]<level)
 a,b=a[mask],b[mask]
 cut=a+(b-a)*((level-a[:,2])/(b[:,2]-a[:,2]))[:,None]
 sock=cut[(np.abs(cut[:,1])<.075)&(np.abs(cut[:,0]+.088)<.108)]
 assert len(sock)>6,'Open sock section'
 return np.ptp(sock[:,:2],axis=0)

for mode in ('motion','climb'):
 bpy.ops.wm.open_mainfile(filepath=str(out/mode/'Rider.blend'))
 scene=bpy.context.scene
 objects=bpy.data.objects
 arm=objects['Rider | performance rig']
 body=objects['Apex | race suit']
 assert len(body.data.vertices)==13380
 assert len(arm.pose.bones)==17
 assert scene.render.fps==(24 if mode=='climb' else 30) and scene.frame_end==20
 bb=Vector((-.055,0,.282))
 worst=0;spans=[];pitches=[];edges=None
 for frame in range(1,22):
  scene.frame_set(frame)
  a=(frame-1)*math.tau/20
  root=objects.get('Tyre contact axis')
  basis=root.matrix_world if root else arm.matrix_world
  mesh=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
  points=np.empty(3*len(mesh.vertices),dtype=np.float32)
  mesh.vertices.foreach_get('co',points);points=points.reshape(-1,3)
  if edges is None:
   flat=np.empty(2*len(mesh.edges),dtype=np.int32)
   mesh.edges.foreach_get('vertices',flat);edges=flat.reshape(-1,2)
  for side,sign in [('R',1),('L',-1)]:
   pedal=objects['Pedal.'+side].matrix_world
   expect=basis@(bb+Vector((sign*.17*math.cos(a),-sign*.109,-sign*.17*math.sin(a))))
   worst=max(worst,(pedal.translation-expect).length)
   pitch=(basis.inverted()@pedal).to_euler().y
   assert -.08<pitch<.55
   if side=='R':pitches.append(math.degrees(pitch))
   foot=arm.pose.bones['foot.'+side]
   assert (foot.head-pedal@Vector((-.088,0,.092))).length<.00001
   assert abs(foot.matrix.to_quaternion().dot(pedal.to_quaternion()))>.99999
   hand=arm.pose.bones['hand.'+side].head
   assert (hand-basis@Vector((.462,-sign*.212,.957))).length<.00001
   inv=np.array(pedal.inverted())
   local=points@inv[:3,:3].T+inv[:3,3]
   for level in [.100,.120,.145]:
    spans.append(1000*section(local,edges,level))
  for key in ['FrontWheel','RearWheel']:
   assert abs(objects[key].rotation_euler.y-a*4)<1e-5
  if frame==1:first=points.copy()
  if frame==21:
   error=np.max(np.abs(points-first))
   assert error<1e-5,error
 assert worst<1e-5 and max(pitches)-min(pitches)>10
 assert len(bpy.data.shape_keys)>0
 print(mode,'mm, depth and width:',np.min(spans,axis=0),np.max(spans,axis=0),'pitch',min(pitches),max(pitches),flush=True)
 assert np.min(spans,axis=0)[0]>43 and np.min(spans,axis=0)[1]>33
 print('PASS',len(objects),'objects, 21 poses, max spindle error',worst,'m, closure',error,'m')
bpy.ops.wm.open_mainfile(filepath=str(out/'Veyra.blend'))
assert not bpy.data.objects['Cranks'].animation_data
assert len(bpy.data.objects['RearWheel'].children)>48
assert len(bpy.data.objects['FrontWheel'].children)>48
print('PASS independent product asset and wheel hierarchy')
