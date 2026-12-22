"""Fit the MakeHuman base and supplied weights to a cycling motion study."""
from collections import defaultdict
import re
j=json.loads((out/'default.mhskel').read_text())
w=json.loads((out/'default_weights.mhw').read_text())['weights']
verts=[];faces=[]
for l in (out/'base.obj').read_text().splitlines():
 if l.startswith('v '):verts.append(V(tuple(map(float,l.split()[1:]))))
 elif l.startswith('g '):groupname=l.split()[1]
 elif l.startswith('f ') and groupname=='body':faces.append(tuple(int(p.split('/')[0])-1 for p in l.split()[1:]))
for fn,factor in [('caucasian-male-young.target',1),('athlete.target',.65)]:
 for l in (out/fn).read_text().splitlines():
  if l.startswith('#') or not l.strip():continue
  i,*d=l.split();verts[int(i)]+=V(tuple(map(float,d)))*factor
scale=.106
vertices=[V((z,x,y))*scale for x,y,z in verts]
def joint(name):
 ix=j['joints'][j['bones'][name]['head']]
 return sum((vertices[i] for i in ix),V())/len(ix)
def bone(n):
 side=n[-2:] if n.endswith(('.R','.L')) else ''
 for stem in ['lowerarm','upperarm','upperleg','lowerleg']:
  if n.startswith(stem):return stem+side
 if n.startswith(('wrist','finger','metacarpal')):return 'hand'+side
 if n.startswith(('foot','toe')):return 'foot'+side
 if n.startswith(('root','pelvis','spine05','spine04')):return 'pelvis'
 if n.startswith(('spine03','spine02')):return 'lumbar'
 if n.startswith(('clavicle','shoulder','breast','spine01')):return 'chest'
 if n.startswith('neck'):return 'neck'
 return 'head'
groups=defaultdict(lambda:defaultdict(float))
for name,weights in w.items():
 for i,val in weights:
  if i<13380:groups[bone(name)][i]+=val
# Use rest-space fabric boundaries so the cuffs move with the skin.
skin=mat('Sunlight | skin','bb7955',0,.49)
skin.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.055
kit=mat('Apex | petrol knit','075455',0,.53)
navy=mat('Bibs | stretch','131c2a',0,.53)
white=mat('Ivory','f4eee3',0,.5)
orange=mat('Signal','ff5727',0,.38)
glove=mat('Glove','101820',0,.48)
for material in [kit,navy,white,glove]:
 tree=material.node_tree;bs=tree.nodes.get('Principled BSDF')
 bs.inputs['Sheen Weight'].default_value=.16
 tex=tree.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=480
 bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.00032
 tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);tree.links.new(bump.outputs[0],bs.inputs['Normal'])
body=mesh('Apex | race suit',vertices[:13380],faces,skin)
for m in [kit,navy,white,orange,glove]:body.data.materials.append(m)
# Continuous rest-space fabric coordinates create crisp boundaries
# independent of triangulation and pose.
attr=body.data.attributes.new('Pattern','FLOAT','POINT')
for i,p in enumerate(vertices[:13380]):
 x,y,z=p/scale
 side='.R' if y<0 else '.L'
 armWeight=sum(groups[n+side].get(i,0) for n in ['upperarm','lowerarm','hand'])
 if armWeight>.49:
  # The wrist is inclined in the rest mesh. Measure along the forearm.
  distance=(p-joint('wrist'+side)).dot((joint('wrist'+side)-joint('lowerarm01'+side)).normalized())
  pos=12+distance*10 if abs(y)>3.52 else 4.99+abs(y)
 else:pos=min(7,z)
 if z>6.49 and armWeight<.2:pos=6.9
 if armWeight>.49 and abs(y)<2.85:pos=5.5
 attr.data[i].value=(pos+10)/26
# A second mask isolates the head from sleeve coordinates.
headattr=body.data.attributes.new('Collar','FLOAT','POINT')
for i,v in enumerate(vertices[:13380]):headattr.data[i].value=v.z/scale
body.data.materials[0]=kit
tree=kit.node_tree
ink=tree.nodes.new('ShaderNodeAttribute');ink.attribute_name='Pattern'
ramp=tree.nodes.new('ShaderNodeValToRGB');c=ramp.color_ramp;c.interpolation='CONSTANT'
c.elements.remove(c.elements[1]);c.elements[0].color=white.diffuse_color
for step,m in [(-5.82,orange),(-5.69,white),(-5.52,kit),(-5.45,white),(-5.28,skin),(-1.96,navy),(-1.79,kit),(-1.73,navy),(2.35,kit),(4.36,orange),(4.51,white),(4.98,kit),(7.99,white),(8.06,orange),(8.25,skin),(11.77,glove)]:
 e=c.elements.new((step+10)/26);e.color=m.diffuse_color
tree.links.new(ink.outputs['Fac'],ramp.inputs['Fac'])
collar=tree.nodes.new('ShaderNodeAttribute');collar.attribute_name='Collar'
edge=tree.nodes.new('ShaderNodeMath');edge.operation='GREATER_THAN';edge.inputs[1].default_value=6.63
tree.links.new(collar.outputs['Fac'],edge.inputs[0])
blend=tree.nodes.new('ShaderNodeMixRGB');blend.inputs[2].default_value=skin.diffuse_color
tree.links.new(edge.outputs[0],blend.inputs[0]);tree.links.new(ramp.outputs[0],blend.inputs[1])
tree.links.new(blend.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
# Match Solid viewport swatches to the render shader. All variants
# share the same continuous pattern when rendered in Cycles.
swatches=[kit,skin,navy,white,orange,glove]
for index,m in enumerate(swatches[1:],1):
 copy=kit.copy();copy.name='Suit | '+m.name;copy.diffuse_color=m.diffuse_color
 body.data.materials[index]=copy
pattern=body.data.attributes['Pattern']
for poly in body.data.polygons:
 level=sum(pattern.data[i].value for i in poly.vertices)/len(poly.vertices)
 col=skin.diffuse_color if poly.center.z>6.44*scale else c.evaluate(level)
 poly.material_index=min(range(6),key=lambda k:sum((swatches[k].diffuse_color[i]-col[i])**2 for i in range(3)))
# Conceal feet in the rigid shoe shells and taper the fingertips around hoods.
thumb=defaultdict(float)
for name,weights in w.items():
 if name.startswith('finger1-'):
  for index,val in weights:thumb[index]+=val
for i,v in enumerate(body.data.vertices):
 if v.co.z<-.74:
  side=1 if v.co.y>0 else -1
  origin=joint('foot.L' if side>0 else 'foot.R')
  v.co=origin+(v.co-origin)*.36
 if v.co.z>.1 and abs(v.co.y)>.50:
  origin=joint('wrist.L' if v.co.y>0 else 'wrist.R')
  side='.L' if v.co.y>0 else '.R'
  direction=(joint('finger3-1'+side)-origin).rotation_difference(V((.076,0,-.024)))
  local=direction@((v.co-origin)*.70)
  curl=max(0,local.x-.078)
  if local.y*(1 if side=='.L' else -1)<-.019 and local.x>.035:
   local.z-=.024*min(1,(local.x-.035)/.045)
  if curl>0:
   angle=min(2.35,curl*37)
   local.x=.078+.030*sin(angle)
   local.z-=.034*(1-cos(angle))
  if thumb[i]:
   flex=min(1,thumb[i])*max(0,min(1,(local.x-.016)/.043))
   local.y*=1-.44*flex
   local.z-=.03*flex
   local.x-=.013*flex
  v.co=origin+direction.inverted()@local
arm=obj('Rider | performance rig',bpy.data.armatures.new('Genesis'))
arm.data.display_type='OCTAHEDRAL'
bpy.context.view_layer.objects.active=arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
pivots={'pelvis':(joint('upperleg01.L')+joint('upperleg01.R'))/2,'lumbar':joint('spine03'),'chest':joint('spine01'),'neck':joint('neck01'),'head':joint('head')}
for side in ['.R','.L']:
 for label,source in [('upperleg','upperleg01'),('lowerleg','lowerleg01'),('foot','foot'),('upperarm','upperarm01'),('lowerarm','lowerarm01'),('hand','wrist')]:
  pivots[label+side]=joint(source+side)
for n in groups:
 b=arm.data.edit_bones.new(n);b.head=pivots[n];b.tail=b.head+V((0,.045,0))
bpy.ops.object.mode_set(mode='OBJECT')
for n,weights in groups.items():
 g=body.vertex_groups.new(name=n)
 for i,val in weights.items():g.add([i],val,'REPLACE')
mod=body.modifiers.new('Skin','ARMATURE');mod.object=arm;mod.use_deform_preserve_volume=True
sm=body.modifiers.new('Joint relaxation','SMOOTH');sm.factor=.45;sm.iterations=3
sub=body.modifiers.new('Fabric','SUBSURF');sub.levels=1;sub.render_levels=1
def module(name):
 exec(compile((src/(name+'.py')).read_text(encoding='utf-8'),name,'exec'),globals())
head=obj('Helmet mount')
if (src/'helmet.py').exists():module('helmet');helmet(head)
if (src/'shoes.py').exists():
 module('shoes')
 for s,key in [(-1,'.R'),(1,'.L')]:shoe(bpy.data.objects['Pedal'+key],s)
def rotate(angle):return Quaternion((0,1,0),math.radians(angle))
def solve(a,b,u,l,pole):
 ray=b-a;distance=ray.length
 assert abs(u-l)<distance<u+l,(u,l,distance)
 axis=ray.normalized();offset=(distance**2+u*u-l*l)/(2*distance)
 return a+axis*offset+(V(pole)-axis*axis.dot(V(pole))).normalized()*math.sqrt(max(0,u*u-offset*offset))
def key(o,k):o.keyframe_insert(data_path=k,frame=frame)
last={}
def pose(n,a,b,q):
 p=arm.pose.bones[n];p.rotation_mode='QUATERNION'
 if n in last and q.dot(last[n])<0:q.negate()
 last[n]=q.copy();p.rotation_quaternion=q;p.location=b-a
 key(p,'location');key(p,'rotation_quaternion')
 return lambda x:b+q@(x-a)
def segment(n,a,b,u,v):
 return pose(n,a,u,(b-a).rotation_difference(v-u))
origin=(joint('upperleg01.L')+joint('upperleg01.R'))/2
for frame in range(1,22):
 phase=tau*(frame-1)/20
 for name,ratio in [('Cranks',1),('Pedal.R',-1),('Pedal.L',-1),('RearWheel',4),('FrontWheel',4)]:
  o=bpy.data.objects[name];o.rotation_euler.y=phase*ratio;key(o,'rotation_euler')
 hip=V((-.164,.006*sin(phase),1.099+.003*cos(2*phase)))
 pelvis=pose('pelvis',origin,hip,rotate(30))
 waist=joint('spine03');lumbar=pose('lumbar',waist,pelvis(waist),rotate(51))
 rib=joint('spine01');chest=pose('chest',rib,lumbar(rib),rotate(60+1.3*sin(phase)))
 collar=joint('neck01');neck=pose('neck',collar,chest(collar),rotate(44))
 base=joint('head');q=rotate(12+1*sin(2*phase));face=pose('head',base,neck(base),q)
 head.location=face(V((.36,0,7.87))*scale);head.rotation_euler=q.to_euler()
 key(head,'location');key(head,'rotation_euler')
 for side,s in [(-1,'.R'),(1,'.L')]:
  a,b,c=[joint(n+s) for n in ['upperleg01','lowerleg01','foot']]
  heel=V((-.055-side*.17*cos(phase)-.088,side*.109,.282+side*.17*sin(phase)+.092))
  h=pelvis(a)
  knee=solve(h,heel,(a-b).length,(b-c).length,(1,side*.055,0))
  segment('upperleg'+s,a,b,h,knee);segment('lowerleg'+s,b,c,knee,heel)
  pose('foot'+s,c,heel,rotate(0))
  shoulder,elbow,wrist=[joint(n+s) for n in ['upperarm01','lowerarm01','wrist']]
  sh=chest(shoulder);grip=V((.462,side*.212,.957))
  bend=solve(sh,grip,(elbow-shoulder).length,(wrist-elbow).length,(-1,side*.28,-1))
  segment('upperarm'+s,shoulder,elbow,sh,bend)
  segment('lowerarm'+s,elbow,wrist,bend,grip)
  pose('hand'+s,wrist,grip,(joint('finger3-1'+s)-wrist).rotation_difference(V((.076,0,-.024))))
for key in bpy.data.shape_keys:
 if key.animation_data and key.animation_data.action:
  for c in key.animation_data.action.fcurves:
   if not any(m.type=='CYCLES' for m in c.modifiers):c.modifiers.new('CYCLES')
for o in list(bpy.data.objects):
 if o.animation_data and o.animation_data.action:
  for curve in o.animation_data.action.fcurves:
   for p in curve.keyframe_points:p.interpolation='LINEAR'
   if not any(m.type=='CYCLES' for m in curve.modifiers):curve.modifiers.new('CYCLES')
scene.frame_end=20
