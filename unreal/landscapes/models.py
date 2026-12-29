"""Grow paired wood and canopy meshes in metres, preserving a shared planting origin."""
from pathlib import Path
import json
from random import Random
from math import cos, sin, tau
import bpy
from mathutils import Vector as V

OUT = Path(__file__).resolve().parents[2] / "out/Landscapes/Canopy"
Z = V((0, 0, 1))
ORIGIN = V((0, 0, 0))


def ray(a):
    return V((cos(a), sin(a), 0))


class Part:
    def __init__(self, name):
        self.name = name
        self.xyz, self.uv, self.faces, self.tip = [], [], [], []

    def vert(self, p, uv, flex):
        self.xyz.append(p[:])
        self.uv.append(uv)
        self.tip.append((flex, min(1, max(0, p.z*.1))))

    def branch(self, pts, widths, sides=5):
        # Transport the local cross-section without abrupt rolls at forks.
        side, distance = ray(0), 0
        for i, (p, r) in enumerate(zip(pts, widths)):
            direction = (pts[min(i+1, len(pts)-1)]-pts[max(0, i-1)]).normalized()
            if abs(direction.dot(side)) > .96:
                side = ray(1.57)
            axis = direction.cross(side).normalized()
            side = axis.cross(direction).normalized()
            if i:
                distance += (p-pts[i-1]).length
            for j in range(sides+1):
                a = tau*j/sides
                offset = (cos(a)*side+sin(a)*axis)*r
                self.vert(p+offset, (j/sides*max(.15, widths[0]*2.8), distance*.52), .5)
                if i and j:
                    k = len(self.xyz)-1
                    self.faces.append((k-sides-2, k-sides-1, k, k-1))

    def spray(self, p, reach, across, bend, uv, light, steps=2):
        # A curved leaf or an entire alpha-cut twig. UV endpoints are keyed to
        # the base and tip of the actual stem in the source atlas.
        u, v, du, dv, wu, wv = uv
        for j in range(steps+1):
            t = j/steps
            mid = p+reach*t+bend*(4*t*(1.-t))
            for s in (-1, 1):
                self.vert(mid+s*across, (u+du*t+s*wu, 1-v-dv*t-s*wv), light*(.61+.39*t))
            if j:
                k = len(self.xyz)-1
                self.faces.append((k-3, k-2, k, k-1))

    def export(self, index):
        label = f"SM_Field{index:02d}"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(self.xyz, [], self.faces)
        if mesh.validate():
            raise ValueError("Invalid geometry " + label)
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        for name, values in (("Atlas", self.uv), ("RootToTip", self.tip)):
            channel = mesh.uv_layers.new(name=name)
            for loop in mesh.loops:
                channel.data[loop.index].uv = values[loop.vertex_index]
        mesh.uv_layers.active_index = 0
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.export_scene.fbx(filepath=str(OUT/(label+".fbx")), use_selection=True,
                                 object_types={"MESH"}, apply_unit_scale=True, apply_scale_options="FBX_SCALE_UNITS",
                                 mesh_smooth_type="FACE", use_mesh_modifiers=False, add_leaf_bones=False,
                                 bake_anim=False, axis_forward="-Y", axis_up="Z")
        mesh.calc_loop_triangles()
        return dict(mesh=label, name=self.name, triangles=len(mesh.loop_triangles),
                    radius=round(max(v.co.xy.length for v in mesh.vertices), 3),
                    height=round(max(v.co.z for v in mesh.vertices), 3),
                    base=round(min(v.co.z for v in mesh.vertices), 3))


# Atlas coordinates from the CC0 twig and compound leaf photographs.
FIR = [(.79,.846,0,-.42,.193,0), (.465,.78,0,-.397,.177,0), (.798,.368,0,-.326,.174,0)]
LACE = [(.154,.256,.84,0,0,.246), (.99,.78,-.72,0,0,.212)]
BLADE = [(.25,.399,0,-.387,.087,0), (.08,.506,0,-.487,.079,0)]


def canopy(needle, variant, compact):
    bark, leaves = Part("Timber"), Part("Needles" if needle else "Lace")
    r = Random(1301+variant*411+int(needle)*21)
    uniform = r.uniform
    drift = ray(variant)*(.28 if not variant else .93)
    last = 6.6 if needle else 5.4
    spine = [Z*(-1.5), ORIGIN, Z*.39, Z*1.62, Z*2.93+drift*.24, Z*4.2+drift*.52,
             Z*last+drift, Z*7.53+drift*1.33]
    bark.branch(spine, [.44,.35,.268,.21,.19,.145,.093,.02], 7 if compact else 11)
    for i in range(10 if compact else 14):
        d = ray(i*2.399)
        side = Z.cross(d)
        joint = spine[4+i%3]
        top = uniform(7.35, 9.)-(i%3==0)*uniform(.65,1.36)
        spread = uniform(1.47,3.65) if i<10 else uniform(.36,1.58)
        end = d*spread + Z*top + drift*1.44
        mid = joint.lerp(end,.46)+side*uniform(-.41,.41)-Z*(.58 if needle else .28)
        bark.branch([joint,mid,end],[.125,.077,.019], 4 if compact else 6)
        for j in range(4 if compact else 7):
            a = j*2.4+i
            b = ray(a)
            anchor = mid.lerp(end,uniform(.33,.96))
            outer = end + b*uniform(.15,1.2)+Z*uniform(-.62,.68)
            if not compact:
                bark.branch([anchor, outer],[.042,.012], 3)
            for k in range(6 if compact else 11):
                f = ray(a+k*2.4+uniform(-.4,.4))
                tip = (f+Z*uniform(-.79,1.63)).normalized()
                width = Z.cross(f)
                width = (width+tip.cross(width)*uniform(-1.6,1.6)).normalized()
                size = uniform(1.45,2.26) if compact else uniform(.85,1.68)
                mount = anchor.lerp(outer,uniform(.19,1))
                leaves.spray(mount,tip*size,width*size*(.52 if needle else .38),Z*size*.113,
                             r.choice(FIR if needle else LACE), uniform(.69,1.), 1 if compact else 2)
    return bark, leaves


def spruce():
    r = Random(926)
    bark, leaves = Part("Timber"), Part("Needles")
    bark.branch([-Z*1.4, ORIGIN, Z*.36, Z*6., Z*12.], [.31,.255,.179,.118,.015], 8)
    for i in range(69):
        height = 1.9 + i*.145+r.uniform(-.3,.3)
        d = ray(i*2.399)
        side = Z.cross(d)
        size = (1-height/12)*r.uniform(1.9,3.12)+.22
        start = Z*height
        finish = start + size*(d+Z*r.uniform(-.34,.08))
        bark.branch([start, finish], [.052,.011], 3)
        for j in range(11):
            along = j/11
            tip = (d*.67+side*r.uniform(.56,1.)*(-1 if j%2 else 1)+Z*r.uniform(-.18,.72)).normalized()
            width = tip.cross(Z+d*.77).normalized()
            length = (.69+size*.57)*(1.-.53*along)
            leaves.spray(start.lerp(finish,along), tip*length, width*(length*.5), Z*length*.098,
                         r.choice(FIR), r.uniform(.74,1.),2)
    return bark, leaves


def palm():
    bark, leaves = Part("Husk"), Part("Blade")
    r = Random(419)
    trunk = [-Z*1.2, ORIGIN, Z*.45, Z*2+ray(.6)*.07, Z*4+ray(.6)*.335,
             Z*5.6+ray(.6)*.42, Z*6.69+ray(.6)*.44, Z*7.28+ray(.6)*.43]
    bark.branch(trunk, [.42,.37,.28,.21,.19,.212,.33,.19], 13)
    for i in range(29):
        a = 2.399*i
        d, side = ray(a), ray(a+tau/4)
        age = (i+r.uniform(-1.,1.))/29
        length = r.uniform(2.95,3.8)
        reach = length*(.4+.58*sin(age*3.22))
        root = trunk[-1]-Z*(age*.48)
        def shaft(t):
            return root+d*reach*t+Z*length*(t*(1.07-.9*age)-t*t*(.31+.72*age))+side*(t*t*.34)
        bark.branch([shaft(j/6) for j in range(7)], [.081,.058,.041,.032,.024,.015,.006],4)
        for j in range(20):
            t = .13+.83*j/20
            for direction in (1,-1):
                span = (.23+.66*sin(t*3.32))*r.uniform(.86,1.1)
                bend = (Z*.126+d*.07)*span
                end = (side*direction+d*(.17+t*.96)-Z*(r.uniform(.21,.87)+age*.5))*span
                across = (shaft(t+.02)-shaft(t)).normalized()*.094
                leaves.spray(shaft(t+r.uniform(-.01,.01)), end, across, bend, r.choice(BLADE), 1.-.41*age, 2)
    return bark, leaves


if __name__ == "__main__":
    entries = []
    for pair in (canopy(True,0,False),canopy(False,1,False),palm(),spruce(),
                 canopy(True,1,True),canopy(False,0,True)):
        for part in pair:
            item = part.export(12+len(entries))
            entries.append(item)
            print(item)
    (OUT/"models.json").write_text(json.dumps(entries, indent=2))
