"""Prepare a small set of UV-preserving, metre-scale scenery meshes in Blender."""
from pathlib import Path
import json
import bpy
from mathutils import Vector

FIELD = Path(__file__).resolve().parents[2] / "out/Roadside/Field"
# Mesh index in the corresponding CC0 collection, triangle budget per instance.
# Names are also used by the instancer and the cook. Bounds are normalised to
# one metre across in plan view, with the root or lowest stone at the origin.
VARIANTS = [
    ("Rush", 4, 80), ("Rush", 0, 80), ("Tussock", 0, 1000), ("Tussock", 7, 1600),
    ("Shrub", 2, 2000), ("Rooibos", 1, 1800), ("Iceplant", 4, 1500),
    ("Scree", 0, 310), ("Scree", 2, 420), ("Boulder", 0, 2500),
    ("Fern", 0, 2500), ("Rooibos", 3, 900)
]


def export_mesh(idx, name, slot, triangles):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = FIELD / name
    gltf = json.loads((source / "source.gltf").read_text())
    # Unreal binds the DirectX maps explicitly. Do not import extra copies
    # of the glTF material maps or unpack remote images in Blender.
    for key in ("images", "textures", "samplers", "materials"):
        gltf.pop(key, None)
    for mesh in gltf["meshes"]:
        for primitive in mesh["primitives"]:
            primitive.pop("material", None)
    node = gltf["nodes"][slot]
    gltf["scenes"] = [{"nodes": [slot]}]
    gltf["scene"] = 0
    geo = source / "geometry.gltf"
    geo.write_text(json.dumps(gltf))
    bpy.ops.import_scene.gltf(filepath=str(geo), merge_vertices=True)
    obj = next(m for m in bpy.context.scene.objects if m.type == "MESH" and m.name == node["name"])
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.location = Vector((0, 0, 0))
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    mesh = obj.data
    if not mesh.uv_layers:
        raise ValueError(f"No UVs for {name}")
    mesh.calc_loop_triangles()
    if len(mesh.loop_triangles) > triangles:
        dec = obj.modifiers.new("Field budget", type="DECIMATE")
        dec.ratio = triangles / len(mesh.loop_triangles)
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)
        mesh = obj.data
    lo = Vector([min(v.co[k] for v in mesh.vertices) for k in range(3)])
    hi = Vector([max(v.co[k] for v in mesh.vertices) for k in range(3)])
    plant = name not in ("Scree", "Boulder")
    root = (lo + hi) * .5
    root.z = lo.z
    if plant:
        # Keep a clump's stems on their own planting point, even if its
        # leaves lean much further to one side.
        basal = [v.co for v in mesh.vertices if v.co.z <= lo.z + (hi.z-lo.z)*.07]
        root.x = sum(p.x for p in basal) / len(basal)
        root.y = sum(p.y for p in basal) / len(basal)
    span = 2 * max((v.co-root).xy.length for v in mesh.vertices)
    for vert in mesh.vertices:
        vert.co = (vert.co-root) / span
    height = (hi.z-lo.z)/span
    while len(mesh.uv_layers) > 1:
        mesh.uv_layers.remove(mesh.uv_layers[-1])
    uv = mesh.uv_layers.new(name="RootToTip")
    for loop in mesh.loops:
        t = max(0., min(1., mesh.vertices[loop.vertex_index].co.z / height))
        uv.data[loop.index].uv = (t, 0.)
    mesh.uv_layers.active_index = 0
    mesh.materials.clear()
    mesh.update()
    mesh.calc_loop_triangles()
    label = f"SM_Field{idx:02}"
    obj.name = mesh.name = label
    bpy.ops.export_scene.fbx(filepath=str(FIELD / (label + ".fbx")), use_selection=True,
                             object_types={"MESH"}, apply_unit_scale=True, apply_scale_options="FBX_SCALE_UNITS",
                             mesh_smooth_type="FACE", use_mesh_modifiers=False, add_leaf_bones=False,
                             bake_anim=False, axis_forward="-Y", axis_up="Z")
    print("Prepared", label, node["name"], len(mesh.loop_triangles), "height", round(height, 3))
    return {"mesh": label, "name": name, "slot": slot, "height": height, "triangles": len(mesh.loop_triangles)}


if __name__ == "__main__":
    rows = [export_mesh(i, *item) for i, item in enumerate(VARIANTS)]
    (FIELD / "models.json").write_text(json.dumps(rows, indent=2))
