"""Close-fitting race jersey. Run in rider.py after the armature is built."""
def build_jersey(source, rig, unit):
    from math import sin, cos, pi, tau, exp
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import barycentric_transform
    import bpy

    data = source.data
    data.update()
    # Preserve the full underlying neighbourhood through skinning and joint
    # smoothing. Cut out the pattern pieces only after those two modifiers.
    shell = source.copy()
    shell.data = data.copy()
    shell.name = 'Apex | four-way stretch jersey'
    source.users_collection[0].objects.link(shell)
    # Only the leg muscles have shape keys. Discard their duplicate
    # basis on the shirt so Blender keeps the tailoring offset.
    shell.shape_key_clear()
    panel = shell.vertex_groups.new(name='Knitted panel')
    # Tuck the shell into the matching printed cuff before trimming it.
    for v in shell.data.vertices:
        x,y,z = v.co/unit
        if 2.19 < z < 6.78 and abs(y) < 3.58:
            weight = min(1.,.5+(3.25-abs(y))/.8)
            panel.add([v.index],weight,'REPLACE')
            fade = min(1.,max(-.8,(3.09-abs(y))/.15))
            ease = fade*(.0029 + .0017*exp(-((z-3.0)/.65)**2))
            v.co += v.normal*ease
    # Subdivide both surfaces identically before trimming the pattern.
    mask = shell.modifiers.new('Cut pattern', 'MASK')
    mask.vertex_group = panel.name
    mask.threshold = .5
    mask.use_smooth = True
    edge = shell.modifiers.new('Rolled edges', 'SOLIDIFY')
    edge.thickness = .001
    edge.offset = -1

    def cloth(name, colour, sheen=.18):
        m = mat('Apex | '+name, colour, 0, .54)
        tree = m.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Sheen Weight'].default_value = sheen
        noise = tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 430
        noise.inputs['Detail'].default_value = 2
        bump = tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .15
        bump.inputs['Distance'].default_value = .00025
        tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs[0],shader.inputs['Normal'])
        return m

    petrol = cloth('deep petrol','064848')
    teal = cloth('pocket knit','09605c')
    tape = cloth('graphite tape','123135')
    trim = cloth('sea-glass piping','378782')
    light = mat('Apex | reflector','fff5d7',.35,.26)
    zipmetal = mat('Apex | nickel pull','bec8bc',.78,.26)

    data.calc_loop_triangles()
    triangles = [tuple(t.vertices) for t in data.loop_triangles]
    coords = [v.co.copy() for v in data.vertices]
    tree = BVHTree.FromPolygons(coords,triangles,all_triangles=True)
    bone_names = [group.name for group in source.vertex_groups]
    basis = [Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))]
    points,weights,polys,colours = [],[],[],[]
    # Project the material-space pattern out from the torso centre. Copy
    # barycentric skin weights from the intercepted triangle. No baked poses.
    def stitch(y,z,lift,side):
        if side == 0:
            direction = Vector((cos(y),sin(y),0))
            start = Vector((.29,0,z))*unit
        else:
            direction = Vector((side,0,0))
            start = Vector((.33,y,z))*unit
        # Follow the throat down to the zip, blending into a stable
        # cross-section over the shoulders where rays can hit the arm.
        if side==0 and z>6.3:
            front = min(1.,max(0.,(cos(y)-.32)/.50))
            front = front*front*(3-2*front)
            higher=Vector((start.x,start.y,(6.90+(z-6.90)*front)*unit))
            hit,normal,index,distance=tree.ray_cast(higher,direction,.32)
        else:
            hit,normal,index,distance = tree.ray_cast(start,direction,.32)
        if index is None:
            raise ValueError('Jersey pattern misses body at '+str((side,y,z)))
        corners = triangles[index]
        bary = barycentric_transform(hit,*(coords[k] for k in corners),*basis)
        values = {}
        for k,f in zip(corners,bary):
            for group in data.vertices[k].groups:
                name = bone_names[group.group]
                values[name] = values.get(name,0.) + group.weight*f
        if side==0 and z>6.3:
            hit.z=start.z
        points.append(hit+direction*lift)
        weights.append(values)

    def patch(side, colour, nu, nv, sample, closed=False):
        if 'runtime' in args:
            nu=max(2,nu//2) if nu>6 else nu
            nv=max(2,nv//2) if nv>6 else nv
        first = len(points)
        stride = nu if closed else nu+1
        for j in range(nv+1):
            for i in range(stride):
                stitch(*sample(i/nu,j/nv),side)
                if j and i<nu:
                    a=first+(j-1)*stride+i
                    b=first+(j-1)*stride+(i+1)%stride
                    face=(a,b,b+stride,a+stride)
                    polys.append(face[::-1] if side<0 else face)
                    colours.append(colour)

    def strip(side,colour,x1,x2,z1,z2,lift,nu=2,nv=12):
        patch(side,colour,nu,nv,lambda u,v:(x1+u*(x2-x1),z1+v*(z2-z1),lift))

    # Three independently bound bellows. Lower lip follows the hem, the
    # mouths bow out slightly and the seams pull the fabric back in.
    for k in [-1,0,1]:
        def pocket(u,v):
            y = k*.687+(u-.5)*.684
            z = 2.54+v*(1.28-.115*abs(y))+.035*(2*u-1)**2
            bulge = (.012 if k==0 else .008)*sin(pi*u)*sin(2.35*v)
            puckers = .0009*sin(tau*(u*5+v*.18))*v**4
            return y,z,.007+bulge+puckers
        patch(-1,teal if k==0 else petrol,22,19,pocket)
        def pocket_lip(u,v):
            y,z,h = pocket(u,.92+v*.08)
            return y,z,h+.001+sin(v*pi)*.0009
        patch(-1,tape,22,4,pocket_lip)
        for end in (0,.98):
            def binding(u,v):
                y,z,h = pocket(end+u*.02,v)
                return y,z,h+.0019
            patch(-1,trim,2,20,binding)
        def reflector(u,v):
            y,z,h=pocket(.21+u*.58,.12+v*.037)
            return y,z,h+.0018
        patch(-1,light,16,2,reflector)
        def welt(u,v):
            y,z,h=pocket(u,1.)
            return y,z+.006,h-v*.006+.0006
        patch(-1,tape,22,2,welt)
    # A pair of chevrons and reflective bars across the shoulder blades.
    for sign in (-1,1):
        for level,col in [(5.20,orange),(5.32,light)]:
            patch(-1,col,16,3,lambda u,v:(sign*(.022+.36*u),level-.265*u+.078*v,.007))
        patch(-1,trim,4,32,lambda u,v:(
            sign*(1.016+.22*v+.11*v*v+.023*u),2.51+v*2.51,.0046))
        patch(-1,light,12,2,lambda u,v:(
            sign*(.73+.32*u),5.18-.11*u+.032*v,.007))
    # Elastic lower gripper around the waist. The amber pinstripe separates
    # the pocket bases from the lower edge in the trailing camera.
    for a,b,h,c0 in [(2.26,2.52,.0058,petrol),(2.29,2.34,.0067,orange)]:
        patch(0,c0,96,4,lambda u,v:(tau*u,a+v*(b-a),h),True)
    # Low stand collar rises at the nape and drops into the zip at the chin.
    def ring(u,v,lift):
        a=tau*u
        # Keep the projection above the lateral shoulder saddle. Below
        # 6.5 the transverse ray can strike the deltoid instead of the neck.
        return a,6.585+.30*v-.095*cos(a),lift-.004*(1-v)**2
    patch(0,petrol,80,9,lambda u,v:ring(u,v,.008),True)
    patch(0,orange,80,3,lambda u,v:ring(u,.79+.13*v,.0095),True)
    patch(0,tape,80,3,lambda u,v:ring(u,.92+.08*v,.009),True)
    patch(0,tape,80,3,lambda u,v:ring(u,1.,.009-.009*v),True)
    # Zip tape, bright coil, and low-profile tab remain independently skinned.
    strip(1,tape,-.057,.057,2.26,6.735,.010,4,92)
    strip(1,zipmetal,-.011,.011,2.27,6.725,.0112,2,92)
    strip(1,light,-.043,-.028,2.29,6.58,.0113,1,92)
    strip(1,zipmetal,-.044,.044,6.52,6.64,.012,4,4)
    patch(1,orange,4,8,lambda u,v:(-.031+.062*u+.022*(1-v),6.33+v*.25,.016-.002*v))

    garment = mesh('Apex | jersey tailoring',points,polys,petrol)
    palette=[petrol,teal,tape,trim,light,zipmetal,orange]
    for m in palette[1:]:
        garment.data.materials.append(m)
    for p,c0 in zip(garment.data.polygons,colours):
        p.material_index=palette.index(c0)
    targets={}
    for i,weight in enumerate(weights):
        for name,val in weight.items():
            if val<=.00001:continue
            if name not in targets:
                targets[name]=garment.vertex_groups.new(name=name)
            targets[name].add([i],min(val,1.),'REPLACE')
    attachment=garment.modifiers.new('Rider skeleton','ARMATURE')
    attachment.object=rig
    attachment.use_deform_preserve_volume=True
    thickness=garment.modifiers.new('Binding thickness','SOLIDIFY')
    thickness.thickness=.00072
    thickness.offset=-1

build_jersey(body, arm, scale)
