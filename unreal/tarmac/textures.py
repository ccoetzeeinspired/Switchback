# Inserted by stage.cjs into the shared material generator.
# Name by digest so a revised scan cannot silently use stale imported data.
import json
import hashlib

scan_dir = source.parent / "Scans"
maps = json.loads((scan_dir / "maps.json").read_text())
library = "/Game/Pass/Scans"
assets.make_directory(library)
channels = {
    "Base": (True, u.TextureCompressionSettings.TC_DEFAULT, u.MaterialSamplerType.SAMPLERTYPE_COLOR),
    "Relief": (False, u.TextureCompressionSettings.TC_NORMALMAP, u.MaterialSamplerType.SAMPLERTYPE_NORMAL),
    "Finish": (False, u.TextureCompressionSettings.TC_MASKS, u.MaterialSamplerType.SAMPLERTYPE_MASKS)
}
textures = {}
for prefix in ("Pitch", "Chip", "Grit"):
    for suffix, (is_color, mode, sampler) in channels.items():
        key = prefix + suffix
        file = scan_dir / (key + ".jpg")
        digest = hashlib.md5(file.read_bytes()).hexdigest()
        if digest != maps[key]["md5"]:
            raise RuntimeError(f"Invalid source for {key}")
        name = "T_" + key + "_" + digest[:10]
        dest = library + "/" + name
        if not assets.does_asset_exist(dest):
            task = u.AssetImportTask()
            for prop, val in (("automated", True), ("replace_existing", True), ("save", False),
                              ("filename", str(file)), ("destination_path", library), ("destination_name", name)):
                task.set_editor_property(prop, val)
            tools.import_asset_tasks([task])
            imported = list(task.get_editor_property("imported_object_paths"))
            if len(imported) != 1:
                raise RuntimeError("Texture import failed for " + key)
            if not assets.does_asset_exist(dest) and not assets.rename_asset(imported[0], dest):
                raise RuntimeError("Texture rename failed for " + key)
        texture = assets.load_asset(dest)
        if not isinstance(texture, u.Texture2D):
            raise RuntimeError("Expected Texture2D for " + key)
        changed = False
        for prop, val in (("compression_settings", mode), ("srgb", is_color), ("never_stream", True)):
            if texture.get_editor_property(prop) != val:
                texture.set_editor_property(prop, val)
                changed = True
        if changed or not (source.parent / "Content" / "Pass" / "Scans" / (name + ".uasset")).exists():
            if not assets.save_loaded_asset(texture, False):
                raise RuntimeError("Texture save failed for " + key)
        textures[key] = (texture, sampler)
        u.log("Tarmac map ready " + key)
