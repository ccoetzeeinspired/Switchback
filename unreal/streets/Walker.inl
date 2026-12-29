// A distance-driven gait. In stance the foot travels backward relative to
// the moving pelvis at ground speed. Solve the knee from two fixed lengths.
void FStreetBatch::Walker(const FStreetVisit& Visit,const SBStreet::Step& Pose,double Time){
 const uint32 K=Visit.Key;
 const bool Running=Visit.Role==EStreetRole::Jog,Short=Running||K%3==0,Bag=!Running&&(K>>8)%3==0;
 const uint32 Skins[]={0xc57e54,0x824932,0xb0744b,0xe6a981,0x70432f,0xa76946,0xf5c497,0x583425};
 const uint32 Tops[]={0xf7f3e8,0x20708a,0x24937f,0xeaa341,0xd0462b,0x222c36,0x92bdd1,0xc96272,
  0xd6dab8,0x076ba2,0x424144,0xefe4ce,0x8d473b,0x375345,0x77b05c,0xe67338};
 const uint32 Skin=Skins[(K>>7)%8],Tee=Tops[(K>>10)%16];
 const uint32 Lower=Running?0x222637:(K>>3)%3==0?0xb79f7e:K%2?0x2d3943:0x435267;
 const uint32 Hair=K%7==2?0x97887a:K%5==3?0x764325:0x281d19;
 const uint32 Shoe=Running?0xecf47b:K%3?0xf9f5e7:0x33292b;
 const double Size=.913+(K%39)*.0043;
 X*=Size;Y*=Size;Z*=Size;
 const double Loop=Running?2.13:1.32,Stance=Running?.365:.561;
 const double T=fmod(Pose.Distance/(Loop*Size)+.001*(K%963),1.);
 const double Phi=T*2.*SBStreet::Pi,Effort=Pose.Speed;
 const double Lift=Effort*(Running?.06:.028)*(.5+.5*cos(2.*Phi+SBStreet::Pi));
 const double Hips=.886+Lift-.015*Effort;
 const double Lean=Running?.124:.025,Side=.026*sin(Phi)*Effort+.009*cos(Time*1.53+K);
 const double Breath=.008*sin(Time*(Running?4.8:2.6)+K);
 const FVector Pelvis=P(0.,Side,Hips),Chest=P(Lean,Side*.4,Hips+.461+Breath);
 const FVector Head=Chest+Z*23.+X*(Running?4.:2.);
 Oval(Pelvis,.136,.157,.119,Lower);
 Tube(Pelvis,Chest,.134,.174,Tee);
 Oval(Chest-Z*3.,.161,.198,.108,Tee);
 Tube(Chest,Head,.071,.072,Skin);
 Oval(Head,.104,.089,.136,Skin);
 Oval(Head-X*1.4+Z*5.9,.111,.098,.094,Hair);
 if(K%6==0)Oval(Head-X*9.-Z*.6,.071,.061,.12,Hair);
 if(Running||K%9==0){
  Oval(Head+Z*9.1,.122,.106,.079,Shoe);
  Oval(Head+Z*8.4+X*11.,.085,.1,.011,Shoe);
 }
 if(Fine){
  Oval(Head+X*9.8-Z*1.5,.022,.017,.021,Skin);
  for(double S:{-1.,1.}){
   Oval(Head+Y*(S*8.69),.022,.018,.038,Skin);
   Oval(Head+X*9.65+Y*(S*3.74)+Z*1.58,Running?.017:.006,Running?.037:.012,Running?.023:.006,0x332a24,Running?48:0);
  }
 }
 if(Bag){
  Oval(Chest-X*19.-Z*15.,.118,.155,.259,0x213b42);
  Oval(Chest-X*26.-Z*18.,.069,.119,.148,0xad6631);
 }
 for(double S:{-1.,1.}){
  const double U=fmod(T+(S<0?.5:0.),1.);
  const double R=SBStreet::Clamp((U-Stance)/(1.-Stance));
  const double Span=Loop*Stance;
  const double Ball=(U<Stance?Span*.5-Loop*U:Span*(SBStreet::Ease(R)-.5));
  const double Swing=sin(SBStreet::Pi*R);
  const double Toe=(Ball-(Running?.128:.065)*Swing)*(Effort)+S*.092*(1.-Effort);
  const double High=.079+Swing*Effort*(Running?.299:.124);
  const FVector Foot=P(Toe,S*.096,High),Hip=Pelvis+Y*(S*8.7);
  const FVector Axis=Foot-Hip;
  const FVector Forward=((Axis.GetSafeNormal()^Y).GetSafeNormal());
  const double Half=.5*Axis.Size();
  const double Bend=sqrt(FMath::Max(0.,FMath::Square(44.2*Size)-Half*Half));
  const FVector Knee=.5*(Foot+Hip)+Forward*Bend;
  const FVector Cuff=FMath::Lerp(Hip,Knee,Running?.49:.78);
  Tube(Hip,Cuff,.096,.083,Lower);
  Tube(Cuff,Knee,.079,.057,Short?Skin:Lower);
  if(Fine)Oval(Knee,.058,.059,.069,Short?Skin:Lower);
  const FVector Calf=FMath::Lerp(Knee,Foot,.34);
  Tube(Knee,Calf,.057,.061,Short?Skin:Lower);
  Tube(Calf,Foot,.061,Short?.037:.053,Short?Skin:Lower);
  Oval(Foot+X*4.3-Z*2.6,.139,.054,.051,Shoe);
  if(Fine)Oval(Foot+X*4.7-Z*5.57,.141,.056,.021,0x383732);
  const double Swivel=-Effort*cos((U-Stance*.5)*2.*SBStreet::Pi);
  const FVector Shoulder=Chest+Y*(S*17.7)+X*(Swivel*3.2);
  const double Angle=Swivel*(Running?.83:.49)-(Running?.39:.109);
  const double ElbowAngle=Angle+(Running?1.37:.348+.19*Swivel);
  const FVector Elbow=Shoulder+X*(29.*sin(Angle))+Y*(S*3.2)-Z*(29.*cos(Angle));
  const FVector Wrist=Elbow+X*(27.*sin(ElbowAngle))-Z*(27.*cos(ElbowAngle))-Y*(S*1.31);
  const FVector Sleeve=FMath::Lerp(Shoulder,Elbow,Running?.22:.56);
  Oval(Shoulder,.079,.074,.082,Tee);
  Tube(Shoulder,Sleeve,.081,.069,Tee);
  Tube(Sleeve,Elbow,.056,.047,Skin);
  Tube(Elbow,Wrist,.048,.03,Skin);
  Oval(Wrist,.045,.038,.068,Skin);
  if(Bag)Tube(Shoulder+Z*5.,Chest-X*16.-Z*19.+Y*(S*11.),.034,.034,0x213b42);
 }
}
