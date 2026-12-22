"""Head-local vented helmet, retention system and mirrored shield."""
def helmet(head):
    from math import pi, sin, cos, exp, sqrt
    from mathutils import Vector

    white = mat("Apex | Porcelain", "#fffdf5", .16, .23)
    inset = mat("Apex | Pearl", "#cfd5d9", .22, .28)
    foam = mat("Apex | Graphite EPS", "#202329", 0, .68)
    textile = mat("Apex | Woven straps", "#161922", 0, .57)
    black = mat("Apex | Acetal", "#111822", .28, .29)
    hair = mat("Apex | Espresso", "#281b1a", 0, .67)
    lock = mat("Apex | Chestnut", "#3c2821", 0, .65)
    ember = mat("Apex | Ember", "#ff501d", .17, .24)
    glass = mat("Prism | Sunset", "#ef4511", .76, .116)
    tree = glass.node_tree
    shader = tree.nodes.get("Principled BSDF")
    shader.inputs['Coat Weight'].default_value = .54
    shader.inputs['Coat Roughness'].default_value = .084
    xyz = tree.nodes.new("ShaderNodeSeparateXYZ")
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    tex = tree.nodes.new("ShaderNodeTexCoord")
    tree.links.new(tex.outputs['Generated'], xyz.inputs[0])
    tree.links.new(xyz.outputs['Z'], ramp.inputs[0])
    gradient = ramp.color_ramp.elements
    gradient[0].color = (.16,.008,.043,1)
    gradient[1].color = (.33,.012,.035,1)
    gradient.new(.32).color = (.92,.045,.004,1)
    gradient.new(.72).color = (1,.43,.017,1)
    tree.links.new(ramp.outputs[0], shader.inputs['Base Color'])

    def keep(o):
        o.parent = head
        return o

    def patch(name, fn, rows, cols, material, thickness=0, bevel=0):
        if 'runtime' in args and rows>=12:
            rows=max(6,rows//3)
            cols=max(4,cols//3)
        vertices = [fn(i / rows, j / cols) for i in range(rows+1) for j in range(cols+1)]
        w = cols+1
        faces = [(k,k+1,k+w+1,k+w) for i in range(rows) for j in range(cols) for k in (i*w+j,)]
        ob = keep(mesh(name, vertices, faces, material))
        if thickness:
            mod = ob.modifiers.new("Shell thickness", 'SOLIDIFY')
            mod.thickness = thickness
            mod.offset = -1
        if bevel:
            mod = ob.modifiers.new("Soft mould edge", 'BEVEL')
            mod.width = bevel
            mod.segments = 3
            mod.limit_method = 'ANGLE'
        return ob

    # Nose to tail, with the skirt clearing the ears and dropping at the rear.
    def dome(t,u,depth=0):
        s, c = sin(t), cos(t)
        x = .019 + (.149-depth)*c
        y = (.105-depth)*s*sin(u)*(1+.08*c)
        z = .041+.028*c + (.119-depth)*s*cos(u) - depth*.4
        return (x,y,z)

    patch("EPS undercut",lambda t,u:dome(.001+t*(pi-.002),(u-.5)*pi,.009),
          64,48,foam,.007)
    slots = [-1.18,-.735,-.255,.255,.735,1.18]
    def channel(t,index):
        # Long intakes and shorter rear exhausts separated by a structural bridge.
        u = slots[index]
        side = abs(u)
        start = .23 + side*.39
        end = 1.76 - side*.25
        exhaust = 1.99 - side*.17
        tail = 2.95-side*.23
        def mouth(a,b):
            f=max(0,min(1,(t-a)/(b-a)))
            return max(0,sin(pi*f))**.54
        width = (.115-.031*side)*(mouth(start,end)+1.07*mouth(exhaust,tail))
        center = u*(.88+.11*sin(t))+.032*sin(2*t)*u
        return center,width

    for i in range(7):
        def panel(t,q):
            t=.001+t*(pi-.002)
            left=sum(channel(t,i-1)) if i else -pi/2
            if i==6:
                right=pi/2
            else:
                x,w=channel(t,i)
                right=x-w
            return dome(t,left+(right-left)*q)
        patch("Apex | Shell rib %02d"%i,panel,108,12,white,.004,.00085)

    # The hairline under the shell remains clear of the eyes and ear canals.
    keep(ball("Hair | Nape",(-.038,0,.021),(.054,.076,.065),hair))
    keep(ball("Hair | Crown",(.011,0,.068),(.097,.089,.055),hair))
    keep(box("Fit cradle",(-.094,0,-.001),(.017,.084,.021),black,.006))
    keep(cyl("Occipital dial",(-.106,0,-.001),.013,.012,foam,'X'))
    keep(cyl("Fit dial insert",(-.113,0,-.001),.009,.002,ember,'X'))
    for side in (-1,1):
        def p(x,y,z):
            return (x,side*y,z)
        keep(tube("Helmet bead",[dome(.004+(pi-.008)*j/80,side*pi/2,.001) for j in range(81)],.0022,black))
        keep(tube("Rear reflective trim",[dome(2.13+j*.017,side*1.45) for j in range(33)],.0014,inset))
        for j in range(3):
            t=1.91+.052*j
            keep(tube("Apex mark",[dome(t+.038*k/8,side*(1.46-.088*k/8)) for k in range(9)],.00145,ember))
        for j in range(11):
            x=-.062+.005*j
            y=.074-.012*((j-8)/8)**2
            ob=keep(ball("Hair | Lock",p(x,y,.022+.003*cos(j*1.6)),(.008,.006,.032+.002*sin(j)),hair if j%4 else lock))
            ob.rotation_euler[1]=.42
        keep(ball("Hair | Temple",p(.036,.079,.024),(.016,.006,.023),hair))
        # Flat webbing follows the cheek. Both branches meet below the lobe.
        def ribbon(name,seq,axis):
            def strip(f,u):
                v=f*(len(seq)-1)
                k=min(len(seq)-2,int(v))
                a=Vector(seq[k]).lerp(Vector(seq[k+1]),v-k)
                return tuple(a+Vector(axis)*(u-.5))
            patch(name,strip,len(seq)-1,1,textile,.0015,.0004)
        ribbon("Temple strap",[p(.068,.091,.06),p(.061,.081,.026),p(.053,.074,-.009),p(.035,.064,-.046)],(.011,0,0))
        ribbon("Rear strap",[p(-.05,.087,.041),p(-.032,.089,.001),p(-.008,.089,-.03),p(.035,.064,-.046)],(.009,0,.007))
        ribbon("Jaw strap",[p(.035,.064,-.046),p(.048,.058,-.058),
                           p(.058,.051,-.069),p(.066,.042,-.080),p(.071,.033,-.088),
                           p(.074,.023,-.094),p(.075,.013,-.098),p(.075,0,-.099)],(.012,0,0))
        keep(box("Strap divider",p(.035,.065,-.046),(.017,.007,.014),black,.002))
        keep(box("Divider pin",p(.035,.069,-.046),(.008,.002,.002),ember,.0006))
        # Temple arms pass above the ear, outside the head straps.
        keep(tube("Prism | Temple",[p(.104,.085,.047),p(.080,.095,.043),p(.041,.094,.033),p(.004,.091,.025),p(-.007,.088,.010)],.0038,black))
        keep(tube("Prism | Flash",[p(.093,.093,.046),p(.072,.098,.041),p(.061,.098,.038)],.0013,white))
    keep(box("Chin buckle",(.075,-.014,-.099),(.016,.027,.009),black,.002))

    # A single curved shield with a high bridge cutout and swept outer corners.
    def lens(v,u):
        a=2*u-1
        y=.093*a*(.935+.065*v)
        lower=.004+.022*exp(-(a/.189)**2)+.021*a**6
        upper=.061-.007*a*a-.008*a**10
        z=lower+(upper-lower)*v
        x=.157-.053*a*a-.006*(1-v)
        return (x,y,z)
    patch("Prism | Solar mirror",lens,12,80,glass,.0017,.0006)
    keep(tube("Prism | Brow",[lens(1,i/80) for i in range(81)],.0032,black))
    keep(tube("Prism | Bridge",[lens(0,i/80) for i in range(33,48)],.0021,black))
    for u in (0,1):
        keep(tube("Prism | Hinge",[lens(i/8,u) for i in range(9)],.0025,black))
