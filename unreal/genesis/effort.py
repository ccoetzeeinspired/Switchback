"""Art-directed soft tissue motion for the four-revolution study."""
def effort_keys():
 body.shape_key_add(name='Basis')
 for side,offset in [('.R',0),('.L',pi)]:
  for name,bone,start,end,centre,width,volume,delay in [
    ('Quad','upperleg','upperleg01','lowerleg01',.52,.26,.005,0),
    ('Calf','lowerleg','lowerleg01','foot',.32,.22,.0035,1.10)]:
   shape=body.shape_key_add(name=name+side,from_mix=False)
   a=joint(start+side);axis=joint(end+side)-a
   for i,weight in groups[bone+side].items():
    v=body.data.vertices[i].co
    u=(v-a).dot(axis)/axis.length_squared
    if not .07<u<.88:continue
    r=(v-a-axis*u).normalized()
    # Emphasise the anterior thigh and the posterior belly of the calf.
    front=r.x if name=='Quad' else -r.x
    bulge=weight*volume*math.exp(-((u-centre)/width)**2)
    shape.data[i].co+=r*bulge*max(0,.38+.62*front)
   for k in range(81):
    angle=tau*k/20+offset
    shape.value=(.68+.32*rise(k))*(.5+.5*cos(angle-delay))**2
    shape.keyframe_insert(data_path='value',frame=k+1)
effort_keys()
