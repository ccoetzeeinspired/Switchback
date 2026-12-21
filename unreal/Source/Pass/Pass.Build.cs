using UnrealBuildTool;
public class Pass : ModuleRules {
 public Pass(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[]{"Core","CoreUObject","Engine","ProceduralMeshComponent","Sockets","Networking"});
 }
}
