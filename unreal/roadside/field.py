# This file is executed from ShadersAtlas/materials.py within the editor.
# It shares the material graph helpers used by Tarmac.
import hashlib
import json

field = source.parent / "Field"
foliage = "/Game/Pass/Field"
if not assets.does_directory_exist(foliage):
    assets.make_directory(foliage)
library_index = json.loads((field / "index.json").read_text())
prototypes = json.loads((field / "models.json").read_text())
channels["Cut"] = channels["Finish"]
field_maps = {}


def import_one(path, label, options=None):
    ref = foliage + "/" + label
    if not assets.does_asset_exist(ref):
        job = u.AssetImportTask()
        for key, val in (("automated", True), ("replace_existing", True), ("save", False),
                         ("filename", str(path)), ("destination_path", foliage), ("destination_name", label)):
            job.set_editor_property(key, val)
        if options:
            job.set_editor_property("options", options)
        tools.import_asset_tasks([job])
        outputs = list(job.get_editor_property("imported_object_paths"))
        if not assets.does_asset_exist(ref):
            if len(outputs) != 1 or not assets.rename_asset(outputs[0], ref):
                raise RuntimeError(f"Import of {label} failed ({outputs})")
    return assets.load_asset(ref)


def connect(src, slot, dest, pin):
    if not mel.connect_material_expressions(src, slot, dest, pin):
        raise RuntimeError(f"Failed to connect {slot} to {pin}")


def program(mat, x, y, result, nodes, snippet):
    node = mel.create_material_expression(mat, u.MaterialExpressionCustom, x, y)
    pins = []
    for prop in nodes:
        inp = u.CustomInput()
        inp.set_editor_property("input_name", prop)
        pins.append(inp)
    node.set_editor_property("inputs", pins)
    node.set_editor_property("output_type", result)
    node.set_editor_property("code", snippet)
    for prop, wire in nodes.items():
        connect(wire, "", node, prop)
    return node


def field_material(name, cutout):
    mat = make("M_Field" + name, True)
    mat.set_editor_property("tangent_space_normal", True)
    # Runtime components are created in C++ after loading the Entry map.
    # The cooker cannot infer their vertex factory from editor placements.
    mat.set_editor_property("used_with_instanced_static_meshes", True)
    mat.set_editor_property("two_sided", cutout)
    if cutout:
        mat.set_editor_property("blend_mode", u.BlendMode.BLEND_MASKED)
        mat.set_editor_property("opacity_mask_clip_value", .365)
    samples = {}
    for i, (key, (tex, sampler)) in enumerate(field_maps[name].items()):
        item = mel.create_material_expression(mat, u.MaterialExpressionTextureSample, -1320, 255*i)
        item.set_editor_property("texture", tex)
        item.set_editor_property("sampler_type", sampler)
        samples[key] = item
    uv = mel.create_material_expression(mat, u.MaterialExpressionTextureCoordinate, -1320, -205)
    uv.set_editor_property("coordinate_index", 1)
    nodes = {"Colour": samples["Base"], "Finish": samples["Finish"], "Growth": uv}
    shade = program(mat, -680, 10, types.CMOT_FLOAT3, nodes,
                    "return Colour.rgb*(.54+.46*Finish.r)*(.56+.56*smoothstep(0.,.57,Growth.x));")
    glow = program(mat, -680, 280, types.CMOT_FLOAT3, nodes,
                   "return Colour.rgb*float3(.32,.365,.405)*(.24+.76*Growth.x)*Finish.r;")
    output(shade, "", props.MP_BASE_COLOR)
    output(glow, "", props.MP_EMISSIVE_COLOR)
    output(samples["Relief"], "", props.MP_NORMAL)
    output(samples["Finish"], "G", props.MP_ROUGHNESS)
    output(samples["Finish"], "R", props.MP_AMBIENT_OCCLUSION)
    if cutout:
        output(samples["Cut"], "R", props.MP_OPACITY_MASK)
        position = mel.create_material_expression(mat, u.MaterialExpressionWorldPosition, -1280, -510)
        time = mel.create_material_expression(mat, u.MaterialExpressionTime, -1280, -380)
        code = """
float phase=dot(P.xy,float2(.011,.006));
float puff=sin(phase-Clock*2.2)+.38*sin(phase*2.26-Clock*3.4);
return float3(1.,-.38,-.08)*puff*Growth.x*Growth.x*SWAY;
"""
        sway = .26 if name in ("Iceplant", "Rush") else .87 if name in ("Rooibos", "Tussock") else 1.42
        motion = program(mat, -640, -305, types.CMOT_FLOAT3,
                         {"P": position, "Growth": uv, "Clock": time}, code.replace("SWAY", str(sway)))
        output(motion, "", props.MP_WORLD_POSITION_OFFSET)
    if not assets.save_loaded_asset(mat, False):
        raise RuntimeError("Cannot save material " + name)
    return mat


for species, row in library_index.items():
    field_maps[species] = {}
    for suffix, digest in row["maps"].items():
        key = species + suffix
        path = field / species / (key + ".jpg")
        if hashlib.md5(path.read_bytes()).hexdigest() != digest:
            raise RuntimeError("Damaged source " + key)
        tex = import_one(path, "T_" + key + "_" + digest[:10])
        color, compression, sampler = channels[suffix]
        for setting, val in (("compression_settings", compression), ("srgb", color), ("never_stream", True)):
            if tex.get_editor_property(setting) != val:
                tex.set_editor_property(setting, val)
        if not assets.save_loaded_asset(tex, False):
            raise RuntimeError("Cannot save map " + key)
        if row["model"]:
            field_maps[species][suffix] = (tex, sampler)
        else:
            textures[key] = (tex, sampler)

field_mats = {name: field_material(name, "Cut" in row["maps"])
              for name, row in library_index.items() if row["model"]}
for variant in prototypes:
    label, species = variant["mesh"], variant["name"]
    opts = u.FbxImportUI()
    opts.set_editor_property("automated_import_should_detect_type", False)
    opts.set_editor_property("mesh_type_to_import", u.FBXImportType.FBXIT_STATIC_MESH)
    for option in ("import_materials", "import_textures", "import_as_skeletal", "import_animations"):
        opts.set_editor_property(option, False)
    data = opts.get_editor_property("static_mesh_import_data")
    for k, v in (("combine_meshes", True), ("auto_generate_collision", False), ("generate_lightmap_u_vs", False)):
        data.set_editor_property(k, v)
    model = import_one(field / (label + ".fbx"), label, opts)
    if not isinstance(model, u.StaticMesh):
        raise RuntimeError("Not a mesh " + label)
    model.set_material(0, field_mats[species])
    if not assets.save_loaded_asset(model, False):
        raise RuntimeError("Could not save " + label)
    extent = model.get_bounds().box_extent
    if not 10 < max(extent.x, extent.y) < 62 or not 2 < extent.z < 140:
        raise ValueError("Incorrect FBX scale for " + label + str(extent))
    u.log_warning(f"Field mesh {label}: {species} {extent.x:.2f} {extent.y:.2f} {extent.z:.2f} cm")
