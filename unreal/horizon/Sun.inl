void ACoastMode::Illuminate(){
 const bool Rainy=WeatherMode==2,Foggy=WeatherMode==1;
 const bool Late=SunMode==1,Night=SunMode==2;
 const FVector Direction=FVector(-1,Late?-.38:Night?-.6:.02,Night?.08:Late?.20:.78).GetSafeNormal();
 const FLinearColor Weather(SunMode,WeatherMode,0,0);
 for(UMaterialInstanceDynamic* Mat:{GroundPaint,SkyPaint}){
  if(!Mat)continue;
  Mat->SetVectorParameterValue(TEXT("Climate"),Weather);
  Mat->SetVectorParameterValue(TEXT("SunVector"),FLinearColor(float(Direction.X),float(Direction.Y),float(Direction.Z),1));
 }
 KeyLight->SetWorldRotation((-Direction).Rotation());
 KeyLight->SetLightColor(Night?FLinearColor(1,.43f,.32f):Late?FLinearColor(1,.68f,.41f):FLinearColor(1,.96f,.88f));
 KeyLight->SetIntensity((Night?1.8f:Late?7.9f:5.2f)*(Rainy?.13f:Foggy?.42f:1.f));
}
