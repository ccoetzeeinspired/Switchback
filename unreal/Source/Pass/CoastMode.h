#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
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
 TArray<float> Heights;
 float Length=1;
 int Chunk=-1;
 uint32 Revision=0;
 double Height(double D) const;
 FVector Point(double D,double Y,double Z) const;
 void Build(int Start);
 class FSocket* Feed = nullptr;
 class ACameraActor* View = nullptr;
 double LastHost=0;
 double Station=0, Speed=0, Sample=0, Age=100;
};
