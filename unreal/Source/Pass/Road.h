#pragma once
#include "CoreMinimal.h"

// Workers consume a value snapshot. Neither mesh generation nor grade sampling touches UObjects.
struct FPassRoad {
 TArray<float> Heights;
 TArray<FVector2D> Path;
 TArray<uint16> Grid;
 int Cols=0,Rows=0;
 float Width=0,Depth=0,Length=1;
 bool Cape=false;
 double Height(double D) const;
 FVector2D Center(double D) const;
 double Ground(FVector2D P,int* Cover=nullptr) const;
 FVector Point(double D,double Y,double Z) const;
};

struct FPassTerrain : FPassRoad {
 explicit FPassTerrain(const FPassRoad& Source):FPassRoad(Source){}
 TArray<FVector> V;
 TArray<int32> T;
 TArray<FColor> C;
 int Start=0, SunMode=0, WeatherMode=0;
 uint32 Version=0;
 void Generate();
};
