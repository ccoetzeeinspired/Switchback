"""Veyra 52 mm wheelset. Scene coordinates are metres."""


def build_veyra_wheels():
    import bpy
    from math import cos, sin, pi, tau
    from mathutils import Matrix, Vector

    rubber = mat("Veyra • slick compound", "#191c20", 0, .62)
    shoulder = mat("Veyra • rubber shoulder", "#26282b", 0, .55)
    casing = mat("Veyra • cotton casing", "#bd8653", 0, .58)
    bead = mat("Veyra • bead", "#67432e", 0, .48)
    carbon = mat("Veyra • satin carbon", "#21262d", .32, .31)
    edge = mat("Veyra • graphite", "#343a41", .48, .26)
    dark = mat("Veyra • black anodised", "#14191f", .5, .27)
    spoke = mat("Veyra • aero blade", "#333941", .72, .22)
    ivory = mat("Veyra • ivory print", "#eee7d2", .08, .4)
    alloy = mat("Veyra • alloy", "#949fa6", .87, .26)
    steel = mat("Veyra • brake track", "#c1c6c6", .84, .32)
    signature = mat("Veyra • signature", "#ff490f", .28, .29)
    copper = mat("Veyra • brake lining", "#986335", .55, .45)
    radials = 192
    letters = {}

    def letter(glyph):
        if glyph not in letters:
            curve = bpy.data.curves.new("Veyra type", 'FONT')
            curve.body = glyph
            curve.align_x = 'CENTER'
            curve.align_y = 'CENTER'
            curve.size = .036
            curve.shear = .17
            curve.offset = .00045
            curve.resolution_u = 5
            obj = bpy.data.objects.new("Veyra type", curve)
            bpy.context.collection.objects.link(obj)
            dg = bpy.context.evaluated_depsgraph_get()
            data = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
            data.materials.append(ivory)
            letters[glyph] = data
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.curves.remove(curve)
        return bpy.data.objects.new("Veyra " + glyph, letters[glyph])

    for front, cx in [(False, -.48), (True, .55)]:
        label = "Front" if front else "Rear"
        hub = bpy.data.objects.new(label + "Wheel", None)
        hub.location = (cx, 0, .34)
        hub.empty_display_type = 'PLAIN_AXES'
        hub.empty_display_size = .05
        bpy.context.collection.objects.link(hub)
        # Inverse translation permits shared helpers to take world coordinates.
        def attach(obj):
            obj.parent = hub
            obj.matrix_parent_inverse = Matrix.Translation((-cx, 0, -.34))
            return obj

        def xyz(r, angle, y=0):
            return (cx + r*sin(angle), y, .34 + r*cos(angle))

        def mesh(name, verts, faces, material, smooth=False):
            data = bpy.data.meshes.new(label + " " + name)
            data.from_pydata(verts, [], faces)
            data.materials.append(material)
            if smooth:
                data.polygons.foreach_set("use_smooth", [True]*len(faces))
            data.update()
            obj = bpy.data.objects.new(data.name, data)
            bpy.context.collection.objects.link(obj)
            return attach(obj)

        def revolve(name, section, material, close=False):
            # Circular section guaranteed seamless at the valve.
            n = len(section)
            verts = [xyz(r, i*tau/radials, y) for i in range(radials) for r, y in section]
            faces = []
            for i in range(radials):
                a, b = i*n, ((i+1) % radials)*n
                for j in range(n if close else n-1):
                    k = (j+1) % n
                    faces.append((a+j, b+j, b+k, a+k))
            return mesh(name, verts, faces, material, True)

        # Radius 340 mm, nominal 28 mm tubeless tyre and 52 mm toroidal fairing.
        tyre = revolve("28C tyre", [
            (.312, -.011), (.314, -.0129), (.315, -.0135), (.317, -.0139),
            (.323, -.0142), (.326, -.014), (.328, -.0137), (.33, -.013),
            (.333, -.0116), (.336, -.0092), (.3384, -.006), (.3396, -.003),
            (.34, 0), (.3396, .003), (.3384, .006), (.336, .0092),
            (.333, .0116), (.33, .013), (.328, .0137), (.326, .014),
            (.323, .0142), (.317, .0139), (.315, .0135), (.314, .0129), (.312, .011)
        ], rubber)
        for m in (casing, shoulder, bead):
            tyre.data.materials.append(m)
        for face in tyre.data.polygons:
            n = face.index % 24
            n = min(n, 23-n)
            face.material_index = 3 if n < 2 else 1 if n < 6 else 2 if n < 8 else 0
        rim = revolve("V52 carbon rim", [
            (.262, 0), (.2626, -.0045), (.264, -.008), (.267, -.0112),
            (.272, -.0132), (.278, -.0143), (.292, -.015), (.303, -.015),
            (.309, -.0145), (.313, -.014), (.314, -.0132), (.314, .0132),
            (.313, .014), (.309, .0145), (.303, .015), (.292, .015),
            (.278, .0143), (.272, .0132), (.267, .0112), (.264, .008), (.2626, .0045)
        ], carbon, True)
        rim.data.materials.append(edge)
        for face in rim.data.polygons:
            if face.index % 21 in (5, 9, 11, 15):
                face.material_index = 1

        # Banding and paired wordmarks on both faces of the fairing.
        for side in (-1, 1):
            y = side*.01515
            for center in (pi*.5, pi*1.5):
                for idx, glyph in enumerate("VEYRA"):
                    a = center + side*(2-idx)*.091
                    obj = letter(glyph)
                    bpy.context.collection.objects.link(obj)
                    obj.location = xyz(.292, a, y)
                    obj.rotation_euler = Matrix((
                        (-side*cos(a), sin(a), 0),
                        (0, 0, side),
                        (side*sin(a), cos(a), 0)
                    )).to_euler()
                    attach(obj)
                for i in range(3):
                    a = center - side*(.27 + .025*i)
                    corners = [xyz(r, a+side*t, y) for r,t in [
                        (.283, .012), (.283, -.002), (.301, -.020), (.301, -.006)]]
                    mesh("Signature", corners, [(0,1,2,3)], signature if i==0 else edge)

        for name, r, depth, y, m in [
            ("Hub barrel", .0115, .055, .005, dark),
            ("Rotor mount", .016, .012, .035, dark),
            ("Lockring", .019, .0035, .042, alloy),
            ("End cap", .009, .012, .044, dark),
            ("Axle", .006, .1, 0, alloy),
            ("Hub mark", .012, .003, -.006, signature),
        ]:
            attach(cyl(name, xyz(0,0,y), r, depth, m))
        for side in (-1,1):
            flange = -.018 if side<0 else .029
            attach(cyl("Straight pull flange", xyz(0,0,flange), .021, .0055, dark))
            attach(cyl("Bearing seal", xyz(0,0,flange+side*.003), .015, .0015, edge))

        # Twenty-four straight pull spokes, paired opposing tangencies per flange.
        for i in range(24):
            a = (i+.5)*tau/24
            side = 1 if i%2 else -1
            start = xyz(.0194,a+(.91 if i%4<2 else -.91),.029 if side>0 else -.018)
            tip = xyz(.2625,a,.0018*side)
            attach(rod("Aero spoke",start,tip,.00084,spoke,8))
            attach(rod("Spoke nipple",xyz(.256,a,.0018*side),tip,.00175,edge,8))
        for r1,r2,r,m in [(.259,.264,.004,dark),(.257,.26,.005,alloy),
                          (.239,.258,.00275,dark),(.237,.243,.003,signature),
                          (.232,.238,.0021,alloy)]:
            attach(rod("Presta",xyz(r1,0),xyz(r2,0),r,m,12))

        # A pierced stainless track. Each sector is tessellated around its
        # cooling window with actual through holes and inside walls.
        radius = .080 if front else .070
        rotor_y = .0395
        verts, faces = [], []
        for i in range(48):
            step=tau/48
            a=i*step
            outer=radius-(i%2)*.0012
            rim0=[(-.5,outer), (0,radius), (.5,radius-((i+1)%2)*.0012),
                  (.5,radius-.006),(.5,radius-.012),(0,radius-.012),
                  (-.5,radius-.012),(-.5,radius-.006)]
            slot=[(.265*sin(k*tau/8)+.075*cos(k*tau/8),radius-.006+.0035*cos(k*tau/8)) for k in range(8)]
            j=len(verts)
            for y in (rotor_y-.0009,rotor_y+.0009):
                verts.extend(xyz(r,a+u*step,y) for u,r in rim0+slot)
            for k in range(8):
                u,v=j+k,j+(k+1)%8
                faces.extend([(u,v,v+8,u+8),(u+24,v+24,v+16,u+16),(u+8,v+8,v+24,u+24)])
                if k in (0,1,4,5):
                    faces.append((u+16,v+16,v,u))
        mesh("Vented rotor",verts,faces,steel)
        for i in range(6):
            a=i*tau/6
            attach(rod("Rotor spider",xyz(.012,a,rotor_y),xyz(radius-.011,a+.29,rotor_y),.0042,edge,10))
            attach(rod("Rotor brace",xyz(.032,a+.22,rotor_y),xyz(radius-.012,a-.12,rotor_y),.0028,edge,10))
            attach(cyl("Rotor rivet",xyz(radius-.01,a+.29,rotor_y),.0032,.0038,alloy))

        # The caliper and its copper pads are stationary around the moving track.
        a=-.65 if front else .88
        for y,m in [(rotor_y-.007,dark),(rotor_y+.007,dark),
                    (rotor_y-.0027,copper),(rotor_y+.0027,copper)]:
            pad=m==copper
            obj=box("Brake pad" if pad else "Brake caliper",xyz(radius-.003,a,y),
                    (.034,.002,.012) if pad else (.049,.008,.025),m,.0006 if pad else .003)
            obj.rotation_euler[1]=a
        bridge=box("Caliper bridge",xyz(radius+.007,a,rotor_y),(.036,.021,.009),edge,.002)
        bridge.rotation_euler[1]=a
        for b in (-.17,.17):
            cyl("Caliper bolt",xyz(radius-.003,a+b,rotor_y+.0115),.0032,.002,alloy)


build_veyra_wheels()
