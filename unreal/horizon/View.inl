// Follow the local road tangent. Integrate cadence so RPM changes cannot reset head motion.
const double Moving=Age<.35?Speed:0.;
DisplaySpeed+=(Moving-DisplaySpeed)*(1.-exp(-3.*Dt));
HeadPhase=fmod(HeadPhase+Dt*double(RiderRPM)*.104719755*FMath::Clamp(Moving,0.,1.),2.*PI);
const double Rush=FMath::Clamp((DisplaySpeed-3.)/16.,0.,1.);
const bool OnBike=CameraMode==0;
if(CameraMode<3){
 const FVector Behind=Point(Station-6,0,0),Mid=Point(Station,0,0),Ahead=Point(Station+6,0,0);
 const double Bend=FVector::CrossProduct((Mid-Behind).GetSafeNormal2D(),(Ahead-Mid).GetSafeNormal2D()).Z;
 const double Bank=FMath::Clamp(Bend*DisplaySpeed*DisplaySpeed*.13,-4.,4.);
 Lean+=(Bank-Lean)*(1.-exp(-5.*Dt));
 Aim.Roll-=Lean*(OnBike?1.:CameraMode==1?.45:.15);
 if(OnBike){
  const double Effort=FMath::Clamp(double(RiderRPM)/70.,0.,1.)*FMath::Clamp(DisplaySpeed*.5,0.,1.);
  Eye+=Aim.RotateVector(FVector(0,1.35*sin(HeadPhase),.76*sin(HeadPhase*2.)-.65))*Effort;
  Aim.Roll+=.23*sin(HeadPhase)*Effort;
  Aim.Pitch+=Rush*.94;
 }
}else Lean=0;
Lens+=((CameraMode==3?79.:77.+Rush*9.)-Lens)*(1.-exp(-3.*Dt));
View->GetCameraComponent()->SetFieldOfView(float(Lens));
View->SetActorLocationAndRotation(Eye,Aim);
// Change internal render resolution only after sustained pressure. Stream size is fixed.
if(Adaptive&&Age<.5&&Clock>6.){
 FrameTime+=Dt;FrameCount++;
 if(FrameTime>=3.){
  const double Rate=FrameCount/FrameTime;
  const int NextScale=FMath::Clamp(RenderScale+(Rate<52.?-10:Rate>58.5?5:0),70,100);
  if(NextScale!=RenderScale){
   RenderScale=NextScale;
   IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"))->Set(float(RenderScale),ECVF_SetByCode);
  }
  FrameTime=0;FrameCount=0;
 }
}
