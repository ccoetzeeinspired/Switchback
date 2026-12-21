#include "CoastMode.h"
#include "Async/Async.h"
#include "Modules/ModuleManager.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "ProceduralMeshComponent.h"
#include "Common/UdpSocketBuilder.h"
#include "SocketSubsystem.h"
#include "Materials/MaterialInterface.h"
#include "GameFramework/PlayerController.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Pass, "Pass");
ACoastMode::ACoastMode(){
 PrimaryActorTick.bCanEverTick=true;
 DefaultPawnClass=nullptr;
}

void ACoastMode::BeginPlay(){
 Super::BeginPlay();
 Feed=FUdpSocketBuilder(TEXT("PassFeed")).AsNonBlocking().BoundToEndpoint(FIPv4Endpoint(FIPv4Address(127,0,0,1),8997)).WithReceiveBufferSize(65536);
 if(!Feed){UE_LOG(LogTemp,Error,TEXT("Motion port unavailable"));FPlatformMisc::RequestExit(false);return;}
 if(FParse::Param(FCommandLine::Get(),TEXT("PassHosted")))LastHost=FPlatformTime::Seconds();
 DataRoot=FPaths::ProjectSavedDir();
 FParse::Value(FCommandLine::Get(),TEXT("PassData="),DataRoot);
 TArray<uint8> Map;
 if(FFileHelper::LoadFileToArray(Map,*(DataRoot/TEXT("cape.bin")))&&Map.Num()>16){
  FMemory::Memcpy(&Course.Cols,Map.GetData(),4);FMemory::Memcpy(&Course.Rows,Map.GetData()+4,4);
  FMemory::Memcpy(&Course.Width,Map.GetData()+8,4);FMemory::Memcpy(&Course.Depth,Map.GetData()+12,4);
  if(Course.Cols>1&&Course.Rows>1&&Course.Cols<=1600&&Course.Rows<=1600&&Course.Width>0&&Course.Depth>0&&Map.Num()==16+2*Course.Cols*Course.Rows){
   Course.Grid.SetNum(Course.Cols*Course.Rows);FMemory::Memcpy(Course.Grid.GetData(),Map.GetData()+16,2*Course.Cols*Course.Rows);
  }
 }
 View=GetWorld()->SpawnActor<ACameraActor>();
 IConsoleManager::Get().FindConsoleVariable(TEXT("t.MaxFPS"))->Set(60.f,ECVF_SetByCode);
 auto& Post=View->GetCameraComponent()->PostProcessSettings;
 Post.bOverride_AutoExposureBias=true;
 Post.AutoExposureBias=-.35f;
 Post.bOverride_VignetteIntensity=true;
 Post.VignetteIntensity=.28f;
 View->GetCameraComponent()->FieldOfView=79;
 View->GetCameraComponent()->bConstrainAspectRatio=false;
 auto* PC=GetWorld()->GetFirstPlayerController();
 PC->bAutoManageActiveCameraTarget=false;
 PC->SetViewTarget(View);
 AActor* WorldMesh=GetWorld()->SpawnActor<AActor>();
 Land=NewObject<UProceduralMeshComponent>(WorldMesh);
 WorldMesh->SetRootComponent(Land);
 Land->RegisterComponent();
 UMaterialInterface* Palette=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Pass/M_Palette.M_Palette"));
#if WITH_EDITOR
 if(!Palette)Palette=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/EngineDebugMaterials/VertexColorViewMode_ColorOnly.VertexColorViewMode_ColorOnly"));
#endif
 Land->SetMaterial(0,Palette);
 auto NewMesh=[&](){
  auto* Item=NewObject<UProceduralMeshComponent>(WorldMesh);
  Item->RegisterComponent();Item->SetMaterial(0,Palette);
  return Item;
 };
 Riders=NewMesh();Atmosphere=NewMesh();Rain=NewMesh();
 MakeSky();
 UE_LOG(LogTemp,Display,TEXT("Switchback ready"));
}
void ACoastMode::EndPlay(const EEndPlayReason::Type Reason){
 if(Next.IsValid())Next.Wait();
 if(Feed){Feed->Close();ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->DestroySocket(Feed);Feed=nullptr;}
 Super::EndPlay(Reason);
}
void ACoastMode::Tick(float Dt){
 Super::Tick(Dt);
 if(!Feed)return;
 struct FPacket {float D,V;uint32 Rev,Seq,Cam;float Range,Yaw,Rpm;uint32 Light,Climate,Count;float Group[12][3];uint32 Jersey;} P;
 static_assert(sizeof(FPacket)==192,"Motion wire layout");
 int32 N;
 if(LastHost>0 && FPlatformTime::Seconds()-LastHost>12){
  FPlatformMisc::RequestExit(false);return;
 }
 Age+=Dt;
 for(int I=0;I<32;++I){
  auto Peer=ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->CreateInternetAddr();
  if(!Feed->RecvFrom(reinterpret_cast<uint8*>(&P),sizeof(P),N,*Peer))break;
  if(N==1){LastHost=FPlatformTime::Seconds();continue;}
  if(N!=sizeof(P))continue;
  if(!(P.D>=0&&P.D<=2000000&&P.V>=0&&P.V<=100))continue;
  if(P.Rev!=Revision){
   TArray<uint8> Data;
   if(!FFileHelper::LoadFileToArray(Data,*(DataRoot/TEXT("track.bin")))||Data.Num()<36||Data.Num()>192012||Data.Num()%4)continue;
   FMemory::Memcpy(&Course.Length,Data.GetData(),4);
   if(!(Course.Length>=1&&Course.Length<=2000000))continue;
   int Count,Kind;
   FMemory::Memcpy(&Count,Data.GetData()+4,4);FMemory::Memcpy(&Kind,Data.GetData()+8,4);
   if(Count<2||Count>16000||Data.Num()!=12+12*Count)continue;
   Course.Heights.SetNum(Count);Course.Path.Reset();
   Course.Cape=Kind==2&&Course.Grid.Num()>0;
   for(int J=0;J<Count;J++){
    float XYZ[3];FMemory::Memcpy(XYZ,Data.GetData()+12+12*J,12);
    Course.Heights[J]=XYZ[0];
    if(Kind)Course.Path.Add(FVector2D(XYZ[1],XYZ[2]));
   }
   UE_LOG(LogTemp,Display,TEXT("Route %d stations, geometry %d, terrain %d"),Count,Kind,int(Course.Cape));
   Revision=P.Rev;Chunk=-1;
  }
  Feed->SendTo(reinterpret_cast<uint8*>(&P.Seq),4,N,*Peer);
  RiderRPM=P.Rpm;Kit=FMath::Min(5u,P.Jersey);
  Field.Reset();
  for(uint32 J=0;J<FMath::Min(P.Count,12u);J++)Field.Emplace(P.Group[J][0],P.Group[J][1],P.Group[J][2]);
  if(int(P.Light)!=SunMode||int(P.Climate)!=WeatherMode){
   SunMode=P.Light;WeatherMode=P.Climate;Chunk=-1;MakeSky();
  }
  CameraMode=P.Cam;Radius=P.Range;Orbit=P.Yaw;
  Sample=P.D;Speed=P.V;Age=0;
  if(Chunk<0||FMath::Abs(Station-Sample)>5||Speed==0)Station=Sample;
 }
 double Target=Sample+Speed*FMath::Min(Age,0.18);
 Station=FMath::Lerp(Station+(Age<0.18?Speed*Dt:0.),Target,1-exp(-8*Dt));
 Clock+=Dt;
 StreamLand();
 FVector Eye=Point(Station,-1.65,1.62);
 FRotator Aim=(Point(Station+9,-1.65,1.33)-Eye).Rotation();
 if(CameraMode==1||CameraMode==2){
  const bool Chase=CameraMode==1;
  Eye=Point(Station-(Chase?5.2:14.),-1.65,Chase?2.25:9.);
  Aim=(Point(Station+(Chase?3.5:7.),-1.65,Chase?1.02:.8)-Eye).Rotation();
 }else if(CameraMode==3){
  FVector Focus=Point(Station,0,0);
  Eye=Focus+FVector(-cos(Orbit)*.76,-sin(Orbit)*.76,.77)*Radius*100;
  Aim=(Focus-Eye).Rotation();
 }
 View->SetActorLocationAndRotation(Eye,Aim);
 Atmosphere->SetWorldLocation(Eye);
 Precipitation(Eye,Aim);
 #include "Riders.inl"
}


void ACoastMode::StreamLand(){
 const int Zone=int(Station/128);
 if(Next.IsValid()){
  if(!Next.IsReady())return;
  auto Pending=Next.Consume();
  if(Pending->Version==Revision&&Pending->SunMode==SunMode&&Pending->WeatherMode==WeatherMode&&
      FMath::Abs(Zone-Pending->Start/128)<=1){
   Chunk=Pending->Start/128;
   Land->CreateMeshSection(0,Pending->V,Pending->T,{}, {},Pending->C,{},false);
  }
 }
 if(Chunk==Zone)return;
 TSharedPtr<FPassTerrain> Tile=MakeShared<FPassTerrain>(Course);
 Tile->Version=Revision;Tile->Start=Zone*128;
 Tile->SunMode=SunMode;Tile->WeatherMode=WeatherMode;
 Next=Async(EAsyncExecution::ThreadPool,[Tile](){Tile->Generate();return Tile;});
}
