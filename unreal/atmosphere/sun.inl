// The ride client supplies continuous 0..2 day and weather controls.
// Match the compass bearing of the disc, direct light and cloud projections.
void ACoastMode::Illuminate(){
 const float Late=1.f-FMath::Abs(Daylight-1.f),Night=FMath::Max(0.f,Daylight-1.f);
 const float Rainy=FMath::Max(0.f,Clouds-1.f),Foggy=1.f-FMath::Abs(Clouds-1.f);
 const FVector Direction=FVector(-1,.02-.40*Late-.62*Night,.78-.65*Late-.755*Night).GetSafeNormal();
 const FLinearColor Weather(Daylight,Clouds,EconomySky?1.f:0.f,0);
 for(UMaterialInstanceDynamic* Mat:{GroundPaint,SkyPaint}){
  if(!Mat)continue;
  Mat->SetVectorParameterValue(TEXT("Climate"),Weather);
  Mat->SetVectorParameterValue(TEXT("SunVector"),FLinearColor(float(Direction.X),float(Direction.Y),float(Direction.Z),1));
 }
 KeyLight->SetWorldRotation((-Direction).Rotation());
 const float Dim=FMath::Clamp(.85f*Rainy+.68f*Foggy,0.f,1.f);
 const FLinearColor Beam(1.f,.96f-.265f*Late-.39f*Night,.895f-.48f*Late-.55f*Night);
 KeyLight->SetLightColor(Beam*(1.f-Dim)+FLinearColor(.84f,.91f,1.f)*Dim);
 KeyLight->SetLightSourceAngle(.76f+2.7f*Dim+.42f*Late);
 KeyLight->SetIntensity((5.55f+1.07f*Late-4.4f*Night)*(1.f-Dim));
}
