# One small unlit material shared by the runtime-generated meshes.
import unreal
tools = unreal.AssetToolsHelpers.get_asset_tools()
mat = tools.create_asset("M_Palette", "/Game/Pass", unreal.Material, unreal.MaterialFactoryNew())
if not mat:
    raise RuntimeError("Could not create palette material")
mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
mat.set_editor_property("two_sided", True)
library = unreal.MaterialEditingLibrary
color = library.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -350, 50)
if not library.connect_material_property(color, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR):
    raise RuntimeError("Missing vertex color")

unreal.EditorAssetLibrary.save_loaded_asset(mat)
