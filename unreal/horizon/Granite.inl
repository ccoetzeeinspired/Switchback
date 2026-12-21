// Close roadside pass in the GPX road's metre frame. Each pair of metres has
// its own seed so the silhouettes stay fixed through mesh replacement.
if(Close && !Urban){
 FRandomStream Botany(13991+I*97+S*311);
 auto Rand=[&](double Low,double High){return Low+(High-Low)*Botany.FRand();};
 const FVector Inland=From.RightCm*double(S);
 const FVector Roadward=FVector::CrossProduct(From.RightCm,Lift)*.01;
 const bool Upland=!Rail && (Bank>2.4 || (S==1 && Bank>-.7 && Cover!=4));
 const double Power=FMath::Clamp(Bank*.065,.1,1.);
 // Galvanised guard rail lips, recessed black fixings and striped delineators.
 if(Rail){
  Strip(4.24*S,4.194*S,.51,.48,0xc5cdd1);
  Strip(4.194*S,4.24*S,.48,.443,0x69757b);
  Strip(4.24*S,4.194*S,.662,.624,0xd4d9db);
  Strip(4.194*S,4.24*S,.624,.58,0x6e7e85);
  if(I%4==0){
   Front(4.19,.042,.108,.536,.578,0x37454d);
   Panel(-.016,4.22,4.34,.682,.776,0xffad42);
  }
 }else if(I%48==0){
  Panel(.85,4.48,4.61,-.11,1.02,0xd3d8d1);
  Front(4.48,.85,.922,-.11,1.02,0xb3bdb8);
  Panel(.84,4.48,4.61,.61,.94,0x263032);
  Panel(.83,4.5,4.59,.69,.85,S>0?0xffb329:0xf7f9e7);
 }
 SetSurface(2);
 // Continuous tilted beds with a dark recessed joint and a broken projecting
 // lip. Sample the frame at the station itself so adjacent faces share edges.
 if(Upland){
  auto Outcrop=[&](const FPassFrame& Section,double D,double Datum,FVector* Bed){
   const double Cut=Ground(ToGrid(Section.At(26.*S,0)))-Datum;
   const double Fold=.52+.24*sin(D*.062)+.19*cos(D*.173)+.05*sin(D*.59);
   const double Rise=FMath::Clamp(3.5+Cut*.62,2.6,19.)*(.48+Fold);
   const double Setback=6.65+.72*cos(D*.089)+.24*sin(D*.91);
   Bed[0]=Section.At(S*Setback,-1.65);
   for(int Step=0;Step<6;Step++){
    double F=(Step+1)/6.;
    double Depth=Setback+F*(2.8+1.3*Fold)+.41*cos(D*.34+Step*1.32)+.12*sin(D*1.8+Step);
    double Z=F*Rise+.075*sin(D*.48+Step*.45);
    double Lip=.11+.14*F+.05*cos(D*.9-Step*.46);
    Bed[Step*3+1]=Section.At(S*Depth,Z-Lip);
    Bed[Step*3+2]=Section.At(S*(Depth+.36),Z-.045);
    Bed[Step*3+3]=Section.At(S*(Depth+.25),Z);
   }
   Bed[19]=Section.At(S*13.8,Rise*.85);
   Bed[20]=Section.At(S*18.,-3.);
  };
  FVector RockA[21],RockB[21];
  Outcrop(From,I,GroundHere,RockA);
  Outcrop(To,I+2.,GroundNext,RockB);
  constexpr uint32 Bands[]={0x88766b,0xab9079,0xc4ac91,0x998478,0xb09a84,0xcab69f};
  for(int L=0;L<20;L++){
   const int Seam=L%3;
   const uint32 Face=L>=18?0x80814e:Seam==2?0x635246:Bands[L/3];
   const double Value=(Seam==0?.91:Seam==1?1.07:.78)+.04*cos(I*.71+L);
   if(S>0)Quad(RockA[L],RockB[L],RockB[L+1],RockA[L+1],Face,Value,1.04);
   else Quad(RockB[L],RockA[L],RockA[L+1],RockB[L+1],Face,Value,1.04);
  }
 }
 // Clipped rings form asymmetric granite blocks and flattened tree crowns.
 // Keeping both horizontal radii independent avoids repeating regular spheres.
 auto Lump=[&](FVector Foot,double Wide,double Deep,double Tall,uint32 Pigment,int Stride){
  const double Bias=Rand(-.22,.22)*Wide;
  FVector Lower[9],Upper[9];
  for(int N=0;N<8;N+=Stride){
   const double Span=Rand(.80,1.13);
   const FVector Ray=Roadward*(Circle[N].X*Wide*Span)+Inland*(Circle[N].Y*Deep*Span);
   Lower[N]=Foot+Ray+Lift*(Tall*Rand(-.22,.14));
   Upper[N]=Foot+Ray*Rand(.51,.93)+Lift*(Tall*Rand(.58,.92))+Roadward*Bias;
  }
  Lower[8]=Lower[0];Upper[8]=Upper[0];
  const FVector CrownPoint=Foot+Lift*Tall+Roadward*Bias;
  for(int N=0;N<8;N+=Stride){
   const int A0=S>0?N:N+Stride,A1=S>0?N+Stride:N;
   Quad(Lower[A0],Lower[A1],Upper[A1],Upper[A0],Pigment,.73,1.27);
   Quad(Upper[A0],Upper[A1],CrownPoint,CrownPoint,Pigment,.96,1.1);
   Quad(Lower[A1],Lower[A0],Foot-Lift*(Tall*.4),Foot-Lift*(Tall*.4),Pigment,.63);
  }
 };
 if(Upland||Botany.FRand()<.22f){
  const double Scale=Upland?Rand(.53,1.32):Rand(.25,.49);
  Lump(Local(Rand(.2,1.72),5.67,-.18),Scale,.52*Scale,Scale*(1.+.39*Power),0xb09b83,2);
  if(Botany.FRand()<.38f)Lump(Local(1.64,5.2,-.1),.47,.29,.39,0xa89883,2);
 }
 SetSurface(3);
 auto BendTips=[&](double LowFlex,double HighFlex){
  const int Last=UV.Num()-4;
  UV[Last].Y=UV[Last+1].Y=LowFlex;
  UV[Last+2].Y=UV[Last+3].Y=HighFlex;
 };
 // Wind-bent restios and fynbos. Every blade has a broad curved joint and
 // tapering tip. Roots follow the shoulder; isolated flowers catch the light.
 const double Canopy=.54+.24*sin(I*.18+S)+.22*cos(I*.67);
 const int Tufts=Canopy>.73?3:Canopy<.31?1:2;
 for(int J=0;J<Tufts;J++){
  const double Offset=(J+Rand(.18,.79))*2/Tufts;
  const double Shoulder=Rand(4.72,5.03);
  const FVector Root=Local(Offset,Shoulder,-.14);
  const double Size=Rand(.25,.55)+Canopy*.56;
  const uint32 StemTone=J==0?0x8d954d:J==1?0x647338:0xac954f;
  const uint32 Accent=Botany.FRand()<.55f?0xf9993e:0xe85642;
  for(int N=0;N<9;N++){
   double Theta=2.4*N+Offset;
   const FVector Lean=Roadward*(cos(Theta)*Size*.54)+Inland*(sin(Theta)*.31);
   const FVector Span=(Roadward*(-sin(Theta))+Inland*cos(Theta))*Rand(.014,.047);
   const FVector Bulb=Root+Lean*.23;
   const double Reach=Size*Rand(.45,1.);
   const FVector Joint=Bulb+Lean*.32+Lift*(Reach*.68);
   const FVector Tip=Root+Lean+Lift*Reach+Roadward*.14;
   Quad(Bulb-Span*.45,Bulb+Span*.45,Joint+Span,Joint-Span,StemTone,.53,1.71);
   BendTips(0,.33);
   Quad(Joint-Span,Joint+Span,Tip+Span*.035,Tip-Span*.035,StemTone,.91,1.26);
   BendTips(.33,1.);
   if(N<3&&J==0&&Canopy>.62){
    const FVector Petal=Tip+Lift*.13;
    Quad(Tip-Roadward*.023,Tip+Roadward*.023,Petal+Roadward*.052,Petal-Roadward*.052,Accent,.86,1.26);
    BendTips(1.,1.12);
    Quad(Tip-Inland*.023,Tip+Inland*.023,Petal+Inland*.052,Petal-Inland*.052,Accent,.86,1.26);
    BendTips(1.,1.12);
   }
  }
 }
 // Low spreading shrubs break up the grasses. Leaf fans grow at staggered
 // heights, with silver tips over a darker central mass.
 if(Canopy>.58&&I%4==0){
  const FVector FootShrub=Local(.56,4.97,-.12);
  const double Size=Rand(.46,.9);
  Lump(FootShrub+Lift*(Size*.26),Size*.71,Size*.51,Size*.59,0x465432,2);
  for(int N=0;N<14;N++){
   const double Theta=2.4*N+I;
   const FVector Out=(Roadward*cos(Theta)+Inland*sin(Theta))*(Size*Rand(.35,.78));
   const FVector Fan=(Roadward*(-sin(Theta))+Inland*cos(Theta))*(Size*.155);
   const FVector Bud=FootShrub+Out+Lift*(Size*Rand(.42,1.));
   const FVector Fork=FootShrub+Out*.39+Lift*(Size*.31);
   Quad(Fork-Fan*.48,Fork+Fan*.48,Bud+Fan,Bud-Fan,N%3?0x76834c:0x919958,.54,1.85);
   BendTips(.04,.52);
   Quad(Bud-Fan,Bud+Fan,Bud+Lift*.14+Out*.15,Bud+Lift*.14+Out*.15,0x98a468,.91,1.16);
   BendTips(.52,.71);
  }
 }
 // Leaning pines in pockets of woodland. Keep the coastal sightline open.
 if(!Rail&&Cover!=4&&I%8==0&&Botany.FRand()<(Cover==1?.76f:.21f)){
  const double TreeHeight=Rand(3.5,6.4);
  const FVector BasePine=Local(.84,6.08,-.85);
  const FVector JointPine=BasePine+Lift*(TreeHeight*.65)+Roadward*.32;
  const FVector ApexPine=BasePine+Lift*TreeHeight+Roadward*.83;
  auto Limb=[&](FVector Bottom,FVector End,double WidthM){
   const FVector Shaft=(End-Bottom).GetSafeNormal();
   const FVector Tangent=FVector::CrossProduct(Shaft,Inland).GetSafeNormal();
   const FVector AcrossPine=FVector::CrossProduct(Shaft,Tangent);
   FVector Ring[5];
   for(int M=0;M<4;M++)Ring[M]=(Tangent*Circle[M*2].X+AcrossPine*Circle[M*2].Y)*(100.*WidthM);
   Ring[4]=Ring[0];
   for(int M=0;M<4;M++)
    Quad(Bottom+Ring[M],Bottom+Ring[M+1],End+Ring[M+1]*.57,End+Ring[M]*.57,0x6d4b38,.77,1.24);
  };
  SetSurface(0);
  Limb(BasePine,JointPine,.19);
  Limb(JointPine,ApexPine,.11);
  for(int N=0;N<9;N++){
   const double Angle=N*2.4+I;
   const double Radius=N<6?Rand(1.13,2.16):Rand(.24,.89);
   const FVector BranchEnd=ApexPine+Roadward*(cos(Angle)*Radius)+Inland*(sin(Angle)*Radius*.74)-Lift*(Radius*.61+Rand(-.39,.35));
   SetSurface(0);
   Limb(JointPine,BranchEnd,.069);
   SetSurface(3);
   const uint32 Leaf=N%3==0?0x59733e:N%3==1?0x385e46:0x486236;
   Lump(BranchEnd,Rand(.65,1.1),.78,Rand(.43,.84),Leaf,1);
   for(int K=0;K<10;K++){
    const double Az=K*2.4+Angle;
    const FVector Ray=(Roadward*cos(Az)+Inland*sin(Az))*Rand(.65,1.25);
    const FVector Fan=(Roadward*(-sin(Az))+Inland*cos(Az))*Rand(.12,.33);
    const FVector Sprig=BranchEnd+Ray+Lift*Rand(-.33,.58);
    const FVector Stem=BranchEnd+Ray*.31+Lift*.28;
    Quad(Stem-Fan*.61,Stem+Fan*.61,Sprig+Fan,Sprig-Fan,Leaf,.57,1.57);
    BendTips(0,.72);
    Quad(Sprig-Fan,Sprig+Fan,Sprig+Ray*.19+Lift*.19,Sprig+Ray*.19+Lift*.19,Leaf,.89,1.24);
    BendTips(.72,1.);
   }
  }
  Lump(ApexPine,1.18,.85,.75,0x698448,1);
 }
 SetSurface(0);
}
