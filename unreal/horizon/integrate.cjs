// Apply the rendering overlay only to the isolated staged tree.
module.exports=({dest,read,save,overlay})=>{
 const prefix='Source/Pass/';
 const edit=(name,before,after)=>overlay(prefix+name,before,after);
 const extend=(name,f)=>save(dest+prefix+name,f(read(dest+prefix+name)));
 for(const part of ['Granite.inl','Coast.inl','Sun.inl','Riders.inl','View.inl'])
   save(dest+prefix+part,read('unreal/horizon/'+part));
 edit('Road.h','TArray<FColor> C;', 'TArray<FColor> C;\n TArray<FVector2D> UV;');
 extend('Road.cpp',s=>s.replace(/ const bool Golden=[^]*? auto Quad=/,` int SurfaceType=0;
 UV.Reserve(520000);
 auto SetSurface=[&](int Id){SurfaceType=Id;};
 auto Quad=`).replace(/  const bool Lit=[^]*?  C.Append/, `  // World-aligned detail uses UV.x for the layer and UV.y for road offset.
  UV.AddUninitialized(4);
  for(int32 Index=I;Index<I+4;Index++)UV[Index]=FVector2D(SurfaceType,0);
  auto Tint=[&](double F){
   auto Channel=[&](int X){double S=FMath::Clamp(F*X/255.,0.,1.);return uint8(255*S*S+.5);};
   return FColor(Channel(Hex>>16),Channel((Hex>>8)&255),Channel(Hex&255));
  };
  const FColor Lower=Tint(Shade),Upper=Top==1.?Lower:Tint(Top*Shade);
  C.Append`));
 extend('Peninsula.inl',s=>s.replace(/auto SeaPoint=[^]*?\/\/ Dense near/,'#include "Coast.inl"\n// Dense near')
   .replace(' Quad(A,B,D,E,Hex,Light);',' SetSurface(6);Quad(A,B,D,E,Hex,Light);SetSurface(0);')
   .replace('  Quad(From.At(A,Z),To.At(A,Z),To.At(B,W),From.At(B,W),Color,F);',`  Quad(From.At(A,Z),To.At(A,Z),To.At(B,W),From.At(B,W),Color,F);
  int Last=UV.Num()-4;
  UV[Last].Y=UV[Last+1].Y=A;UV[Last+2].Y=UV[Last+3].Y=B;`)
   .replace(/ Strip\(-5.12,[^]*? const double GroundHere/, ` SetSurface(5);Strip(-5.12,5.12,-.045,-.045,0xb6a183);
 SetSurface(1);Strip(-3.94,3.94,0,0,0x545e69,Wear);
 SetSurface(7);
 if(I%6==0)Strip(-.062,.062,.016,.016,0xf8f2da);
 SetSurface(0);
 const double GroundHere`)
   .replace('  Strip(3.53*Y','  SetSurface(7);Strip(3.53*Y')
   .replace('  Strip(3.94*Y','  SetSurface(5);Strip(3.94*Y')
   .replace('  for(int L=1;L<=4;L++){','  SetSurface(Bank>4?2:5);\n  for(int L=1;L<=4;L++){')
   .replace('  if(Rail){','  SetSurface(0);\n  if(Rail){')
   .replace('  if(!Close||Cover==4)continue;', '  #include "Granite.inl"\n  if(!Close||!Urban||Cover==4)continue;'));
 edit('CoastMode.h',' FString DataRoot;',` FString DataRoot;
 class UDirectionalLightComponent* KeyLight=nullptr;
 class UMaterialInstanceDynamic* GroundPaint=nullptr;
 UMaterialInstanceDynamic* SkyPaint=nullptr;
 int Sweep=-1;
 double HeadPhase=0,Lean=0,Lens=79,DisplaySpeed=0,FrameTime=0;
 int FrameCount=0,RenderScale=100;
 bool Adaptive=false;
 float Daylight=0,Clouds=0;
 void Illuminate();`);
 extend('CoastMode.cpp',s=>s.replace('#include "CoastMode.h"',`#include "CoastMode.h"
#include "Components/DirectionalLightComponent.h"
#include "Materials/MaterialInstanceDynamic.h"`)
  .replace(' MakeSky();',` Atmosphere->SetCastShadow(false);Rain->SetCastShadow(false);
 GroundPaint=Land->CreateDynamicMaterialInstance(0,LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Pass/M_Horizon.M_Horizon")));
 SkyPaint=Atmosphere->CreateDynamicMaterialInstance(0,LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Pass/M_Atmosphere.M_Atmosphere")));
 KeyLight=NewObject<UDirectionalLightComponent>(WorldMesh);
 KeyLight->SetMobility(EComponentMobility::Movable);
 KeyLight->RegisterComponent();
 KeyLight->SetDynamicShadowDistanceMovableLight(16000.f);
 KeyLight->SetDynamicShadowCascades(3);
 KeyLight->SetCascadeDistributionExponent(2.8f);
 KeyLight->SetLightSourceAngle(1.1f);
 MakeSky();Illuminate();`)
  .replace('Chunk=-1;MakeSky();','Chunk=-1;Illuminate();')
  .replace('Pending->T,{}, {},Pending->C','Pending->T,{}, Pending->UV,Pending->C')
  .replace('127,0,0,1),9197','127,0,0,1),FParse::Param(FCommandLine::Get(),TEXT("PassReview"))?9297:9197')
  .replace('uint32 Light,Climate,Count;', 'float Light,Climate;uint32 Count;')
  .replace(/  if\(int\(P.Light\)[^]*?  CameraMode=P.Cam;/,`  if(P.Light>=0 && P.Light<=2 && P.Climate>=0 && P.Climate<=2 &&
     (Daylight!=P.Light || Clouds!=P.Climate)){
   Daylight=P.Light;Clouds=P.Climate;
   WeatherMode=Clouds>1.45f?2:0;
   Illuminate();
  }
  CameraMode=P.Cam;`)
  .replace('Pending->SunMode==SunMode&&Pending->WeatherMode==WeatherMode&&','')
  .replace(' MakeSky();Illuminate();',` MakeSky();Illuminate();
 Adaptive=FParse::Param(FCommandLine::Get(),TEXT("Adaptive"));
 if(FParse::Param(FCommandLine::Get(),TEXT("Eco"))){
  KeyLight->SetDynamicShadowCascades(1);
  KeyLight->SetDynamicShadowDistanceMovableLight(5600.f);
  IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"))->Set(85.f,ECVF_SetByCode);
 }`)
  .replace(' Clock+=Dt;',` Clock+=Dt;
 if(Course.Cape && Course.Length>108000 && FParse::Param(FCommandLine::Get(),TEXT("PassSweep"))){
  if(Sweep<0)Sweep=0;
  if(Chunk==Sweep && Sweep*128<Course.Length){
   if(Sweep%100==0)UE_LOG(LogTemp,Display,TEXT("Checked section %d"),Sweep);
   Sweep++;
   if(Sweep*128>=Course.Length)UE_LOG(LogTemp,Display,TEXT("Horizon traversal complete: %d sections"),Sweep);
  }
  Station=FMath::Min(double(Sweep)*128.+1.,double(Course.Length));
  CameraMode=0;
 }`)
  .replace(' View->SetActorLocationAndRotation(Eye,Aim);','#include "View.inl"')
  .replace('83.f','79.f')+'\n#include "Sun.inl"\n');
 overlay('Config/DefaultEngine.ini','r.AntiAliasingMethod=1','r.AntiAliasingMethod=2');
 overlay('Config/DefaultEngine.ini','r.ScreenPercentage=100','r.ScreenPercentage=100\nr.Shadow.MaxResolution=2048\nr.Tonemapper.Sharpen=0.25\nr.TemporalAACurrentFrameWeight=0.12');
};
