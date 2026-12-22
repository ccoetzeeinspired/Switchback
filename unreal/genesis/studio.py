"""Run from the Switchback root using Blender in background mode."""
import bpy,bmesh,math,sys,json,os
from pathlib import Path
from mathutils import Matrix,Vector,Quaternion
from math import sin,cos,pi,tau
src=Path(__file__).resolve().parent
out=src.parents[1]/'out/genesis'
V=Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.render.resolution_percentage=100
scene.render.resolution_x=1600
scene.render.resolution_y=1000
scene.render.fps=30
scene.frame_end=120
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Soft ambient')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.23,.29,.34,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
def gpu():
 pref=bpy.context.preferences.addons['cycles'].preferences
 for kind in ['HIP','OPTIX','CUDA','METAL']:
  try:
   devices=[d for d in pref.get_devices_for_type(kind) if d.type==kind]
   if not devices: continue
   pref.compute_device_type=kind
   for d in pref.devices:d.use=d==devices[0]
   scene.cycles.device='GPU'
   print('RENDER',devices[0].name,flush=True)
   break
  except (TypeError,RuntimeError):pass
def group(name):
 global collection
 collection=bpy.data.collections.new(name)
 scene.collection.children.link(collection)
def obj(name,data=None,xyz=(0,0,0),material=None):
 o=bpy.data.objects.new(name,data);collection.objects.link(o);o.location=xyz
 if material:data.materials.append(material)
 return o
def mat(name,colorHexString,metallic=0,roughness=.35):
 m=bpy.data.materials.new(name);m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 s=colorHexString.lstrip('#')
 col=tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 shader.inputs['Base Color'].default_value=m.diffuse_color=col
 shader.inputs['Metallic'].default_value=metallic
 shader.inputs['Roughness'].default_value=roughness
 return m
def mesh(name,vertices,faces,material,smooth=True):
 data=bpy.data.meshes.new(name)
 data.from_pydata(vertices,[],faces);data.update()
 if smooth:data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
 return obj(name,data,material=material)
def solid(name,xyz,material,fn,**kw):
 bm=bmesh.new();fn(bm,**kw)
 data=bpy.data.meshes.new(name);bm.to_mesh(data);bm.free()
 return obj(name,data,xyz,material)
def ball(name,xyz,xyz_radii,material):
 o=solid(name,xyz,material,bmesh.ops.create_uvsphere,u_segments=32,v_segments=18,radius=1)
 o.scale=xyz_radii
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(name,xyz,xyz_dimensions,material,bevel=0):
 o=solid(name,xyz,material,bmesh.ops.create_cube,size=1)
 o.data.transform(Matrix.Diagonal((*xyz_dimensions,1)))
 if bevel:
  m=o.modifiers.new('Round','BEVEL');m.width=bevel;m.segments=4;m.harden_normals=True
 return o
def orient(axis):
 return V((0,0,1)).rotation_difference(V({'X':(1,0,0),'Y':(0,1,0),'Z':(0,0,1)}[axis]))
def cyl(name,xyz,radius,depth,material,axis='Y',segments=48):
 o=solid(name,xyz,material,bmesh.ops.create_cone,segments=segments,radius1=radius,radius2=radius,depth=depth,cap_ends=True,cap_tris=False)
 for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
 o.rotation_euler=orient(axis).to_euler()
 return o
def rod(name,start_tuple,end_tuple,radius,material,segments=16):
 a,b=V(start_tuple),V(end_tuple)
 o=cyl(name,(a+b)/2,radius,(a-b).length,material,'Z',segments)
 o.rotation_euler=V((0,0,1)).rotation_difference(b-a).to_euler()
 return o
def tube(name,list_of_xyz,radius,material,cyclic=False):
 data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.bevel_depth=radius;data.bevel_resolution=3;data.use_fill_caps=True
 s=data.splines.new('POLY');s.points.add(len(list_of_xyz)-1)
 for p,v in zip(s.points,list_of_xyz):p.co=(*v,1)
 s.use_cyclic_u=cyclic
 return obj(name,data,material=material)
def torus(name,xyz,major,minor,material,axis='Y'):
 n=128 if major>.06 else 48;k=12
 points=[];faces=[]
 for i in range(n):
  a=tau*i/n
  for j in range(k):
   b=tau*j/k;r=major+minor*cos(b)
   points.append((r*cos(a),r*sin(a),minor*sin(b)))
   l=(i+1)%n;h=(j+1)%k
   faces.append((i*k+j,l*k+j,l*k+h,i*k+h))
 o=mesh(name,points,faces,material);o.location=xyz;o.rotation_euler=orient(axis).to_euler()
 return o
def load(file):
 path=src/(file+'.py')
 group(file.capitalize())
 exec(compile(path.read_text(encoding='utf-8'),str(path),'exec'),dict(globals(),__file__=str(path)))
 print('BUILT',file,len(bpy.data.objects),flush=True)
def stage():
 group('Studio')
 floor=mat('Mineral grey','879695',.08,.52)
 profile=[(-50,-.001),(1.6,-.001)]+[(1.6+1.2*sin(i*pi/48),1.199-1.2*cos(i*pi/48)) for i in range(1,25)]+[(2.8,45)]
 mesh('Cyclorama',[(x,y,z) for y,z in profile for x in [-65,65]],[(i,i+1,i+3,i+2) for i in range(0,2*len(profile)-2,2)],floor)
 for name,pos,target,power,w,h,color in [
 ('Silk',(-.9,-1.9,3.1),(0,0,.65),135,2.4,1.1,(1,.88,.77)),
 ('Edge',(1.1,.95,2.4),(0,0,.8),210,1.8,.38,(.86,.96,1)),
 ('Strip',(-2,1,1.35),(0,0,.5),88,.3,2,(1,.78,.55)),
 ('Fill',(2.5,-1.1,1.7),(.2,0,.6),58,1.1,1.8,(.78,.9,1))]:
  l=bpy.data.lights.new(name,'AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=power;l.color=color
  obj(name,l,pos).rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
def camera(name,pos,target,lens):
 c=obj(name,bpy.data.cameras.new(name),pos)
 c.rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
 c.data.lens=lens;c.data.clip_start=.01;return c
def render(c,name,w=1600,h=1000,samples=12):
 scene.camera=c;scene.render.resolution_x=w;scene.render.resolution_y=h
 scene.cycles.samples=samples;scene.render.filepath=str(out/(name+'.png'))
 bpy.ops.render.render(write_still=True)
if __name__=='__main__':
 if 'cpu' not in args:gpu()
 stage()
 front=camera('01 Profile',(.14,-4.2,1.02),(.03,0,.546),76)
 detail=camera('02 Transmission',(-.85,-1.33,.64),(-.24,-.05,.31),74)
 three=camera('03 Veyra',(1.57,-3.5,1.21),(0,0,.55),71)
 ankle=camera('07 Shoe fit',(.205,-1.04,.468),(.067,-.107,.347),86)
 full=camera('04 Motion',(.43,-4.45,1.14),(.03,0,.86),57)
 portrait=camera('05 Approach',(2.55,-3.44,1.42),(.02,0,.825),50)
 back=camera('06 Chase',(-2.81,-2.95,1.42),(.03,0,.84),49)
 if 'warm' in args:
  ball('test',(0,0,.5),(.4,.4,.4),mat('test','f94a18'));render(front,'warm',320,200,2)
 else:
  for part in ['frame','wheels','drive']:load(part)
  if 'transfer' in args:assert 'texture' in args
  if 'texture' in args:assert {'human','expression','rider'}<=set(args)
  if 'human' in args:
   assert 'rider' in args and 'motion' not in args,'Use rider human sequence for the continuous effort'
  if 'rider' in args:load('rider')
  if 'runtime' in args:sys.exit(0)
  for o in bpy.data.objects:
   o.select_set(False)
  if 'rider' in args:
   out=out/('transfer' if 'transfer' in args else 'texture' if 'texture' in args else 'expression' if 'expression' in args else 'human' if 'human' in args else 'climb' if 'climb' in args else 'motion');out.mkdir(exist_ok=True)
  if 'rider' in args:
   for frame in range(1,22):
    phase=tau*(frame-1)/20
    ankle.location=(.035+.17*cos(phase),-1.04,.468-.17*sin(phase))
    ankle.keyframe_insert(data_path='location',frame=frame)
   for curve in ankle.animation_data.action.fcurves:
    curve.modifiers.new('CYCLES')
   if 'climb' in args:full.data.lens=52;portrait.data.lens=46
  scene.camera=portrait if 'climb' in args else full if 'rider' in args else three
  scene.frame_set(1)
  for area in bpy.context.screen.areas:
   if area.type=='VIEW_3D':
    space=area.spaces.active;space.overlay.show_overlays=False
    space.region_3d.view_perspective='CAMERA';space.shading.color_type='MATERIAL'
    space.shading.light='STUDIO';space.shading.show_cavity=True
  if 'human' in args:
   scene.camera=portrait;portrait.data.lens=46
   bpy.context.view_layer.update()
   group('Human study')
   exec(compile((src/'shoot.py').read_text(),'shoot.py','exec'),globals())
  if 'expression' in args:exec(compile((src/'closeup.py').read_text(),'closeup.py','exec'),globals())
  if 'transfer' in args:
   sys.path.insert(0,str(src))
   import transfer
   transfer.setup(scene)
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(out/('Genesis.blend' if 'human' in args else 'Rider.blend' if 'rider' in args else 'Veyra.blend')))
  if 'human' in args:
   for shot,cam in shots.items():
    if shot.lower() not in args:continue
    scene.frame_set(1)
    render(cam,shot,1800 if 'hq' in args else 920,1200 if 'hq' in args else 610,30 if 'hq' in args else 8)
    if shot=='Face':
     for item in bpy.data.objects:
      if item.name.startswith('Prism |'):item.hide_render=True
     render(cam,'Eyes',1800 if 'hq' in args else 920,1200 if 'hq' in args else 610,36 if 'hq' in args else 10)
     for item in bpy.data.objects:
      if item.name.startswith('Prism |'):item.hide_render=False
  if 'transfer' in args:transfer.run(scene,out,args)
  elif 'expression' in args:shoot_expression()
  elif 'sequence' in args:
   scene.camera=shots['Effort']
   scene.render.use_persistent_data=True
   scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=.27
   scene.render.resolution_x=1344;scene.render.resolution_y=840;scene.cycles.samples=6
   scene.render.filepath=str(out/'effort_')
   bpy.ops.render.render(animation=True)
  if 'motion' in args:
   scene.render.use_persistent_data=True
   scene.render.use_motion_blur=True
   scene.render.motion_blur_shutter=.33
   scene.render.resolution_x=1440;scene.render.resolution_y=900
   scene.cycles.samples=7
   for title,cam in [('shoe',ankle),('side',full),('front',portrait),('crank',detail)]:
    if 'study' in args and title not in (['front'] if 'climb' in args else ['shoe','side']):continue
    scene.render.motion_blur_shutter=.16 if title=='shoe' else .33
    if 'hands' in args and title=='crank':continue
    scene.camera=cam
    if title=='side':cam.data.lens=52
    if title=='front':cam.data.lens=46
    scene.render.filepath=str(out/title)+'_'
    bpy.ops.render.render(animation=True)
  scene.render.use_motion_blur=False
  full.data.lens=56;portrait.data.lens=49
  for flag,cam in [('profile',front),('detail',detail),('three',three),('full',full),('portrait',portrait),('back',back),('ankle',ankle)]:
   if flag in args:
    scene.frame_set({'portrait':6,'back':11}.get(flag,1))
    render(cam,flag,2200 if 'hq' in args else 1120,1460 if 'hq' in args else 740,36 if 'hq' in args else 8)
