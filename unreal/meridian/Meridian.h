#pragma once
#include "CoreMinimal.h"

// Read-only after route load. EPSG:4326 rasters and OSM extracts are converted
// to the same east/south metre frame by the offline pack builder.
struct FMeridianRoad {
 uint8 Kind=0,Flags=0,Lanes=0,Speed=0;
 bool Crossing=false,Signal=false,Stop=false;
 int8 Bus=0,Tree=0,Lamp=0;
 bool Bridge()const{return (Flags&2)!=0;}
 bool Gravel()const{return (Flags&8)!=0;}
};
struct FMeridianMap {
 #include "Elevation.inl"
 TArray<uint8> Pixels;
 int32 W=0,H=0;
 float Width=1,Depth=1;
 TArray<FMeridianRoad> Way;
 const FMeridianRoad& At(int D)const{
  static const FMeridianRoad Empty;
  return D>=0&&Way.IsValidIndex(D/2)?Way[D/2]:Empty;
 }
 void LoadColour(const FString& Name){
  const int64 Bytes=IFileManager::Get().FileSize(*Name);
  if(Bytes<20||Bytes>24000008||!FFileHelper::LoadFileToArray(Pixels,*Name))return;
  FMemory::Memcpy(&W,Pixels.GetData(),4);
  FMemory::Memcpy(&H,Pixels.GetData()+4,4);
  if(W<2||H<2||W>4096||H>4096||8+3*W*H!=Pixels.Num()){
   W=H=0;Pixels.Reset();
  }
 }
 // Bilinear reconstruction before transferring the composite into linear vertex colours.
 FColor Sample(FVector P,FColor Default)const{
  if(W<2)return Default;
  const double U=P.X*.01*W/Width-.5,V0=P.Y*.01*H/Depth-.5;
  if(!(U>=0&&V0>=0&&U<W-1&&V0<H-1))return Default;
  int A=int(U),B=int(V0),I=8+(B*W+A)*3;
  const uint8* Raw=Pixels.GetData()+I;
  if(!(Raw[0]|Raw[1]|Raw[2]))return Default;
  auto Band=[&](int K,uint8 Old){
   const double L=FMath::Lerp(double(Raw[K]),double(Raw[K+3]),U-A);
   K+=3*W;
   const double R=FMath::Lerp(double(Raw[K]),double(Raw[K+3]),U-A);
   const double Tone=FMath::Lerp(L,R,V0-B);
   return uint8(FMath::Min(255.,.16*Old+.84*Tone*Tone/255.));
  };
  return FColor(Band(0,Default.R),Band(1,Default.G),Band(2,Default.B));
 }
 static FIntPoint Bin(FVector2D P){return FIntPoint(FMath::FloorToInt(P.X/64.),FMath::FloorToInt(P.Y/64.));}
 template<class F> void Match(const FString& File,double Len,F&& Centre){
  struct FWay {uint8 Type,Flags,Lanes,Speed;float X,Y,ToX,ToY;};
  static_assert(sizeof(FWay)==20,"Way layout");
  const int64 Size=IFileManager::Get().FileSize(*File);
  TArray<uint8> Raw;
  if(Size<=0||Size>24000000||Size%20||!FFileHelper::LoadFileToArray(Raw,*File)||Raw.Num()!=Size)return;
  const FWay* Ways=reinterpret_cast<const FWay*>(Raw.GetData());
  TMap<FIntPoint,TArray<int>> Bins;
  for(int I=0;I<Raw.Num()/20;I++){
   const FWay& Row=Ways[I];
   const FVector2D A(Row.X,Row.Y),B(Row.ToX,Row.ToY);
   if(A.ContainsNaN()||B.ContainsNaN()||A.GetAbsMax()>240000||B.GetAbsMax()>240000||(A-B).Size()>5001.)continue;
   const int N=FMath::CeilToInt((A-B).Size()/30.);
   FIntPoint Last(-10000,-10000);
   for(int J=0;J<=N;J++){
    const FIntPoint Key=Bin(FMath::Lerp(A,B,double(J)/FMath::Max(1,N)));
    if(Key!=Last){Bins.FindOrAdd(Key).Add(I);Last=Key;}
   }
  }
  // Hardware is driven by the GPX alone. Road classification only affects visuals.
  Way.SetNum(int(Len/2)+1);
  struct FHit {int D;double Gap;int Side;};
  TMap<int,FHit> Hits;
  int Matched=0;
  for(int J=0;J<Way.Num();J++){
   const int D=J*2;
   const FVector2D P=Centre(D),Tangent=(Centre(D+4)-Centre(D-4)).GetSafeNormal();
   if(P.ContainsNaN()||P.GetAbsMax()>300000.)continue;
   const FIntPoint Cell=Bin(P);
   FMeridianRoad& Item=Way[J];
   double Best=300.;
   for(int Y=-1;Y<=1;Y++)for(int X=-1;X<=1;X++){
    const auto* Candidates=Bins.Find(Cell+FIntPoint(X,Y));
    if(!Candidates)continue;
    for(int ID:*Candidates){
     const FWay& Row=Ways[ID];
     const FVector2D A(Row.X,Row.Y);
     if(Row.Type>=10){
      const double Gap=(A-P).SizeSquared();
      const double Radius=Row.Type==13?14.:Row.Type==12?17.:9.;
      if(Gap>Radius*Radius)continue;
      const FHit* Prev=Hits.Find(ID);
      if(!Prev||Gap<Prev->Gap)Hits.Add(ID,FHit{J,Gap,((A-P)|FVector2D(-Tangent.Y,Tangent.X))>0?1:-1});
      continue;
     }
     const FVector2D Edge=FVector2D(Row.ToX,Row.ToY)-A;
     const double Square=Edge.SizeSquared();
     if(Square<.01)continue;
     const double Along=FMath::Abs(Edge|Tangent)/sqrt(Square);
     if(Along<.77)continue;
     const double Gap=(P-A-Edge*FMath::Clamp(((P-A)|Edge)/Square,0.,1.)).SizeSquared();
     const double Score=Gap+100.*(1.-Along)+(Row.Type==6?12.:0.);
     if(Gap>196.||Score>=Best)continue;
     Best=Score;Item.Kind=Row.Type;Item.Lanes=Row.Lanes;Item.Speed=Row.Speed;Item.Flags=Row.Flags;
    }
   }
   if(Item.Kind)Matched++;
  }
  int Cross=0,Signals=0,Stops=0;
  for(const auto& Pair:Hits){
   const FHit& Hit=Pair.Value;FMeridianRoad& Item=Way[Hit.D];
   switch(Ways[Pair.Key].Type){
    case 10:Item.Crossing=true;Cross++;break;
    case 11:Item.Signal=true;Signals++;break;
    case 12:Item.Bus=Hit.Side;Stops++;break;
    case 13:Item.Tree=Hit.Side;break;
    case 14:Item.Lamp=Hit.Side;break;
    case 15:Item.Stop=true;break;
    default:break;
   }
  }
  UE_LOG(LogTemp,Display,TEXT("Meridian ways %d/%d stations; %d nearby crossings, %d signals, %d bus stops; raster %dx%d"),Matched,Way.Num(),Cross,Signals,Stops,W,H);
 }
};
