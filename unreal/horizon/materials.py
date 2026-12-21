"""Generate Horizon's render materials in a separate Unreal project."""
from pathlib import Path
import unreal as u

source = Path(__file__).resolve().parent
mel = u.MaterialEditingLibrary
assets = u.EditorAssetLibrary
tools = u.AssetToolsHelpers.get_asset_tools()
types = u.CustomMaterialOutputType
props = u.MaterialProperty

def make(name, lit=False):
    assetpath = "/Game/Pass/" + name
    if assets.does_asset_exist(assetpath):
        mat = assets.load_asset(assetpath)
        mel.delete_all_material_expressions(mat)
    else:
        mat = tools.create_asset(name, "/Game/Pass", u.Material, u.MaterialFactoryNew())
    mat.set_editor_property("two_sided", not lit)
    mat.set_editor_property("tangent_space_normal", False)
    mat.set_editor_property("shading_model", u.MaterialShadingModel.MSM_DEFAULT_LIT if lit else u.MaterialShadingModel.MSM_UNLIT)
    return mat

def output(node, pin, prop):
    if not mel.connect_material_property(node, pin, prop):
        raise RuntimeError(f"Cannot bind {pin} to {prop}")

def shader(name, filename, lit):
    mat = make(name, lit)
    code = mel.create_material_expression(mat, u.MaterialExpressionCustom, -450, 0)
    code.set_editor_property("description", name)
    code.set_editor_property("output_type", types.CMOT_FLOAT3)
    code.set_editor_property("code", (source/"noise.hlsl").read_text() + "\n" + (source/filename).read_text())
    nodes = [
        ("EyeRay",u.MaterialExpressionCameraVectorWS),
        ("Seconds",u.MaterialExpressionTime),
        ("Climate",u.MaterialExpressionVectorParameter),
        ("SunVector",u.MaterialExpressionVectorParameter)
    ]
    if lit:
        nodes += [
            ("Paint",u.MaterialExpressionVertexColor),
            ("Surface",u.MaterialExpressionTextureCoordinate),
            ("PositionCm",u.MaterialExpressionWorldPosition),
            ("RangeCm",u.MaterialExpressionPixelDepth)
        ]
    inputs=[]
    for key,kind in nodes:
        entry=u.CustomInput()
        entry.set_editor_property("input_name",key)
        inputs.append(entry)
    code.set_editor_property("inputs",inputs)
    if lit:
        outputs=[]
        for key,typ in [("GlowRGB",types.CMOT_FLOAT3),("BumpWS",types.CMOT_FLOAT3),("Rough",types.CMOT_FLOAT1)]:
            entry=u.CustomOutput()
            entry.set_editor_property("output_name",key)
            entry.set_editor_property("output_type",typ)
            outputs.append(entry)
        code.set_editor_property("additional_outputs",outputs)
    if lit:
        wind=mel.create_material_expression(mat,u.MaterialExpressionCustom,-450,-360)
        wind.set_editor_property("output_type",types.CMOT_FLOAT3)
        wind.set_editor_property("code",(source/"wind.hlsl").read_text())
        wind.set_editor_property("inputs",[x for x in inputs if str(x.get_editor_property("input_name")) in ("Seconds","Surface","PositionCm","Climate")])
        output(wind,"",props.MP_WORLD_POSITION_OFFSET)
    for i,(key,kind) in enumerate(nodes):
        node=mel.create_material_expression(mat,kind,-950,i*210)
        if kind==u.MaterialExpressionVectorParameter:
            node.set_editor_property("parameter_name",key)
            node.set_editor_property("default_value",u.LinearColor(1,0,.5,1) if key=="SunVector" else u.LinearColor(0,0,0,0))
        if lit and key in ("Seconds","Surface","PositionCm","Climate"):
            if not mel.connect_material_expressions(node,"",wind,key):
                raise RuntimeError("Cannot bind wind "+key)
        if not mel.connect_material_expressions(node,"",code,key):
            raise RuntimeError("Cannot bind "+key)
    output(code,"",props.MP_BASE_COLOR if lit else props.MP_EMISSIVE_COLOR)
    if lit:
        output(code,"GlowRGB",props.MP_EMISSIVE_COLOR)
        output(code,"BumpWS",props.MP_NORMAL)
        output(code,"Rough",props.MP_ROUGHNESS)
    if not assets.save_loaded_asset(mat,False):
        raise RuntimeError("Failed saving "+name)

palette=make("M_Palette")
output(mel.create_material_expression(palette,u.MaterialExpressionVertexColor,-260,0),"",props.MP_EMISSIVE_COLOR)
assets.save_loaded_asset(palette,False)
shader("M_Atmosphere","sky.hlsl",False)
shader("M_Horizon","surface.hlsl",True)
