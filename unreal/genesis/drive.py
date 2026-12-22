"""Genesis 52/36, 11–34. Dimensions in metres, chain on the 13 tooth sprocket."""
def _genesis_drive():
    import bpy
    from math import sin, cos, tau, hypot, atan2, acos, pi
    from mathutils import Vector
    nickel = mat('Drivetrain nickel', '#c8cdd1', .88, .25)
    ti = mat('Brushed titanium', '#727c88', .83, .31)
    black = mat('Graphite anodising', '#202632', .68, .29)
    carbon = mat('Crank satin weave', '#131820', .32, .32)
    inset = mat('Bolt recess', '#06080c', .13, .4)
    brass = mat('Titanium nitride', '#d2aa60', .82, .24)
    accent = mat('Shift indicator', '#f26735', .25, .31)
    bb = (-.055, 0, .282)
    pitch = .0127
    chain_y = -.0522
    animate = 'rider' in globals().get('args', ())

    def pivot(name, xyz):
        ob = bpy.data.objects.new(name, None)
        globals().get('collection', bpy.context.collection).objects.link(ob)
        ob.empty_display_size = .023
        ob.location = xyz
        return ob

    cranks = pivot('Cranks', bb)

    def attach(ob, parent=cranks, pivot_at=bb):
        ob.parent = parent
        ob.location -= Vector(pivot_at)
        return ob

    # Batch repeated teeth, plates and bushings by finish. Polar outlines
    # in increasing angle run CCW in XZ when viewed from the chain side.
    class Batch:
        def __init__(self, name, material, turning=False):
            self.name, self.material, self.turning = name, material, turning
            self.verts, self.faces = [], []

        def prism(self, points, y, width):
            n, p = len(points), len(self.verts)
            for h in [y-width/2, y+width/2]:
                self.verts.extend((x,h,z) for x,z in points)
            self.faces.extend([tuple(range(p,p+n)),tuple(reversed(range(p+n,p+2*n)))])
            for i in range(n):
                j = (i+1)%n
                self.faces.append((p+i,p+n+i,p+n+j,p+j))

        def band(self, x, z, y, depth, inner, profile):
            p = len(self.verts)
            for a,r in profile:
                for radius,h in ((inner,-1),(r,-1),(r,1),(inner,1)):
                    self.verts.append((x+radius*cos(a),y+h*depth/2,z+radius*sin(a)))
            for i in range(len(profile)):
                m, n = p+i*4,p+((i+1)%len(profile))*4
                for j in range(4):
                    k=(j+1)%4
                    self.faces.append((m+j,m+k,n+k,n+j))

        def flush(self):
            mesh = bpy.data.meshes.new(self.name)
            mesh.from_pydata(self.verts, [], self.faces)
            mesh.materials.append(self.material)
            mesh.update()
            ob = bpy.data.objects.new(self.name,mesh)
            globals().get('collection', bpy.context.collection).objects.link(ob)
            if self.turning:
                attach(ob)
            return ob

    def circle(r, n=16):
        return [(tau*i/n,r) for i in range(n)]

    def polar(x,z,r,a):
        return (x+r*cos(a),z+r*sin(a))

    def gear(batch, x,z,y, count, inner, arms, base, width=.0017):
        r = pitch/(2*sin(pi/count))
        teeth = [(tau*(i+f)/count,r+h) for i in range(count)
                 for f,h in ((0,-.0038),(.17,-.003),(.39,.003),(.61,.003),(.83,-.003))]
        batch.band(x,z,y,width,inner,teeth)
        # Relief cut-outs between swept spider arms.
        if arms:
            batch.band(x,z,y,width,base*.64,circle(base,32))
            for i in range(arms):
                a=tau*i/arms
                batch.prism([polar(x,z,r0,a+angle) for r0,angle in (
                    (base*.88,-.13),(inner+.001,.035),(inner+.001,.22),(base*.88,.21))],y,width*.97)
        return r

    sprockets = Batch('12 speed cassette · machined teeth',nickel)
    lower = Batch('Tension pulley',ti)
    upper = Batch('Guide pulley',ti)
    outer = Batch('52T big ring',black,True)
    inner = Batch('36T climbing ring',ti,True)
    star = Batch('Asymmetric four bolt spider',carbon,True)
    plates = Batch('Outer link plates',nickel)
    inside = Batch('Inner link plates',ti)
    pins = Batch('Hollow chain rivets',brass)
    rolls = Batch('Roller bushings',black)
    cages = Batch('Carbon pulley cage',carbon)
    for i,t in enumerate((11,12,13,14,15,17,19,21,24,27,30,34)):
        y = chain_y+(i-2)*.00335
        radius = pitch/(2*sin(pi/t))
        r=gear(sprockets,-.48,.34,y,t,max(.016,radius-.008),6 if t>=15 else 0,.018)
        if t==13:
            r_rear=r
        if i:
            cyl('Cassette spacer',(-.48,y-.001675,.34),.016,.0018,black)
    torus('Lockring shoulder',(-.48,-.0606,.34),.0138,.0018,ti)
    x,z=bb[0],bb[2]
    r_front=gear(outer,x,z,chain_y,52,.085,0,0,.0027)
    gear(inner,x,z,-.043,36,.063,4,.028,.0022)
    outer.band(x,z,chain_y-.0015,.0008,.086,circle(.087,104))
    star.band(x,z,-.056,.009,.012,circle(.035,48))
    for a in (.53,2.45,pi+.53,pi+2.45):
        star.prism([polar(x,z,r,a+v) for r,v in (
            (.025,-.42),(.062,-.17),(.089,-.31),(.089,.28),(.058,.14),(.025,.41))],-.054,.009)
        u,w=polar(x,z,.056,a)
        attach(cyl('Ring fixing',(u,-.051,w),.006,.019,ti))
        attach(cyl('Ring socket',(u,-.061,w),.0032,.0016,inset,segments=6))
        for j in range(3):
            u,w=polar(x,z,.093,a+j*.06)
            attach(cyl('Shift ramp',(u,-.052,w),.00155,.0017,nickel))

    # Resolve common external and crossing tangents to signed pitch circles.
    # The guide pulley contacts the opposite face of the chain.
    low=(-.527,.166)
    top=(-.458,.244)
    rl=gear(lower,*low,chain_y,13,.019,5,.008,.0026)
    rt=gear(upper,*top,chain_y,13,.019,5,.008,.0026)
    path=[(x,z,r_front),(*low,rl),(*top,-rt),(-.48,.34,r_rear)]
    angles=[]
    for (a,b,r),(c,d,q) in zip(path,path[1:]+path[:1]):
        angles.append(atan2(d-b,c-a)+acos((r-q)/hypot(c-a,d-b)))
    points=[]
    for i,(a,b,r) in enumerate(path):
        sign=1 if r>0 else -1
        sweep=-sign*((sign*(angles[i-1]-angles[i]))%tau)
        count=max(8,int(abs(sweep*r)*4000))
        points.extend(polar(a,b,r,angles[i-1]+sweep*j/count) for j in range(count+1))
    points.append(points[0])
    dist=[0.]
    for (a,b),(c,d) in zip(points,points[1:]):
        dist.append(dist[-1]+hypot(c-a,d-b))
    links=[]
    count=2*round(dist[-1]/pitch/2)
    j=0
    for i in range(count):
        at=i*dist[-1]/count
        while dist[j+1]<at:
            j+=1
        f=(at-dist[j])/(dist[j+1]-dist[j])
        links.append(tuple(p+(q-p)*f for p,q in zip(points[j],points[j+1])))
    for i,((a,b),(c,d)) in enumerate(zip(links,links[1:]+links[:1])):
        pins.band(a,b,chain_y,.0056,.00057,circle(.00153,12))
        rolls.band(a,b,chain_y,.0023,.00156,circle(.00372,16))
        ang=atan2(d-b,c-a)
        outline=[polar(a,b,.00385,ang+pi/2+k*pi/6) for k in range(7)]
        outline.append(((a+c)/2+.0025*sin(ang),(b+d)/2-.0025*cos(ang)))
        outline.extend(polar(c,d,.00385,ang-pi/2+k*pi/6) for k in range(7))
        outline.append(((a+c)/2-.0025*sin(ang),(b+d)/2+.0025*cos(ang)))
        for side in [-1,1]:
            (plates if i%2 else inside).prism(outline,chain_y+side*(.0023 if i%2 else .00154),.00072)

    for h in (chain_y-.006,chain_y+.006):
        for a,b in (low,top):
            cages.band(a,b,h,.002,.004,circle(.011))
            cyl('Pulley axle',(a,h,b),.0045,.003,ti)
            cyl('Pulley hex',(a,h-.0016,b),.0023,.0007,inset,segments=6)
        cages.prism([(-.532,.167),(-.522,.161),(-.452,.242),(-.464,.25)],h,.0017)
    rod('Hanger',(-.48,-.072,.34),(-.493,-.078,.302),.008,ti)
    for a,b in ((-.493,.302),(-.458,.244)):
        cyl('Clutch joint',(a,-.072,b),.013,.027,black)
        cyl('Index bolt',(a,-.086,b),.005,.003,ti,segments=6)
    rod('Parallelogram link',(-.493,-.077,.302),(-.458,-.077,.244),.011,black)
    rod('Shift arm',(-.508,-.081,.295),(-.474,-.081,.24),.005,ti)
    box('Servo housing',(-.494,-.073,.268),(.032,.018,.037),carbon,.006)
    box('Servo light',(-.495,-.082,.27),(.009,.001,.002),accent,.0006)
    # Braze-on front derailleur, split chain guide along the upper tangent.
    box('Braze-on mount',(-.077,-.030,.41),(.02,.018,.041),ti,.004)
    box('Shift motor',(-.084,-.046,.411),(.039,.019,.029),black,.006)
    cyl('Front mech pivot',(-.078,-.056,.409),.005,.003,ti,segments=6)
    rod('Front linkage',(-.097,-.048,.406),(-.108,-.048,.394),.004,ti)
    box('Guide bridge',(-.108,-.048,.394),(.013,.018,.003),black,.001)
    for face in (-.039,-.057):
        cages.prism([(-.126,.373),(-.106,.374),(-.069,.377),(-.061,.389),
                     (-.082,.395),(-.111,.395),(-.126,.386)],face,.0015)
    rod('Guide trim',(-.122,-.058,.386),(-.071,-.058,.389),.001,ti)
    # Pedal pivots inherit the orbit and can cancel crank pitch independently.
    attach(cyl('Hollow axle',bb,.012,.171,ti))
    for side in (-1,1):
        h=.082*side
        tip=x-.17*side
        attach(cyl('Crank shoulder',(x,h,z),.019,.018,carbon))
        attach(box('Forged crank',((x+tip)/2,h,z),(.17,.017,.029),carbon,.008))
        attach(box('Polished flank',((x+tip)/2,h+.0083*side,z),(.111,.001,.005),ti,.0004))
        attach(cyl('Axle cap',(x,h+.009*side,z),.013,.004,ti))
        attach(cyl('Spline',(x,h+.011*side,z),.007,.002,inset,segments=8))
        attach(cyl('Pedal eye',(tip,h,z),.0145,.017,black))
        xyz=(tip,side*.109,z)
        pedal=attach(pivot('Pedal.R' if side<0 else 'Pedal.L',xyz))
        attach(cyl('Pedal spindle',(tip,side*.099,z),.005,.064,ti),pedal,xyz)
        attach(box('Clipless platform',xyz,(.071,.042,.011),carbon,.005),pedal,xyz)
        for dx in [-.029,.029]:
            attach(box('Shoe retention',(tip+dx,side*.109,z+.007),(.013,.04,.009),ti,.003),pedal,xyz)
        attach(box('Heel release',(tip-.032,side*.109,z+.012),(.01,.021,.004),black,.0015),pedal,xyz)
    for batch in (outer,inner,star,cages):
        batch.flush()
    for batch,center,ratio in ((sprockets,(-.48,.34),4),(lower,low,4),(upper,top,-4)):
        ob=batch.flush()
        if animate:
            loc=(center[0],chain_y,center[1])
            rotor=pivot(batch.name+' axis',loc)
            attach(ob,rotor,loc)
            for frame in range(21):
                rotor.rotation_euler.y=tau*frame/20*ratio
                rotor.keyframe_insert(data_path='rotation_euler',index=1,frame=1+frame)
            for fc in rotor.animation_data.action.fcurves:
                for key in fc.keyframe_points:
                    key.interpolation='LINEAR'

    if animate:
        import numpy as np
        # Every rivet moves 52 pitches per turn. Keep vertex identities
        # consistent across all frames, including where the path closes.
        arc=np.asarray(points)
        chain_frames=[]
        for frame in range(21):
            stations=(np.arange(count)+52*frame/20)%count*(dist[-1]/count)
            joints=np.stack([np.interp(stations,dist,axis) for axis in arc.T],axis=-1)
            axis=np.roll(joints,-1,axis=0)-joints
            chain_frames.append((joints,np.arctan2(axis[:,1],axis[:,0])))
    for batch,step,start in ((plates,2,1),(inside,2,0),(pins,1,0),(rolls,1,0)):
        ob=batch.flush()
        if not animate:
            continue
        # Transform each link as one rigid unit in XZ. The two plate
        # layers alternate so their apparent pitch repeats every two links.
        v=np.asarray(batch.verts).reshape(count//step,-1,3)
        base,angles=chain_frames[0]
        mask=slice(start,None,step)
        u=v[:,:,0]-base[mask,0,None]
        w=v[:,:,2]-base[mask,1,None]
        moved=v.copy()
        ob.shape_key_add(name='Basis',from_mix=False)
        keys=ob.data.shape_keys
        keys.use_relative=False
        keys.eval_time=0.
        keys.keyframe_insert(data_path='eval_time',frame=1)
        for frame,(joints,orientations) in enumerate(chain_frames[1:],1):
            angle=(orientations-angles)[mask,None]
            c,s=np.cos(angle),np.sin(angle)
            moved[:,:,0]=joints[mask,0,None]+u*c-w*s
            moved[:,:,2]=joints[mask,1,None]+u*s+w*c
            shape=ob.shape_key_add(name='Pitch %02d'%frame,from_mix=False)
            shape.interpolation='KEY_LINEAR'
            shape.data.foreach_set('co',moved.astype(np.float32).ravel())
        keys.eval_time=shape.frame
        keys.keyframe_insert(data_path='eval_time',frame=21)
        for fc in keys.animation_data.action.fcurves:
            for key in fc.keyframe_points:
                key.interpolation='LINEAR'


_genesis_drive()
