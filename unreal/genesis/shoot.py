"""Fixed inspection cameras and production lighting for the athlete study."""
def setup():
 from math import tau, sin, cos
 # Darker sweep and narrow highlights separate the silhouette from the wall.
 paint=bpy.data.materials['Mineral grey']
 bs=paint.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(.035,.065,.070,1)
 bs.inputs['Roughness'].default_value=.67
 for name,watts in [('Silk',108),('Fill',49),('Strip',112),('Edge',188)]:
  bpy.data.lights[name].energy=watts
 for name,position,aim,watts,w,h,col in [
  ('Eye light',(1.55,-.6,1.96),(.43,0,1.47),18,.77,.44,(1,.92,.80)),
  ('Cold rim',(-.35,.95,1.98),(.05,0,1.3),55,.76,.30,(.55,.79,1))]:
  lamp=bpy.data.lights.new(name,'AREA');lamp.shape='RECTANGLE'
  lamp.energy=watts;lamp.size=w;lamp.size_y=h;lamp.color=col
  obj(name,lamp,position).rotation_euler=(V(aim)-V(position)).to_track_quat('-Z','Y').to_euler()
 shots={}
 for name,location,aim,lens in [
  ('Face',(1.28,-.66,1.51),(.40,0,1.542),77),
  ('Grip',(.83,-.86,1.235),(.506,-.200,.948),78),
  ('Pockets',(-1.05,-.74,1.93),(.024,0,1.285),73),
  ('Jersey',(1.52,-.73,1.20),(.23,0,1.31),64),
  ('Chase',(-2.4,-1.17,1.74),(.1,0,1.05),47),
  ('Effort',(2.5,-3.28,1.39),(.03,0,.872),46),
  ('Lead',(1.7,-1.68,1.34),(.21,0,1.25),62)]:
  cam=camera(name,location,aim,lens)
  shots[name]=cam
  if name=='Face':
   cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(V(location)-V((.477,-.046,1.538))).length
   cam.data.dof.aperture_fstop=10
 # Smooth closed tracking move from the drive side to a front quarter.
 cam=shots['Effort']
 for k in range(81):
  t=tau*k/80
  yaw=.48-.52*cos(t)
  cam.location=(.03+4.21*sin(yaw),-4.21*cos(yaw),1.13+.16*sin(t))
  target=V((.045,0,.843-.022*cos(t)))
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.keyframe_insert(data_path='location',frame=1+k)
  cam.keyframe_insert(data_path='rotation_euler',frame=1+k)
 scene.frame_set(1)
 scene.camera=shots['Effort']
 return shots
shots=setup()
