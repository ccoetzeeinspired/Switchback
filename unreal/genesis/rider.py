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
if 'human' in args:
 # Match the raised nape of the collar, including the shoulder saddle.
 for i,v in enumerate(vertices[:13380]):
  x,y,z=v/scale
  if z>6.2:
   headattr.data[i].value=z-.095+.095*math.cos(math.atan2(y,x-.29))
# Map the knit around the shin in rest space so the ribs never swim.
weave=body.data.attributes.new('Sock course','FLOAT_VECTOR','POINT')
for i,v in enumerate(vertices[:13380]):
 if v.z<-.5:
  off=v-joint('foot.L' if v.y>0 else 'foot.R')
  weave.data[i].vector=(off.x+.007,off.y-math.copysign(.10*off.z,v.y),off.z)
body.data.materials[0]=kit
tree=kit.node_tree
ink=tree.nodes.new('ShaderNodeAttribute');ink.attribute_name='Pattern'
ramp=tree.nodes.new('ShaderNodeValToRGB');c=ramp.color_ramp;c.interpolation='CONSTANT'
c.elements.remove(c.elements[1]);c.elements[0].color=white.diffuse_color
for step,m in [(-5.82,orange),(-5.69,white),(-5.52,kit),(-5.45,white),(-5.28,skin),(-1.96,navy),(-1.79,kit),(-1.73,navy),(2.35,kit),(4.36,orange),(4.51,white),(4.98,kit),(7.99,white),(8.06,orange),(8.25,skin),(11.77,glove)]:
 e=c.elements.new((step+10)/26);e.color=m.diffuse_color
tree.links.new(ink.outputs['Fac'],ramp.inputs['Fac'])
collar=tree.nodes.new('ShaderNodeAttribute');collar.attribute_name='Collar'
edge=tree.nodes.new('ShaderNodeMath');edge.operation='GREATER_THAN';edge.inputs[1].default_value=6.80 if 'human' in args else 6.63
tree.links.new(collar.outputs['Fac'],edge.inputs[0])
blend=tree.nodes.new('ShaderNodeMixRGB');blend.inputs[2].default_value=skin.diffuse_color
tree.links.new(edge.outputs[0],blend.inputs[0]);tree.links.new(ramp.outputs[0],blend.inputs[1])
tree.links.new(blend.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
def math_node(op,a,b=None):
 n=tree.nodes.new('ShaderNodeMath');n.operation=op
 for i,x in enumerate([a,b]):
  if x is None:continue
  if isinstance(x,(float,int)):n.inputs[i].default_value=x
  else:tree.links.new(x,n.inputs[i])
 return n.outputs[0]
course=tree.nodes.new('ShaderNodeAttribute');course.attribute_name='Sock course'
xy=tree.nodes.new('ShaderNodeSeparateXYZ')
tree.links.new(course.outputs['Vector'],xy.inputs[0])
angle=math_node('ARCTAN2',xy.outputs[1],xy.outputs[0])
ribs=math_node('SINE',math_node('MULTIPLY',angle,84))
micro=tree.nodes.new('ShaderNodeBump')
micro.inputs['Strength'].default_value=.25;micro.inputs['Distance'].default_value=.00013
tree.links.new(math_node('MULTIPLY',ribs,math_node('LESS_THAN',collar.outputs['Fac'],-5.28)),micro.inputs['Height'])
tree.links.new(tree.nodes.get('Bump').outputs[0],micro.inputs['Normal'])
tree.links.new(micro.outputs[0],tree.nodes.get('Principled BSDF').inputs['Normal'])
# Match Solid viewport swatches to the render shader. All variants
# share the same continuous pattern when rendered in Cycles.
swatches=[kit,skin,navy,white,orange,glove]
for index,m in enumerate(swatches[1:],1):
 copy=kit.copy();copy.name='Suit | '+m.name;copy.diffuse_color=m.diffuse_color
 body.data.materials[index]=copy
pattern=body.data.attributes['Pattern']
for poly in body.data.polygons:
 level=sum(pattern.data[i].value for i in poly.vertices)/len(poly.vertices)
 col=skin.diffuse_color if poly.center.z>(6.80 if 'human' in args else 6.44)*scale else c.evaluate(level)
 poly.material_index=min(range(6),key=lambda k:sum((swatches[k].diffuse_color[i]-col[i])**2 for i in range(3)))
# Fit the sock to the last without collapsing the malleoli. Work in
# rest-space millimetres, blending into the original calf over 110 mm.
def ease(x):
 x=min(1,max(0,x))
 return x*x*(3-2*x)
def ankle_fit(v,index):
 side='.L' if v.y>0 else '.R'
 origin=joint('foot'+side)
 x,y,z=(v-origin)*1000
 t=ease((z+14)/115)
 # Retain heel depth and the forefoot inside the tapered shell.
 fore=ease((x-30)/92)
 depth=ease((-z-6)/33)
 lastx=-4+(x*.69 if x<0 else x*(.54+.16*fore))
 lasty=(y+(5 if side=='.R' else -5))*.69
 lastz=z*.80-fore*max(0,36+z*.35)-depth*1.5
 fitted=V((lastx,lasty,lastz))*.001
 # Concentrate the bend above the ankle. Heel and toe follow the cleat.
 foot='foot'+side;shin='lowerleg'+side
 bend=ease((z+8)/84)
 groups[foot][index]=1-bend
 groups[shin][index]=bend
 return (origin+fitted).lerp(v,t)

human='human' in args
thumb=defaultdict(float)
for name,weights in w.items():
 if name.startswith('finger1-'):
  for index,val in weights:thumb[index]+=val
for i,v in enumerate(body.data.vertices):
 if v.co.z<-.673:v.co=ankle_fit(v.co,i)
 if not human and v.co.z>.1 and abs(v.co.y)>.50:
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
if human:
 exec(compile((src/'hands.py').read_text(encoding='utf-8'),'hands.py','exec'),globals())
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
standing='climb' in args or human
def rise(k):
 if 'runtime' in args:return float('up' in args)
 return ease((k-10)/20)*ease((70-k)/20)
if human:module('effort')
if 'expression' in args:module('expression')
if standing:
 rocker=obj('Tyre contact axis')
 for part in list(bpy.data.objects):
  if part.parent is None and part!=rocker and part.type in ('EMPTY','MESH','CURVE') and part.name!='Cyclorama' and part not in (body,head):
   part.parent=rocker
 scene.render.fps=24
transfer_active='transfer' in args
reach_samples=defaultdict(list)
for frame in range(1,82 if human else 22):
 lift=rise(frame-1) if human else float(standing)
 breath=sin(tau*(frame-1)/80) if human else 0
 phase=tau*(frame-1)/20
 for name,ratio in [('Cranks',1),('RearWheel',4),('FrontWheel',4)]:
  o=bpy.data.objects[name];o.rotation_euler.y=phase*ratio;key(o,'rotation_euler')
 hip=V((-.164,.006*sin(phase),1.099+.003*cos(2*phase)))
 roll=0
 if standing:
  # Inverse roll keeps the athlete balanced above the tyre contact line.
  roll=-.057*cos(phase)*lift
  rocker.rotation_euler.x=roll;key(rocker,'rotation_euler')
  hip=hip.lerp(V((-.077+.007*cos(phase*2),-.020*cos(phase),1.157+.022*cos(phase*2))),lift)
 drive=cos(phase-.22)
 swing=(.19+.81*lift)*drive if transfer_active else 0
 pelvis=pose('pelvis',origin,hip,Quaternion((0,0,1),-.024*swing)@rotate(30-4*lift))
 waist=joint('spine03');lumbar=pose('lumbar',waist,pelvis(waist),rotate(51+8*lift))
 if 'expression' in args:breath=0 if 'runtime' in args else .55*respiration(frame-1)
 rib=joint('spine01')
 inclination=rotate(60+8*lift+1.3*sin(phase)-.9*breath)
 # Shoulder line rolls opposite the bars with a small lead on the driving side.
 torsion=Quaternion((1,0,0),.055*swing)@Quaternion((0,0,1),.043*swing)
 chest=pose('chest',rib,lumbar(rib)+V((0,.011*swing,.0025*breath)),torsion@inclination)
 collar=joint('neck01');neck=pose('neck',collar,chest(collar),rotate(44))
 base=joint('head');q=rotate(12+sin(2*phase)-4*lift+1.6*breath)
 if human:
  # Settle the head between the shoulders while retaining the road sightline.
  q=rotate(7+sin(2*phase)-3*lift+1.6*breath)
  glance=0 if 'runtime' in args else ease((frame-44)/9)*ease((68-frame)/11)
  q=Quaternion((0,0,1),-.22*glance)@q
 mount=neck(base)
 if human:mount+=V((-.014,0,-.017))
 face=pose('head',base,mount,q)
 head.location=face(V((.36,0,7.87))*scale);head.rotation_euler=q.to_euler()
 key(head,'location');key(head,'rotation_euler')
 for side,s in [(-1,'.R'),(1,'.L')]:
  a,b,c=[joint(n+s) for n in ['upperleg01','lowerleg01','foot']]
  # Relative to the spindle, the platform, shoe and foot share pitch.
  # A quieter heel on the power stroke rolls up through recovery.
  stroke=phase+(pi if side>0 else 0)
  pitch=6-6*cos(stroke)+4*sin(stroke)-1.5*sin(2*stroke)
  pitch+=lift*(10+2*sin(stroke))
  platform=bpy.data.objects['Pedal'+s]
  platform.rotation_euler.y=math.radians(pitch)-phase
  key(platform,'rotation_euler')
  spindle=V((-.055-side*.17*cos(phase),side*.109,.282+side*.17*sin(phase)))
  heel=spindle+rotate(pitch)@V((-.088,0,.092))
  if standing:heel=Quaternion((1,0,0),roll)@heel
  h=pelvis(a)
  knee=solve(h,heel,(a-b).length,(b-c).length,(1,side*.055,0))
  segment('upperleg'+s,a,b,h,knee);segment('lowerleg'+s,b,c,knee,heel)
  pose('foot'+s,c,heel,Quaternion((1,0,0),roll)@rotate(pitch))
  shoulder,elbow,wrist=[joint(n+s) for n in ['upperarm01','lowerarm01','wrist']]
  sh=chest(shoulder);grip=V((.462,side*.212,.957))
  if standing:grip=Quaternion((1,0,0),roll)@grip
  if transfer_active:
   # Let the shoulder glide along the ribs. Keep reserve at full extension
   # with a continuous soft limit as the outside bar falls away.
   sh+=V((-.005*side*swing,0,.004*side*swing))
   line=grip-sh
   excess=line.length-((elbow-shoulder).length+(wrist-elbow).length-.012)
   sh+=line.normalized()*.5*(excess+math.sqrt(excess**2+.000025))
  if 'texture' in args:reach_samples[s[1]].append((sh-grip).length)
  bend=solve(sh,grip,(elbow-shoulder).length,(wrist-elbow).length,(-1,side*(.28+.14*lift-.1*side*swing if transfer_active else .28),-1))
  segment('upperarm'+s,shoulder,elbow,sh,bend)
  segment('lowerarm'+s,elbow,wrist,bend,grip)
  pose('hand'+s,wrist,grip,Quaternion((1,0,0),roll)@(joint('finger3-1'+s)-wrist).rotation_difference(V((.076,0,-.024))))
if human:
 scene.frame_set(1)
 glove_details()
 for extra in ['jersey','face']:
  module(extra)
 if 'expression' in args:animate_expression()
 if 'texture' in args and 'runtime' not in args:module('tailor')
 if transfer_active:module('anatomy')
 if 'runtime' in args:exec(compile((src.parent/'apex'/'export.py').read_text(),'export.py','exec'),globals())
for key in bpy.data.shape_keys:
 if key.animation_data and key.animation_data.action:
  for c in key.animation_data.action.fcurves:
   if not any(m.type=='CYCLES' for m in c.modifiers):c.modifiers.new('CYCLES')
for o in list(bpy.data.objects):
 if o.animation_data and o.animation_data.action:
  for curve in o.animation_data.action.fcurves:
   for p in curve.keyframe_points:p.interpolation='LINEAR'
   if not any(m.type=='CYCLES' for m in curve.modifiers):curve.modifiers.new('CYCLES')
scene.frame_end=80 if human else 20
if human:
 for f,title in [(1,'Seated'),(11,'Rise'),(31,'Standing'),(51,'Settle'),(71,'Seated again')]:
  scene.timeline_markers.new(title,frame=f)
