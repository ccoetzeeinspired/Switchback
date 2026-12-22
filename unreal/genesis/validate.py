"""Background integration checks against saved assets, including loop closure."""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[2]/'out/genesis'
bpy.ops.wm.open_mainfile(filepath=str(out/'Rider.blend'))
scene=bpy.context.scene
objects=bpy.data.objects
arm=objects['Rider | performance rig']
body=objects['Apex | race suit']
assert len(body.data.vertices)==13380
assert len(arm.pose.bones)==17,len(arm.pose.bones)
assert scene.render.fps==30 and scene.frame_end==20
bb=Vector((-.055,0,.282))
worst=0;hips=[];tip=[]
for frame in range(1,22):
 scene.frame_set(frame)
 a=(frame-1)*math.tau/20
 for side,sign in [('R',1),('L',-1)]:
  pedal=objects['Pedal.'+side].matrix_world
  expect=bb+Vector((sign*.17*math.cos(a),-sign*.109,-sign*.17*math.sin(a)))
  worst=max(worst,(pedal.translation-expect).length)
  assert pedal.to_quaternion().angle%math.tau<.001 or abs(pedal.to_quaternion().angle-math.tau)<.001
  ankle=arm.pose.bones['foot.'+side].head
  assert (ankle-expect-Vector((-.088,0,.092))).length<.00001
  hand=arm.pose.bones['hand.'+side].head
  assert (hand-Vector((.462,-sign*.212,.957))).length<.00001
 for key in ['FrontWheel','RearWheel']:
  assert abs(objects[key].rotation_euler.y-a*4)<1e-5
 if frame in [1,21]:
  deps=bpy.context.evaluated_depsgraph_get()
  mesh=body.evaluated_get(deps).data
  points=[v.co.copy() for v in mesh.vertices]
  if frame==1:first=points
  else:
   error=max((x-y).length for x,y in zip(points,first))
   assert error<1e-5,error
assert worst<1e-5
assert len(bpy.data.shape_keys)>0
print('PASS',len(objects),'objects, 21 poses, max pedal error',worst,'m, loop closure',error,'m')
bpy.ops.wm.open_mainfile(filepath=str(out/'Veyra.blend'))
assert not bpy.data.objects['Cranks'].animation_data
assert len(bpy.data.objects['RearWheel'].children)>48
assert len(bpy.data.objects['FrontWheel'].children)>48
print('PASS independent product asset and wheel hierarchy')
