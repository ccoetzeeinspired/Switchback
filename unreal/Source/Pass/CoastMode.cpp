#include "CoastMode.h"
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

double ACoastMode::Height(double D) const {
 if(Heights.Num()<2) return 0;
 double K=FMath::Clamp(D/Length,0.,1.)*(Heights.Num()-1);
 int I=FMath::Min(int(K),Heights.Num()-2);
 return FMath::Lerp(double(Heights[I]),double(Heights[I+1]),K-I);
}
FVector2D ACoastMode::Center(double D) const {
 double K=D/Length*(Path.Num()-1);
 int I=FMath::Clamp(int(K),0,Path.Num()-2);
 // Cubic interpolation keeps the camera tangent continuous through GPX samples.
 auto A=Path[FMath::Max(0,I-1)],B=Path[I],C=Path[I+1],E=Path[FMath::Min(Path.Num()-1,I+2)];
 if(K<0||K>Path.Num()-1)return B+(C-B)*(K-I);
 return FMath::CubicInterp(B,(C-A)*.5,C,(E-B)*.5,K-I);
}
double ACoastMode::Ground(FVector2D P,int* Cover) const {
 double X=P.X*Cols/Width-.5,Y=P.Y*Rows/Depth-.5;
 if(X<0||Y<0||X>=Cols-1||Y>=Rows-1){if(Cover)*Cover=4;return -2;}
 int I=int(Y)*Cols+int(X);
 if(Cover)*Cover=Grid[I]>>13;
 auto Z=[&](int J){return (Grid[J]>>13)==4?-2.:double(Grid[J]&8191)-512;};
 return FMath::Lerp(FMath::Lerp(Z(I),Z(I+1),X-int(X)),FMath::Lerp(Z(I+Cols),Z(I+Cols+1),X-int(X)),Y-int(Y));
}
FVector ACoastMode::Point(double D,double Y,double Z) const {
 // Lateral offset normal to the winding centreline. Inputs in metres.
 if(Path.Num()){
  FVector2D T=(Center(D+3)-Center(D-3)).GetSafeNormal();
  auto XY=Center(D)+FVector2D(-T.Y,T.X)*Y;
  return FVector(XY.X,XY.Y,Height(D)+Z)*100;
 }
 double Bend=16*sin(D/62)+38*cos(D/137);
 double Slope=16./62*cos(D/62)-38./137*sin(D/137);
 double L=Y/sqrt(1+Slope*Slope);
 return FVector(D-L*Slope,Bend+L,Height(D)+Z)*100;
}
void ACoastMode::BeginPlay(){
 Super::BeginPlay();
 Feed=FUdpSocketBuilder(TEXT("PassFeed")).AsNonBlocking().BoundToEndpoint(FIPv4Endpoint(FIPv4Address(127,0,0,1),8997)).WithReceiveBufferSize(65536);
 if(!Feed){UE_LOG(LogTemp,Error,TEXT("Motion port unavailable"));return;}
 if(FParse::Param(FCommandLine::Get(),TEXT("PassHosted")))LastHost=FPlatformTime::Seconds();
 TArray<uint8> Map;
 if(FFileHelper::LoadFileToArray(Map,*(FPaths::ProjectSavedDir()/TEXT("cape.bin")))&&Map.Num()>16){
  FMemory::Memcpy(&Cols,Map.GetData(),4);FMemory::Memcpy(&Rows,Map.GetData()+4,4);
  FMemory::Memcpy(&Width,Map.GetData()+8,4);FMemory::Memcpy(&Depth,Map.GetData()+12,4);
  if(Cols>1&&Rows>1&&Cols<=1600&&Rows<=1600&&Width>0&&Depth>0&&Map.Num()==16+2*Cols*Rows){
   Grid.SetNum(Cols*Rows);FMemory::Memcpy(Grid.GetData(),Map.GetData()+16,2*Cols*Rows);
  }
 }
 View=GetWorld()->SpawnActor<ACameraActor>();
 IConsoleManager::Get().FindConsoleVariable(TEXT("t.MaxFPS"))->Set(60.f,ECVF_SetByCode);
 auto& Post=View->GetCameraComponent()->PostProcessSettings;
 Post.bOverride_AutoExposureBias=true;
 Post.AutoExposureBias=-.35f;
 Post.bOverride_VignetteIntensity=true;
 Post.VignetteIntensity=.28f;
 View->GetCameraComponent()->FieldOfView=83;
 View->GetCameraComponent()->bConstrainAspectRatio=false;
 auto* PC=GetWorld()->GetFirstPlayerController();
 PC->bAutoManageActiveCameraTarget=false;
 PC->SetViewTarget(View);
 AActor* WorldMesh=GetWorld()->SpawnActor<AActor>();
 Land=NewObject<UProceduralMeshComponent>(WorldMesh);
 WorldMesh->SetRootComponent(Land);
 Land->RegisterComponent();
 Land->SetMaterial(0,LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/EngineDebugMaterials/VertexColorViewMode_ColorOnly.VertexColorViewMode_ColorOnly")));
 UE_LOG(LogTemp,Display,TEXT("Switchback ready"));
}
void ACoastMode::EndPlay(const EEndPlayReason::Type Reason){
 if(Feed){Feed->Close();ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM)->DestroySocket(Feed);Feed=nullptr;}
 Super::EndPlay(Reason);
}
void ACoastMode::Tick(float Dt){
 Super::Tick(Dt);
 if(!Feed)return;
 struct FPacket {float D,V;uint32 Rev,Seq,Cam;float Range,Yaw;} P;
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
   if(!FFileHelper::LoadFileToArray(Data,*(FPaths::ProjectSavedDir()/TEXT("track.bin")))||Data.Num()<36||Data.Num()>192012||Data.Num()%4)continue;
   FMemory::Memcpy(&Length,Data.GetData(),4);
   if(!(Length>=1&&Length<=2000000))continue;
   int Count,Kind;
   FMemory::Memcpy(&Count,Data.GetData()+4,4);FMemory::Memcpy(&Kind,Data.GetData()+8,4);
   if(Count<2||Count>16000||Data.Num()!=12+12*Count)continue;
   Heights.SetNum(Count);Path.Reset();
   Cape=Kind==2&&Grid.Num()>0;
   for(int J=0;J<Count;J++){
    float XYZ[3];FMemory::Memcpy(XYZ,Data.GetData()+12+12*J,12);
    Heights[J]=XYZ[0];
    if(Kind)Path.Add(FVector2D(XYZ[1],XYZ[2]));
   }
   UE_LOG(LogTemp,Display,TEXT("Route %d stations, geometry %d, terrain %d"),Count,Kind,int(Cape));
   Revision=P.Rev;Chunk=-1;
  }
  Feed->SendTo(reinterpret_cast<uint8*>(&P.Seq),4,N,*Peer);
  CameraMode=P.Cam;Radius=P.Range;Orbit=P.Yaw;
  Sample=P.D;Speed=P.V;Age=0;
  if(Chunk<0||FMath::Abs(Station-Sample)>5||Speed==0)Station=Sample;
 }
 double Target=Sample+Speed*FMath::Min(Age,0.18);
 Station=FMath::Lerp(Station+(Age<0.18?Speed*Dt:0.),Target,1-exp(-8*Dt));
 int Zone=int(Station/128);
 if(Zone!=Chunk){Chunk=Zone;Build(Zone*128);}
 FVector Eye=Point(Station,-1.65,1.62);
 FRotator Aim=(Point(Station+9,-1.65,1.33)-Eye).Rotation();
 if(CameraMode==1||CameraMode==2){
  double Rise=CameraMode==1?4.:32.;
  Eye=Point(Station,-1.65,Rise);
  Aim=(Point(Station+(CameraMode==1?16:54),-1.65,1.6)-Eye).Rotation();
 }else if(CameraMode==3){
  FVector Focus=Point(Station,0,0);
  Eye=Focus+FVector(-cos(Orbit)*.76,-sin(Orbit)*.76,.77)*Radius*100;
  Aim=(Focus-Eye).Rotation();
 }
 View->SetActorLocationAndRotation(Eye,Aim);
}

void ACoastMode::Build(int Start){
 TArray<FVector> V;
 TArray<FColor> C;
 TArray<int32> T;
 V.Reserve(420000);C.Reserve(420000);T.Reserve(1260000);
 auto Quad=[&](FVector A,FVector B,FVector D,FVector E,uint32 Hex,double Shade=1.,double Top=1.){
  int I=V.Num();
  V.Append({A,B,D,E});
  auto Tint=[&](double F){
   auto Channel=[F](int X){double S=FMath::Clamp(F*X/255.,0.,1.);return uint8(255*S*S*sqrt(S)+.5);};
   return FColor(Channel(Hex>>16),Channel((Hex>>8)&255),Channel(Hex&255));
  };
  FColor Upper=Hex==0xffedd2 ? FColor(9,86,185) : Tint(Top*Shade);
  C.Append({Tint(Shade),Tint(Shade),Upper,Upper});
  T.Append({I,I+1,I+2,I,I+2,I+3,I+2,I+1,I,I+3,I+2,I});
 };

 FVector Origin=Point(Start,0,0);
 if(Cape){
  #include "Peninsula.inl"
  Land->CreateMeshSection(0,V,T,{}, {}, C,{},false);
  return;
 }
 auto Sky=[&](double X,double Y,double Z){return Origin+FVector(X,Y,Z)*100;};
 // Gradient horizon and distant ranges.
 for(int J=0;J<48;J++){
  auto Arc=[&](int K,double Radius,double Z){double A=K*PI/24;return Sky(Radius*cos(A),Radius*sin(A),Z);};
  Quad(Arc(J,2400,-1100),Arc(J+1,2400,-1100),Arc(J+1,2400,30),Arc(J,2400,30),0xffe8bd);
  Quad(Arc(J,2400,30),Arc(J+1,2400,30),Arc(J+1,2400,930),Arc(J,2400,930),0xffedd2,1.,0.22);
  Quad(Arc(J,2400,930),Arc(J+1,2400,930),Arc(J+1,2400,3200),Arc(J,2400,3200),0x43a5e0);
  for(int Layer=0;Layer<3;Layer++){
   auto Peak=[&](int K){return Arc(K,1900-350*Layer,85+105*sin(K*1.6+Layer)+65*cos(K*3.3)-52*Layer);};
   Quad(Arc(J,1900-350*Layer,-500),Arc(J+1,1900-350*Layer,-500),Peak(J+1),Peak(J),Layer==0?0xb4b3bd:Layer==1?0x8699aa:0x577990);
  }
 }
 Quad(Sky(-400,-800,-48),Sky(-400,2200,-48),Sky(2100,2200,-48),Sky(2100,-800,-48),0x168698,1,1.65);
 FRandomStream Sea(207);
 for(int I=0;I<900;I++){
  double X=Sea.FRandRange(35,1250),Y=Sea.FRandRange(60,950),W=Sea.FRandRange(1,16);
  Quad(Sky(X,Y,-47.8),Sky(X,Y+W,-47.8),Sky(X+1,Y+W,-47.8),Sky(X+1,Y,-47.8),0xc6eee5,Sea.FRandRange(.55f,.94f));
 }
 for(int I=0;I<40;I++){
  auto Sun=[&](int J){return Sky(1570,630+63*cos(J*PI/20),250+63*sin(J*PI/20));};
  Quad(Sun(I),Sun(I+1),Sky(1570,630,250),Sky(1570,630,250),0xfff3be);
 }
 for(int I=Start-48;I<Start+920;I+=2){
  FRandomStream R(I+95241);
  auto Strip=[&](double A,double B,double Z,double W,uint32 Color,double L=2.,double F=1.){
   Quad(Point(I,A,Z),Point(I+L,A,Z),Point(I+L,B,W),Point(I,B,W),Color,F);
  };
  Strip(-6,5,-.04,-.04,0xb8a17e);
  Strip(-3.8,3.8,0,0,0x505969,2,R.FRandRange(.98f,1.02f));
  for(double Y:{-3.57,3.46})Strip(Y,Y+.11,.014,.014,0xffd573);
  if(I%6==0)Strip(-.065,.065,.02,.02,0xfff8df);
  Strip(4.7,20,-.04,-350,0x94745c);
  Strip(4.2,4.2,.45,.72,0x979ea2);
  Strip(4.2,4.38,.72,.72,0xe6e1cf);
  if(I%4==0){
   Strip(4.24,4.24,-.04,.86,0x53565b,.15);
   Quad(Point(I,4.15,.65),Point(I,4.35,.65),Point(I,4.35,.81),Point(I,4.15,.81),0xff7c2d);
  }
  auto Rock=[&](int X,int K){
   double Y=-4.9-K*(2.8+sin(X*.042))-.65*sin(X*.7+K);
   double Z=K*(4.8+2.2*cos(X*.031)+.9*sin(X*.34+K));
   return Point(X,Y,Z-.05);
  };
  for(int K=0;K<6;K++){
   Quad(Rock(I,K),Rock(I+2,K),Rock(I+2,K+1),Rock(I,K+1),K==5?0x788049:0xbf906d,R.FRandRange(.52f,1.05f),1.12);
  }
  // Windswept trees and canopy shadows on the cliff shoulder.
  if(I%38==0 || I%46==0){
   double Y=-4.55,S=R.FRandRange(.65f,1.25f);
   Strip(Y,-1,.023,.023,0x333b4a,1.6);
   for(int K=0;K<8;K++){
    auto Ring=[&](int X,double Radius,double Z){
     return Point(I+Radius*cos(X*PI/4)*S,Y+Radius*sin(X*PI/4)*S+.16*Z,Z*S);
    };
    Quad(Ring(K,.12,0),Ring(K+1,.12,0),Ring(K+1,.075,3.6),Ring(K,.075,3.6),0x543f31);
    for(int J=0;J<3;J++){
     double Z=2.7+J*.65,B=1.7-.36*J;
     Quad(Ring(K,B,Z),Ring(K+1,B,Z),Ring(K+1,.2,Z+1.35),Ring(K,.2,Z+1.35),J==2?0x657d43:0x305837,.7+.05*K,1.22);
     Quad(Ring(K,B,Z),Ring(K+1,B,Z),Ring(K+1,0,Z-.28),Ring(K,0,Z-.28),0x253e33);
    }
   }
  }
  for(int J=0;J<4;J++){
   double Y=J==0?4.55:-4.25-R.FRandRange(0,.65f);
   double Size=R.FRandRange(.11f,.66f);
   FVector Crown=Point(I,Y,Size);
   for(int K=0;K<5;K++){
    auto Leaf=[&](int X){return Point(I+Size*cos(X*1.257),Y+Size*sin(X*1.257),-.07);};
    Quad(Leaf(K),Leaf(K+1),Crown,Crown,J%2?0x6d803e:0x8a9347,.65+.1*K,1.35);
   }
  }
 }
 Land->CreateMeshSection(0,V,T,{}, {}, C,{},false);
}
