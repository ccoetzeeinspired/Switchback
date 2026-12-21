// Terrain pass. Work in projected metres and convert to centimetres at the mesh boundary.
const FVector2D Base(Origin.X/100,Origin.Y/100);
auto Position=[](FVector2D P,double Z){return FVector(P.X,P.Y,Z)*100;};
auto Sky=[&](double Angle,double Z){return Origin+FVector(cos(Angle),sin(Angle),Z)*1700000;};
for(int I=0;I<72;I++){
 double A=I*PI/36,B=(I+1)*PI/36;
 Quad(Sky(A,-1),Sky(B,-1),Sky(B,.014),Sky(A,.014),0xffedcb);
 Quad(Sky(A,.014),Sky(B,.014),Sky(B,.51),Sky(A,.51),0xffedd2);
 Quad(Sky(A,.51),Sky(B,.51),Sky(B,3),Sky(A,3),0x49a5df);
}
auto SeaPoint=[&](double X,double Y){return Position(Base+FVector2D(X,Y),-.55);};
Quad(SeaPoint(-18000,-18000),SeaPoint(-18000,18000),SeaPoint(18000,18000),SeaPoint(18000,-18000),0x137e99,1,1.24);
FRandomStream Swell(742);
for(int J=0;J<2200;J++){
 double X=Swell.FRandRange(-2200,2200),Y=Swell.FRandRange(-2200,2200),W=Swell.FRandRange(5,40);
 FVector P=Position(FVector2D(FMath::GridSnap(Base.X,1000.)+X,FMath::GridSnap(Base.Y,1000.)+Y),.14);
 FVector Across(W*100,W*13,0),Along(0,130,0);
 Quad(P,P+Across,P+Across+Along,P+Along,0xa1e5e4,Swell.FRandRange(.53f,.93f));
}
// Dense near the road, coarse towards the horizon. Identical edge vertices avoid cracks.
TArray<double> Axis;
for(int J=-124;J<=124;J++){
 double K=FMath::Abs(J);
 double Offset=K<=56?K*6:K<=88?336+(K-56)*42:1680+(K-88)*260;
 Axis.Add(J<0?-Offset:Offset);
}
const int Side=Axis.Num();
TArray<FVector> Mesh;
TArray<int> Classes;
Mesh.Reserve(Side*Side);Classes.Reserve(Side*Side);
for(double Y:Axis)for(double X:Axis){
 FVector2D XY=Base+FVector2D(X,Y);
 int Cover;
 double Z=Ground(XY,&Cover);
 if(Z<.25)Z=-2;
 Mesh.Add(Position(XY,Z));Classes.Add(Cover);
}
// Carve the central terrain grid below the road, keeping GPX heights authoritative.
for(int J=Start-540;J<=Start+810;J+=5){
 auto P=Center(J)-Base;
 const double RoadZ=Height(J);
 int X=124+FMath::RoundToInt(P.X/6),Y=124+FMath::RoundToInt(P.Y/6);
 for(int B=FMath::Max(68,Y-23);B<=FMath::Min(180,Y+23);B++)
 for(int A=FMath::Max(68,X-23);A<=FMath::Min(180,X+23);A++){
  double D=FVector2D::Distance(P,FVector2D(Axis[A],Axis[B]));
  if(D>138)continue;
  double& Z=Mesh[B*Side+A].Z;
  const double U=FMath::Clamp((D-14)/124.,0.,1.);
  const double Limit=RoadZ-1.5+FMath::Max(0.,D-11)*.63+190*U*U;
  Z=FMath::Min(Z,100*Limit);
 }
}
const uint32 Colors[]={0x9a9858,0x417850,0xc7b397,0xaf9073,0x6bb2ac,0x97a658,0xe6e4d9,0x69947e};
for(int J=0;J<Side-1;J++)for(int I=0;I<Side-1;I++){
 int K=J*Side+I;
 FVector A=Mesh[K],B=Mesh[K+1],D=Mesh[K+Side+1],E=Mesh[K+Side];
 if(FMath::Max(FMath::Max(A.Z,B.Z),FMath::Max(D.Z,E.Z))<0)continue;
 FVector Normal=FVector::CrossProduct(B-A,E-A).GetSafeNormal();
 double Light=FMath::Clamp(.86+.34*Normal.X-.19*Normal.Y+.14*Normal.Z,.45,1.19);
 uint32 Hex=Normal.Z<.82?0xb6977b:Colors[Classes[K]];
 double Distance=FMath::Max(FMath::Abs(Axis[I]),FMath::Abs(Axis[J]));
 if(Distance>1600){Hex=Distance>5000?0x98adbb:0x718e94;Light=.55+.5*Light;}
 Quad(A,B,D,E,Hex,Light);
}
// Road furniture and buildings are illustrative, selected by local land cover.
for(int I=Start-250;I<Start+1350;I+=2){
 auto Strip=[&](double A,double B,double Z,double W,uint32 Color,double L=2.,double F=1.){
  Quad(Point(I,A,Z),Point(I+L,A,Z),Point(I+L,B,W),Point(I,B,W),Color,F);
 };
 FRandomStream R(I+8431);
 Strip(-5.1,5.1,-.045,-.045,0xc0ae89);
 Strip(-3.85,3.85,0,0,0x535e6a,2,R.FRandRange(.98f,1.02f));
 Strip(-3.65,-3.53,.016,.016,0xffc15b);
 Strip(3.53,3.65,.016,.016,0xffc15b);
 for(double X:{-2.55,-1.03,1.03,2.55})Strip(X,X+.24,.009,.009,0x525c68);
 if(I%6==0)Strip(-.07,.07,.02,.02,0xfaf6e1);
 for(int S:{-1,1}){
  auto At=[&](double X,double Y){auto P=Point(X,Y*S,0);return FVector2D(P.X/100,P.Y/100);};
  int Cover;
  const double Bank=Ground(At(I,26),&Cover)-Ground(At(I,0));
  auto Rim=[&](double X,int L){
   const auto XY=At(X,5+L*4);
   const double Edge=Ground(XY),BaseZ=Height(X);
   const double Relative=Edge-Ground(At(X,0));
   double Z=BaseZ+FMath::Clamp(Relative,-8.*L,3.*L);
   if(L==4)Z=FMath::Min(Edge,BaseZ+6.)-.35;
   if(L==0)Z=BaseZ-.06;
   if(L>0&&L<4)Z+=.55*sin(X*.32+L*2)+.18*cos(X*2);
   return Position(XY,Z);
  };
  for(int Layer=0;Layer<4;Layer++){
   Quad(Rim(I,Layer),Rim(I+2,Layer),Rim(I+2,Layer+1),Rim(I,Layer+1),
     Bank>4?(Layer%2?0x96735a:0xaa896d):0x979957,.93+.1*sin(I*.29+Layer),1.05);
  }
  Strip(4.9*S,4.9*S,-.05,-65,0x977862);
  if(Bank< -3||Cover==4){
   Strip(4.24*S,4.24*S,.44,.69,0x8f9ca4);
   Strip(4.24*S,4.4*S,.69,.69,0xe7e4d6);
   if(I%4==0){
    Strip(4.29*S,4.29*S,-.05,.78,0x535a5d,.14);
    Quad(Point(I,4.15*S,.65),Point(I,4.35*S,.65),Point(I,4.35*S,.8),Point(I,4.15*S,.8),0xff812c);
   }
  }
  if(Cover==2&&I%20==0&&FMath::Abs(Bank)<6){
   double Top=R.FRandRange(4,15);
   uint32 Wall=I%40==0?0xe1d3b8:0xc88468;
   Strip(S*10,S*10,-4,Top,Wall,14);
   Quad(Point(I,10*S,-4),Point(I,22*S,-4),Point(I,22*S,Top),Point(I,10*S,Top),Wall,.74);
   Quad(Point(I+14,10*S,-4),Point(I+14,22*S,-4),Point(I+14,22*S,Top),Point(I+14,10*S,Top),Wall,.74);
   Strip(S*10,S*22,Top,Top,0x75808a,14);
   for(double Level=1;Level<Top-1.5;Level+=3){
    for(int J=1;J<=11;J+=3){
     auto W=[&](double X,double Z){return Point(I+X,S*9.9,Z);};
     Quad(W(J,Level),W(J+1.7,Level),W(J+1.7,Level+1.45),W(J,Level+1.45),0x345367);
    }
   }
  }
  if(Cover!=4&&R.FRand()<.49){
   double Ht=Cover==1?R.FRandRange(2,6):R.FRandRange(.22f,1.1f);
   for(int J=0;J<5;J++){
    auto Leaf=[&](int K){return Point(I+cos(K*1.257)*Ht*.3,S*(6.3+sin(K*1.257)*Ht*.3),-.3);};
    FVector Peak=Point(I,6.3*S,Ht);
    Quad(Leaf(J),Leaf(J+1),Peak,Peak,Cover==1?0x315e45:0x829446,.65+.11*J,1.32);
   }
  }
 }
}
