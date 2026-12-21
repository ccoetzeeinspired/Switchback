using UnrealBuildTool;
public class PassTarget : TargetRules {
 public PassTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Game;
  DefaultBuildSettings = BuildSettingsVersion.Latest;
  ExtraModuleNames.Add("Pass");
 }
}
