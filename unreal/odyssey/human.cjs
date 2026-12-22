// Apply to the 6.2 mesh after the existing pose and broadcast hooks.
module.exports=({overlay})=>{
 const rider=(a,b)=>overlay('Source/Pass/Riders.inl',a,b);
 overlay('Source/Pass/CoastMode.h','TArray<FVector> RiderTracks,Field;',`TArray<FVector> RiderTracks,Field;
 TArray<FVector> RiderCornering;`);
 rider('RiderTracks.SetNum(Slots*3);','RiderTracks.SetNum(Slots*3); RiderCornering.SetNum(Slots);');
 rider('Stage=State=Desired;','Stage=State=Desired; RiderCornering[Id]=FVector::ZeroVector;');
 rider('double Travel=0.,RoadLean=0.;','double Travel=0.,RoadLean=0.,TrailYaw=0.,SteerAngle=0.;');
 rider('const double RiderLean=FMath::Clamp(atan(BendRate*Speed*Speed/9.81),-.39,.39);',`
  // Filter the bank, gaze and steering independently of packet cadence.
  // Aim at the road ahead instead of only reacting after reaching a bend.
  const double HorizonM=FMath::Clamp(double(Speed)*1.45,6.,26.);
  const FVector SightLine=(Point(D+HorizonM,State.Y,0)-Mesh.Base).GetSafeNormal();
  const double CornerAim=FMath::Clamp(FVector::DotProduct(SightLine,Mesh.Right)*1.16,-.54,.54);
  const double FrontAngle=FMath::Clamp(atan(1.03*BendRate),-.115,.115);
  const double GravityBank=FMath::Clamp(atan(BendRate*Speed*Speed/9.81),-.39,.39);
  FVector& Turning=RiderCornering[Id];
  Turning=FMath::Lerp(Turning,FVector(GravityBank,CornerAim,FrontAngle),1.-exp(-9.*Dt));
  const double RiderLean=Turning.X;
  Mesh.TrailYaw=Turning.Y;
  Mesh.SteerAngle=Turning.Z;`);
 rider('Mesh.Up=Upright*cos(RiderLean)+Mesh.Right*sin(RiderLean);',`
  // Rotate around the road contact line in opposition to the pelvis.
  // Cranks, ankles and hands remain in the same bicycle coordinates.
  const double StrokeBank=-(.004+.044*Blend.X)*sin(CrankPhases[Id])*Blend.Z;
  const double FrameBank=FMath::Clamp(RiderLean+StrokeBank,-.39,.39);
  Mesh.Up=Upright*cos(FrameBank)+Mesh.Right*sin(FrameBank);`);
 rider('Mesh.Right*cos(RiderLean)-Upright*sin(RiderLean)','Mesh.Right*cos(FrameBank)-Upright*sin(FrameBank)');
 rider('const double Glance=RoadLean*.48+',`const double Glance=TrailYaw+RoadLean*.16+`);
 rider('FMath::Abs(RoadLean)*4.','FMath::Abs(RoadLean)*4.+FMath::Abs(TrailYaw)*5.');
 rider('const double Look=-.055-', 'const double Look=-.055-.025*Standing*Pedalling*sin(2.*Phase-.64)-');
 // Turn the steering assembly about the front hub. Rigidly transform
 // the drops before solving the elbows so the gloves stay on the bars.
 rider('Wheel(Back,Roll);Wheel(Front,Roll);',`
   Wheel(Back,Roll);
   GazePivot=Front;Si=sin(SteerAngle);Co=cos(SteerAngle);
   Wheel(Front,Roll);
   const double BarSin=Si,BarCos=Co;
   Si=0.;Co=1.;
   auto SteerPoint=[&](V3 P){
    const V3 Relative=P-Front;
    return Front+V3(BarCos*Relative.X-BarSin*Relative.Y,BarSin*Relative.X+BarCos*Relative.Y,Relative.Z);
   };`);
 rider('ForkTip=Front+V3(0,.052*Side,0)','ForkTip=SteerPoint(Front+V3(0,.052*Side,0))');
 rider('Rod(V3(.55,-.206,.859),V3(.55,.206,.859),.014,.014,Carbon);',`Rod(SteerPoint(V3(.55,-.206,.859)),SteerPoint(V3(.55,.206,.859)),.014,.014,Carbon);
   if(Close){
    // Out-front computer, clamp, screen and route cue.
    Si=BarSin;Co=BarCos;
    Rod(V3(.55,.044,.859),V3(.55,.057,.859),.018,.018,0x465062);
    Rod(V3(.55,.05,.857),V3(.635,.0,.855),.008,.008,Carbon);
    Oval(V3(.635,0,.865),V3(.059,.037,.014),Carbon,.13);
    Oval(V3(.635,0,.871),V3(.053,.032,.010),0x94d2de,.13);
    Rod(V3(.616,0,.88),V3(.637,0,.881),.002,.002,0x0a4d66);
    Rod(V3(.637,0,.881),V3(.649,.012,.882),.002,.002,0x0a4d66);
    Si=0.;Co=1.;
   }`);
 rider('const V3 Hood(.558,Sign*.204,.874),Hook(.605,Sign*.206,.791);',
       'const V3 Hood=SteerPoint(V3(.558,Sign*.204,.874)),Hook=SteerPoint(V3(.605,Sign*.206,.791));');
 rider('const V3 Bend(.563,Sign*.206,.741);','const V3 Bend=SteerPoint(V3(.563,Sign*.206,.741));');
 for(const point of ['.48,Sign*.206,.738','.623,Sign*.206,.828','.61,Sign*.206,.767']){
  const key='V3('+point+')';
  rider(','+key,',SteerPoint('+key+')');
 }
 rider('Rod(V3(.623,Sign*.206,.828),','Rod(SteerPoint(V3(.623,Sign*.206,.828)),');
 rider('const V3 Hand=Hood+(Hook-Hood)*Tuck+',`const double DropBlend=Tuck+Sign*.44*Tuck*(1.-Tuck);
    const V3 Hand=Hood+(Hook-Hood)*DropBlend+`);
};
