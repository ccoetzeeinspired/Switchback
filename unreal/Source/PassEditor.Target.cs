using UnrealBuildTool;
public class PassEditorTarget : TargetRules {
 public PassEditorTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Editor;
  DefaultBuildSettings = BuildSettingsVersion.Latest;
  ExtraModuleNames.Add("Pass");
 }
}
