"""Veyra road shoes. Coordinates are local to the level pedal spindle."""
def shoe(parent, side):
    from math import pi, sin, cos, copysign, acos
    from mathutils import Vector as Vec
    snow = mat("Shoe | white microfibre", "#fffdf7", 0, .44)
    pearl = mat("Shoe | fused reinforcement", "#dadfe1", .08, .28)
    gloss = mat("Shoe | heel shield", "#f4f5f0", .18, .21)
    black = mat("Shoe | carbon sole", "#171b21", .32, .27)
    tread = mat("Shoe | rubber", "#242529", 0, .76)
    lining = mat("Shoe | padded mesh", "#56595c", 0, .78)
    alloy = mat("Shoe | dial rims", "#808387", .8, .24)
    holes = mat("Shoe | vents", "#46474c", .1, .68)
    red = mat("Shoe | signature coral", "#ff4314", .15, .29)
    def fit(part):
        part.parent = parent
        return part

    # Longitudinal stations in millimetres. Outsole rocker, outer and inner
    # half-widths, vamp height. Leave space for the crank along the instep.
    stations = [
        (-146,24,3,3,61), (-144,22,14,13,76), (-138,20,23,20,90),
        (-128,18,30,25,96), (-116,16,34,29,94), (-101,15,35,30,88),
        (-88,15,34,28,83), (-76,15,33,26,84), (-64,15,33,25,92),
        (-52,14,34,26,97), (-42,13,36,28,94), (-25,12,39,30,86),
        (-7,12,43,34,77), (12,12,46,37,68), (30,13,47,40,62),
        (47,15,44,40,59), (61,18,38,37,57), (73,22,29,31,54),
        (82,25,19,22,50), (86,28,10,11,46), (87,30,2,3,42)
    ]
    def dims(x):
        for a,b in zip(stations,stations[1:]):
            if x <= b[0]:
                f = (x-a[0])/(b[0]-a[0])
                return [u+(v-u)*f for u,v in zip(a[1:],b[1:])]
        return stations[-1][1:]
    def power(v,p):
        return copysign(abs(v)**p,v)

    # The same surface function supplies seams, closures and air holes so
    # those details follow the height and width taper at the toe.
    def skin(x,a,pad=0):
        z,w,i,h = dims(x)
        width = w if cos(a)>=0 else i
        start = z+8
        return Vec((x, side*((width+pad)*(.94+.06*sin(a))*power(cos(a),.83)),
                    start+(h-start+pad)*power(sin(a),.71)))*.001

    def rows(name,grid,color,closed=False,cap=False,flip=False):
        n = len(grid[0])
        vertices = [p for row in grid for p in row]
        faces=[]
        for k in range(len(grid)-1):
            for j in range(n if closed else n-1):
                a=k*n+j
                b=k*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
        if cap:
            faces.append(tuple(reversed(range(n))))
            faces.append(tuple(range(len(vertices)-n,len(vertices))))
        if (side<0)!=flip:
            faces=[f[::-1] for f in faces]
        return fit(mesh(name,vertices,faces,color))

    xs=[r[0] for r in stations]
    def panel(name,start,end,a,b,pad,color):
        samples=[start]+[x for x in xs if start<x<end]+[end]
        return rows(name,[[skin(x,a+(b-a)*j/32,pad) for j in range(33)] for x in samples],color)
    def layer(name,spec,color):
        grid=[]
        for x in xs:
            z,w,i,h=dims(x)
            grid.append([Vec((x,side*(w if s>0 else i)*s,z+dz))*.001 for s,dz in spec])
        return rows(name,grid,color,True,True)
    layer("Carbon | bevelled outsole",[(.94,7),(.92,8.4),(-.92,8.4),(-.94,7),(-.91,3),(-.79,0),(.79,0),(.91,3)],black)
    layer("Carbon | silver edge",[(.95,6.4),(.95,7.3),(-.95,7.3),(-.95,6.4)],alloy)
    rows("Upper | seamless last",[[skin(x,j*pi/40) for j in range(41)] for x in xs],snow,True,True)
    panel("Toe shield",60,87,0,pi,.5,gloss)
    panel("Heel | bonded support",-146,-107,0,pi,.65,gloss)
    panel("Closure | padded tongue",-65,23,1.07,2.10,.9,pearl)
    for angle in (1.07,2.10):
        fit(tube("Tongue piping",[skin(x,angle,1.3) for x in [-65,-52,-42,-25,-7,12,23]],.0008,snow))
    # Reinforced diagonal side seam.
    for mirrored in (False,True):
        def face(a):
            return pi-a if mirrored else a
        for x1,x2 in [(-134,-105),(-115,-75),(-70,-44),(30,52)]:
            fit(tube("Fused seam",[skin(x1+(x2-x1)*j/18,face(.04+.93*j/18),1.2)
                                   for j in range(19)],.00068,pearl))
    # White raised ankle surround and darker liner. Follow the saddle-shaped
    # rim of the opening, with a lifted back around the Achilles tendon.
    for width,length,offset,r,color in [(26,35,1.6,4,pearl),(23,33,2.7,3,lining)]:
        ring=[]
        for j in range(48):
            a=2*pi*j/48
            x=-93+length*cos(a)
            lateral=width*sin(a)
            z,w,i,h=dims(x)
            theta=acos(max(-1,min(1,lateral/(w if lateral>0 else i))))
            ring.append(skin(x,theta,offset))
        fit(tube("Ankle surround",ring,r*.001,color,cyclic=True))
    # Dark vent openings projected directly onto the vamp, both quarters
    # and heel. All openings share a single mesh.
    ports,faces=[],[]
    def port(x,a,rx,ra):
        first=len(ports)
        for j in range(12):
            t=2*pi*j/12
            ports.append(skin(x+rx*cos(t),a+ra*sin(t),1.16))
        order=tuple(range(first,first+12))
        faces.append(order[::-1] if side>0 else order)
    for j in range(5):
        for k in range(8):
            port(29+6*j,1.02+.15*k+.06*(j%2),1.48,.041)
    for j in range(5):
        for k in range(4):
            a=.22+.135*k+.045*(j%2)
            for alpha in [a,pi-a]:
                port(-102+6*j+2*k,alpha,1.45,.038)
                port(4+5*j+1.5*k,alpha,1.25,.042)
    fit(mesh("Laser perforations",ports,faces,holes,False))

    # Criss-cross tension cords lie on the upper, underneath two indexed
    # dial assemblies. Build all components along each local dial axis.
    for x in [-42,-9]:
        for shift in [-11,11]:
            line=[skin(x+shift*(j/22),.82+1.48*j/22,2.15) for j in range(23)]
            fit(tube("Aramid lace",line,.00068,lining))
            fit(ball("Lace guide",line[-1],(.004,.0028,.0035),pearl))
        axis=Vec((.26,.82*side,.51)).normalized()
        centre=skin(x,.85,.6)
        def disk(name,rad,depth,offset,color):
            o=fit(cyl(name,centre+axis*offset,rad,depth,color,axis='Z',segments=32))
            o.rotation_euler=Vec((0,0,1)).rotation_difference(axis).to_euler()
        disk("Dial | bonded pad",.013,.005,-.0015,pearl)
        disk("Dial | recessed cup",.011,.004,.001,black)
        disk("Dial | rim",.010,.002,.003,alloy)
        disk("Dial | detents",.009,.004,.005,tread)
        disk("Dial | inset",.0065,.0005,.007,black)
        disk("Dial | spindle",.0017,.0007,.0074,red)
        u=axis.cross(Vec((0,0,1))).normalized()
        v=axis.cross(u)
        for j in range(20):
            a=2*pi*j/20
            base=centre+.00896*(u*cos(a)+v*sin(a))
            fit(rod("Ratchet knurl",base+.004*axis,base+.0069*axis,.0005,alloy if j==0 else tread,8))
    # Heel counter, race chevrons and replaceable tread.
    for q in (0,1):
        path=[]
        for j in range(15):
            x=-140+q*10+j*1.85
            path.append(skin(x,.72-.035*j,1.35))
        fit(tube("Heel | sprint stripe",path,.0018,red if q==0 else black))
    fit(box("Heel tread",(-.117,0,.015),(.033,.035,.006),tread,.002))
    fit(box("Cleat block",(0,0,.010),(.049,.046,.005),black,.002))
    for y in [-.014,.014]:
        fit(box("Cleat release tab",(.021,y,.009),(.014,.009,.004),red,.001))
