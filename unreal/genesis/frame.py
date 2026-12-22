"""Veyra Strata carbon monocoque and cockpit, in metres."""
def build_veyra():
    import bpy
    from mathutils import Vector as V
    from math import sin, cos, pi, copysign

    fire = mat("Veyra | Kiln red", "#ff420e", .24, .215)
    carbon = mat("Veyra | Carbon UD", "#1a1e24", .31, .30)
    clear = mat("Veyra | Smoked lacquer", "#34353a", .46, .17)
    metal = mat("Veyra | Black Ti", "#65676a", .82, .24)
    tape = mat("Veyra | Microcell tape", "#17181b", 0, .58)
    rubber = mat("Veyra | Grip", "#26272b", 0, .6)
    milk = mat("Veyra | Salt", "#fff5da", .11, .26)
    vessel = mat("Veyra | Flask", "#e4ddc7", .01, .38)
    amber = mat("Veyra | Amber", "#ffab36", .18, .21)
    for coat in [fire, carbon, clear]:
        if coat.use_nodes:
            node = next((n for n in coat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if node:
                node.inputs['Coat Weight'].default_value = .48
                node.inputs['Coat Roughness'].default_value = .15

    def mesh(name, points, faces, color, smooth=False):
        m = bpy.data.meshes.new(name)
        m.from_pydata(points, [], faces)
        m.materials.append(color)
        m.update()
        ob = bpy.data.objects.new(name, m)
        bpy.context.collection.objects.link(ob)
        if smooth:
            for p in m.polygons:
                p.use_smooth = True
        return ob

    # Each station describes the centre and two semiaxes. Use a common
    # reference for roll. Radius changes blend continuously between stations.
    def loft(name, rings, color, ref=(0,1,0), exponent=.76, sides=32):
        pts, faces = [], []
        positions = [V(r[:3]) for r in rings]
        power = lambda x: copysign(abs(x)**exponent, x)
        for i, r in enumerate(rings):
            axis = (positions[min(i+1,len(rings)-1)] - positions[max(0,i-1)]).normalized()
            u = axis.cross(V(ref)).normalized()
            v = axis.cross(u)
            for k in range(sides):
                theta = 2*pi*k/sides
                pts.append(positions[i]+r[3]*power(cos(theta))*u+r[4]*power(sin(theta))*v)
                if i:
                    a = (i-1)*sides+k
                    b = (i-1)*sides+(k+1)%sides
                    faces.append((a,b,b+sides,a+sides))
        wallcount = len(faces)
        faces.extend([tuple(reversed(range(sides))),tuple(range(len(pts)-sides,len(pts)))])
        obj = mesh(name,pts,faces,color,True)
        for p in list(obj.data.polygons)[wallcount:]:
            p.use_smooth = False
        return obj

    def along(name, base, direction, rings, color, **kw):
        return loft(name,[(*tuple(base+direction*t),a,b) for t,a,b in rings],color,**kw)

    # Custom stencil artwork, all polygons. Avoid system font dependencies.
    glyph = {
      'V': [[(0,1),(.25,1),(.50,.27),(.76,1),(1,1),(.63,0),(.36,0)]],
      'E': [[(0,0),(.93,0),(.93,.2),(.23,.2),(.23,.405),(.79,.405),(.79,.6),(.23,.6),(.23,.8),(.93,.8),(.93,1),(0,1)]],
      'Y': [[(0,1),(.28,1),(.5,.63),(.73,1),(1,1),(.62,.45),(.62,0),(.38,0),(.38,.45)]],
      'R': [[(0,0),(.23,0),(.23,.36),(.5,.36),(.72,0),(1,0),(.74,.39),(.92,.51),(.92,.84),(.73,1),(0,1),(0,.80),(.64,.80),(.69,.75),(.69,.61),(.63,.56),(.23,.56),(.23,.79),(0,.79)]],
      'A': [[(0,0),(.24,0),(.5,.73),(.76,0),(1,0),(.63,1),(.37,1)],[(.37,.16),(.63,.16),(.57,.33),(.43,.33)]]
    }
    def decal(origin, forward, up, text, width, height, color):
        pts, faces = [], []
        pitch = width/(1.17*len(text))
        for i,ch in enumerate(text):
            for poly in glyph[ch]:
                n = len(pts)
                # Positive winding faces the near side on both mirrored panels.
                if sum(x*v-u*y for (x,y),(u,v) in zip(poly,poly[1:]+poly[:1])) < 0:
                    poly = poly[::-1]
                pts.extend(origin+forward*(pitch*(1.17*i+x+.15*y))-up*(height*(.5-y)) for x,y in poly)
                faces.append(tuple(range(n,n+len(poly))))
        return mesh("Veyra | "+text, pts, faces, color)

    bb = V((-.055,0,.282))
    down = V((.498,0,.550)).normalized()
    normal = down.cross(V((0,1,0)))
    along("Keel | joint",bb,down,[(-.014,.025,.032),(.002,.041,.038),(.052,.049,.035),(.108,.043,.027),(.133,.041,.026)],carbon)
    along("Keel | ochre",bb,down,[(.132,.041,.026),(.14,.041,.026)],amber)
    along("Keel | fire",bb,down,[(.14,.041,.026),(.165,.040,.025),(.21,.038,.024),(.584,.038,.024),(.64,.04,.025),(.695,.044,.028),(.726,.037,.026)],fire,exponent=.40,sides=48)
    for side in [-1,1]:
        # A flat panel along the keel keeps the artwork readable at a distance.
        decal(bb+down*(.239 if side<0 else .553)+V((0,.02435*side,0)),down*(-side),normal,"VEYRA",.314,.045,milk)
    loft("Head | shield",[
      (.486,0,.717,.018,.019),(.484,0,.728,.026,.024),(.474,0,.751,.028,.025),
      (.458,0,.792,.035,.025),(.442,0,.838,.04,.024),(.43,0,.864,.029,.022),(.425,0,.882,.021,.021)],fire)
    # Cast head badge on a slim, shallow shield.
    badge=ball("Badge | enamel",(.491,0,.787),(.005,.014,.021),carbon)
    if badge is not None:
        badge.rotation_euler.y=-.24
    decal(V((.4968,-.010,.787)),V((0,1,0)),V((-.24,0,.971)),"V",.020,.018,milk)
    loft("Spine | taper",[
      (-.152,0,.781,.015,.015),(-.118,0,.786,.017,.017),(-.052,0,.793,.014,.016),
      (.223,0,.832,.012,.016),(.338,0,.843,.014,.019),(.403,0,.845,.027,.023),(.430,0,.845,.026,.022)],fire)
    loft("Seat | cutaway",[
      (-.055,0,.281,.033,.033),(-.061,0,.334,.039,.032),(-.078,0,.418,.04,.025),
      (-.11,0,.558,.031,.021),(-.13,0,.662,.028,.019),(-.15,0,.765,.023,.018),(-.155,0,.802,.022,.018)],fire)
    cyl("Pressfit",tuple(bb),.038,.079,carbon,axis="Y")
    for side in [-1,1]:
        y = lambda a: a*side
        loft("Seatstay | dropped",[
          (-.48,y(.066),.34,.011,.007),(-.451,y(.063),.367,.009,.006),
          (-.28,y(.045),.527,.011,.007),(-.19,y(.027),.619,.015,.007),
          (-.135,y(.012),.672,.023,.009)],fire)
        loft("Chainstay | asymmetric",[
          (-.48,y(.064),.34,.012,.007),(-.413,y(.061),.332,.013,.008),
          (-.245,y(.052),.297+y(.009),.017,.009),(-.152,y(.047),.281,.022,.011),
          (-.071,y(.023),.286,.029,.015)],carbon)
        loft("Fork | blade",[
          (.55,y(.053),.34,.012,.008),(.539,y(.052),.379,.012,.007),
          (.512,y(.046),.495,.016,.008),(.49,y(.043),.603,.021,.01),
          (.487,y(.038),.674,.024,.011),(.486,y(.031),.696,.026,.013),
          (.486,y(.014),.717,.027,.016),(.486,0,.724,.024,.017)],fire)
        for x,w in [(.55,.052),(-.48,.066)]:
            cyl("Thru axle", (x,y(w),.34),.014,.019,carbon)
            cyl("Axle hardware", (x,y(w+.01),.34),.009,.003,metal)
            cyl("Hex key", (x,y(w+.012),.34),.004,.001,carbon,segments=6)
        for k in range(3):
            z=.523+.017*k
            x=.506-.0034*k
            tube("Fork | chevron",[(x-.016,y(.054),z-.009),(x,y(.055),z),(x+.016,y(.054),z-.009)],.0023,milk if k==0 else amber)
    loft("Airfoil post",[(-.154,0,.794,.019,.014),(-.159,0,.819,.019,.014),(-.185,0,.96,.017,.013),(-.187,0,.978,.021,.014)],carbon)
    loft("Seat clamp",[(-.155,0,.798,.023,.019),(-.157,0,.809,.023,.019)],clear)
    cyl("Rail cradle",(-.187,0,.97),.014,.046,clear)
    for side in [-1,1]:
        tube("Saddle | rail",[(-.282,.041*side,1.001),(-.245,.025*side,.975),(-.196,.021*side,.968),(-.146,.021*side,.97),(-.086,.012*side,.993)],.0038,metal)
        loft("Saddle | split channel",[
          (-.31,.031*side,1.013,.005,.016),(-.292,.035*side,1.012,.013,.033),
          (-.252,.04*side,1.007,.016,.036),(-.206,.032*side,1.004,.016,.027),
          (-.143,.017*side,1.002,.013,.013),(-.095,.011*side,1.,.011,.011),
          (-.063,.009*side,.992,.004,.008)],tape)
    # Cockpit
    loft("Integrated stem",[(.426,0,.883,.013,.021),(.445,0,.893,.015,.022),(.48,0,.896,.011,.019),(.501,0,.898,.011,.032)],carbon)
    cyl("Headset",(.425,0,.88),.022,.009,clear,axis='Z')
    cyl("Preload",(.424,0,.899),.011,.003,metal,axis='Z')
    for side in [-1,1]:
        loft("Cockpit | wing",[(.498,0,.898,.024,.01),(.493,.065*side,.893,.027,.008),
          (.489,.14*side,.889,.021,.009),(.491,.18*side,.889,.016,.012),(.503,.198*side,.895,.015,.014)],carbon,ref=(0,0,1))
        route = [(.495,.193,.891),(.513,.199,.895),(.533,.201,.888),(.55,.204,.863),(.556,.207,.838),(.55,.21,.813),(.532,.214,.791),(.51,.216,.781),(.468,.217,.776),(.427,.218,.771)]
        path = [V((x,y*side,z)) for x,y,z in route]
        tube("Drops",list(map(tuple,path)),.014,tape)
        for a,b in zip(path,path[1:]):
            n=max(1,round((b-a).length/.014))
            for i in range(n):
                p=a.lerp(b,(i+.35)/n)
                rod("Tape edge",tuple(p),tuple(p+(b-a).normalized()*.0011),.01435,rubber)
        ball("End plug",tuple(path[-1]),(.006,.014,.014),clear)
        loft("Ergo hood",[(.49,.198*side,.895,.014,.016),(.514,.20*side,.906,.019,.018),
           (.543,.201*side,.918,.02,.017),(.558,.202*side,.935,.013,.014)],rubber)
        cyl("Lever pivot",(.552,.2*side,.905),.006,.036,metal)
        loft("Brake lever",[(.551,.2*side,.915,.011,.014),(.568,.204*side,.879,.006,.011),
             (.58,.209*side,.83,.005,.009),(.579,.215*side,.787,.006,.008)],clear)
        rod("Shift paddle",(.566,.192*side,.845),(.57,.198*side,.801),.005,carbon)
    # Frame-mounted flasks, two open-backed carbon retention cages.
    for base,axis in [(V((-.026,0,.425)),V((-.182,0,.983)).normalized()),(bb+down*.336+normal*.082,down)]:
        along("Bidon",base,axis,[(0,.029,.029),(.006,.034,.034),(.113,.034,.034),
          (.128,.029,.029),(.144,.029,.029),(.155,.034,.034),(.174,.033,.033)],vessel,exponent=1)
        for h,length,radius,tone in [(.112,.006,.0345,fire),(.157,.008,.0344,carbon),(.174,.014,.035,carbon),(.188,.005,.028,fire),(.193,.016,.009,rubber)]:
            rod("Bidon | detail",tuple(base+axis*h),tuple(base+axis*(h+length)),radius,tone,32)
        outward=axis.cross(V((0,1,0)))
        if axis.z>.9: outward=-outward
        for sign in [-1,1]:
            path=[base+axis*h+outward*r+V((0,sign*l,0)) for h,r,l in [
                 (.017,-.044,.008),(.008,-.022,.028),(.008,.01,.035),
                 (.092,.018,.033),(.114,.005,.035),(.118,-.018,.031),(.098,-.043,.008)]]
            tube("Cage | carbon",list(map(tuple,path)),.004,carbon)
        rod("Cage mount",tuple(base-outward*.043),tuple(base+axis*.128-outward*.043),.009,carbon)

build_veyra()
