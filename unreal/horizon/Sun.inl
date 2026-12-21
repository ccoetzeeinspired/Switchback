void ACoastMode::Illuminate(){
 const float Late=1.f-FMath::Abs(Daylight-1.f),Night=FMath::Max(0.f,Daylight-1.f);
 const float Rainy=FMath::Max(0.f,Clouds-1.f),Foggy=1.f-FMath::Abs(Clouds-1.f);
 const FVector Direction=FVector(-1,.02-.40*Late-.62*Night,.78-.58*Late-.755*Night).GetSafeNormal();
 const FLinearColor Weather(Daylight,Clouds,0,0);
 for(UMaterialInstanceDynamic* Mat:{GroundPaint,SkyPaint}){
  if(!Mat)continue;
  Mat->SetVectorParameterValue(TEXT("Climate"),Weather);
  Mat->SetVectorParameterValue(TEXT("SunVector"),FLinearColor(float(Direction.X),float(Direction.Y),float(Direction.Z),1));
 }
 KeyLight->SetWorldRotation((-Direction).Rotation());
 KeyLight->SetLightColor(FLinearColor(1,.96f-.28f*Late-.53f*Night,.88f-.47f*Late-.56f*Night));
 KeyLight->SetIntensity((5.2f+2.7f*Late-3.8f*Night)*(1.f-.87f*Rainy-.58f*Foggy));
}
