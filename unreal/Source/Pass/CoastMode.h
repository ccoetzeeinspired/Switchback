#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Road.h"
#include "Async/Future.h"
#include "CoastMode.generated.h"

UCLASS()
class ACoastMode : public AGameModeBase {
 GENERATED_BODY()
public:
 ACoastMode();
 virtual void BeginPlay() override;
 virtual void Tick(float Seconds) override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
 class UProceduralMeshComponent* Land=nullptr;
 UProceduralMeshComponent* Riders=nullptr;
 UProceduralMeshComponent* Atmosphere=nullptr;
 UProceduralMeshComponent* Rain=nullptr;
 TArray<double> CrankPhases;
 TArray<FVector> RiderTracks,Field;
 uint32 Kit=0,RiderRevision=0,Revision=0;
 int32 RiderTopology=-1;
 float RiderRPM=0, Radius=500, Orbit=0;
 int CameraMode=0,SunMode=0,WeatherMode=0,Chunk=-1;
 double Clock=0;
 FString DataRoot;
 FPassRoad Course;
 TFuture<TSharedPtr<FPassTerrain>> Next;
 FVector Point(double D,double Y,double Z) const {return Course.Point(D,Y,Z);}
 void StreamLand();
 void MakeSky();
 void Precipitation(FVector Eye,FRotator Aim);
 class FSocket* Feed = nullptr;
 class ACameraActor* View = nullptr;
 double LastHost=0;
 double Station=0, Speed=0, Sample=0, Age=100;
};
