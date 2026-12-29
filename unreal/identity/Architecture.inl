// Build roofs in the coordinate frame of each real footprint. Only convincing
// quadrilaterals get a two-sided ridge. Keep concave ridgelines conservative.
const int Corners=B.Line.Num();
if(Corners<3)continue;
double Winding=0,Longest=0;
int AxisEdge=0;
bool Rect=Corners==4,Convex=true;
for(int J=0;J<Corners;++J){
 const auto P=B.Line[J],Q=B.Line[(J+1)%Corners],R=B.Line[(J+2)%Corners];
 Winding+=P.X*Q.Y-P.Y*Q.X;
 const auto E=Q-P,F=R-Q;
 if(E.SizeSquared()>Longest){Longest=E.SizeSquared();AxisEdge=J;}
 Rect&=E.SizeSquared()>4.&&FMath::Abs(E|F)<.20*E.Size()*F.Size();
}
if(FMath::Abs(Winding)<.4||Longest<1.)continue;
for(int J=0;J<Corners;++J){
 const auto P=B.Line[J],Q=B.Line[(J+1)%Corners],R=B.Line[(J+2)%Corners];
 if(((Q-P)^(R-Q))*Winding<-.01){Convex=false;break;}
}
const double Sqm=FMath::Abs(Winding)*.5;
const double GeoX=Cape?18.25+.385*B.Centre.X/Width:0.;
const double GeoY=Cape?-33.83-.56*B.Centre.Y/Depth:0.;
const auto District=FLocalStyle::Locate(Cape,GeoX,GeoY,Level);
const auto Style=FLocalStyle::Choose(District,FLocalStyle::Key(B.Centre.X,B.Centre.Y),Sqm,B.Size,
 Sqm/sqrt(Longest),B.UseType,B.RoofType,B.RoofCover,B.WallType);
const bool Ridge=Rect&&Convex&&(Style.Form==2||Style.Form==3);
const bool Slope=Rect&&Convex&&Style.Form==4;
const double Rise=Ridge||Slope?Style.Rise:Convex?Style.Rise*.65:0.;
const double Top=Level+B.Size;
const int LsStyle=Style.Glazing;
const bool NearDetail=Gap<39.99 && (Base-B.Centre).SizeSquared()<245.*245.;
const bool Cottage=Style.Home&&B.Size<=9.;
if(Cottage)++Houses;
if(Rise>.05)++PitchedRoofs;
auto Corner=[&](int K){return B.Line[(AxisEdge+K)%Corners];};
auto RoofPoint=[&](int K){
 return Position(Corner(K),Top+(Slope&&(K%4==2||K%4==3)?Rise:0.));
};
const auto PointA=RoofPoint(0),PointB=RoofPoint(1),PointC=RoofPoint(2),PointD=RoofPoint(3);
const double Hip=Style.Form==3?FMath::Min(.42,.40*Sqm/Longest):0.;
const FVector RidgeA=FMath::Lerp((PointA+PointD)*.5,(PointB+PointC)*.5,Hip)+FVector(0,0,Rise*100.);
const FVector RidgeB=FMath::Lerp((PointB+PointC)*.5,(PointA+PointD)*.5,Hip)+FVector(0,0,Rise*100.);
const int Roofing=Rise>.05?51+Style.Cover:0;
if(Ridge){
 SetSurface(Roofing);
 Quad(PointA,PointB,RidgeB,RidgeA,Style.Roof);
 Quad(PointC,PointD,RidgeA,RidgeB,Style.Roof);
 if(NearDetail){
  SetSurface(0);
  const auto Lip=(PointD-PointA).GetSafeNormal()*7.;
  for(double Sign:{-1.,1.}){
   const auto Flange=Sign*Lip-FVector(0.,0.,3.);
   Quad(RidgeA+Flange,RidgeB+Flange,RidgeB+FVector(0,0,6),RidgeA+FVector(0,0,6),Style.Roof,1.14);
  }
 }
}else if(Slope){
 SetSurface(Roofing);Quad(PointA,PointB,PointC,PointD,Style.Roof);
}
bool Planted=false;
for(int J=0;J<Corners;++J){
 const auto P=Corner(J),Q=Corner(J+1);
 const auto A=Position(P,Top),D=Position(Q,Top);
 const double LenM=(Q-P).Size();
 if(LenM<.02)continue;
 const double LsBays=FMath::Clamp(FMath::RoundToInt(LenM/(Cottage?2.72:3.35)),1,64);
 SetSurface(Style.Workshop?56:38+LsStyle);
 Quad(Position(P,Level-10),Position(Q,Level-10),D,A,Style.Wall);
 UV[UV.Num()-3].X+=LsBays/160.;UV[UV.Num()-2].X+=LsBays/160.;
 UV[UV.Num()-4].Y=UV[UV.Num()-3].Y=-10.;
 // No cropped half-window directly underneath the eaves.
 const double FacadeM=Cottage?3.1*FMath::Max(1,FMath::RoundToInt(B.Size/3.1)):B.Size;
 UV[UV.Num()-2].Y=UV[UV.Num()-1].Y=FacadeM;
 SetSurface(0);
 if(Ridge&&(J%2)){
  const bool Gable=Style.Form==2;
  SetSurface(Gable?0:Roofing);
  const auto Apex=J==1?RidgeB:RidgeA;
  Quad(A,D,Apex,Apex,Gable?Style.Wall:Style.Roof);
  if(Gable&&NearDetail){
   SetSurface(0);
   const FVector Board(0.,0.,14.);
   const auto Off=(A-D).GetSafeNormal()^FVector(0.,0.,Winding>0?-4.:4.);
   for(const auto& End:{A,D})Quad(End+Off-Board,Apex+Off-Board,Apex+Off,End+Off,0xfff7e4);
  }
 }else if(Slope&&J!=0){
  Quad(A,D,RoofPoint(J+1),RoofPoint(J),Style.Wall);
 }else if(!Ridge&&!Slope){
  SetSurface(Roofing);
  const auto Peak=Position(B.Centre,Top+Rise);
  Quad(A,D,Peak,Peak,Style.Roof);
 }
 SetSurface(0);
 if(Style.Shop){
  #include "TownBalconies.inl"
 }
 if(!NearDetail||LenM<2.1)continue;
 const auto Dir=(Q-P)/LenM;
 const auto Ext=FVector2D(Dir.Y,-Dir.X)*(Winding>0?1.:-1.);
 auto LocalPt=[&](double X,double Y,double Z){return Position(P+Dir*X+Ext*Y,Level+Z);};
 auto StripAt=[&](double X0,double X1,double Y,double Z0,double Z1,uint32 Tone){
  Quad(LocalPt(X0,Y,Z0),LocalPt(X1,Y,Z0),LocalPt(X1,Y,Z1),LocalPt(X0,Y,Z1),Tone);
 };
 auto Plank=[&](double X0,double X1,double Y,double Z,double Fall,uint32 Tone){
  Quad(LocalPt(X0,0,Z),LocalPt(X1,0,Z),LocalPt(X1,Y,Z-Fall),LocalPt(X0,Y,Z-Fall),Tone);
 };
 if(!Style.Shop){
  const double Eave=Cottage?.38:.21;
  Plank(0,LenM,Eave,B.Size,Cottage?.082:0.,Style.Roof);
  StripAt(0,LenM,Eave,B.Size-.21,B.Size-(Cottage?.082:0.),0xe9e5da);
  StripAt(0,LenM,.035,-2.,.40,Style.Trim);
 }
 if(!Cottage){
  if(!Style.Shop&&B.Size>5.){
   for(double Floor=3.1;Floor<B.Size-.94&&Floor<45.;Floor+=3.1){
    const double Deck=J%2?.23:.97;
    Plank(.08,LenM-.08,Deck,Floor,0.,0xbdbaba);
    StripAt(.08,LenM-.08,Deck,Floor-.21,Floor,0xebe7de);
    if(Deck>.75){
     StripAt(.11,LenM-.11,Deck-.04,Floor,Floor+.88,0x63838a);
     StripAt(.08,LenM-.08,Deck,Floor+.88,Floor+.95,0xe7ece7);
     for(double K=.19;K<LenM;K+=1.95)StripAt(K-.04,K+.04,Deck,Floor,Floor+.92,0x39484d);
    }
   }
  }
  continue;
 }
 if(LenM>45.)continue;
 const int BayCount=int(LsBays);
 const double BaySpan=LenM/LsBays,Storey=B.Size*3.1/FacadeM;
 const int Door=int(Style.Seed%BayCount);
 for(int K=0;K<BayCount;++K){
  const double X=(K+.5)*BaySpan;
  if(K==Door&&LenM>3.6){
   StripAt(X-.62,X+.62,.052,.04,2.36,0xe6ded0);
   StripAt(X-.51,X+.51,.070,.05,2.24,Style.Trim);
   StripAt(X-.38,X+.38,.081,1.35,2.07,0x213943);
   StripAt(X+.32,X+.38,.093,.83,1.05,0xd8b578);
   Plank(X-.92,X+.92,.91,2.65,.18,Style.Roof);
   StripAt(X-.92,X+.92,.91,2.33,2.47,0xf6e8d3);
   for(double Sign:{-1.,1.})StripAt(X+Sign*.82-.045,X+Sign*.82+.045,.82,0.,2.48,0xfff4df);
   continue;
  }
  const double SillHalf=BaySpan*.33;
  for(double Sill=Storey*.20;Sill<B.Size-.4;Sill+=Storey){
   Plank(X-SillHalf-.12,X+SillHalf+.12,.20,Sill,0.,0xfff4e3);
   StripAt(X-SillHalf-.12,X+SillHalf+.12,.20,Sill-.115,Sill,0xe6dcc6);
   if(Style.Seed%3==1)continue;
   for(double Sign:{-1.,1.}){
    const double AtX=X+Sign*BaySpan*.396;
    StripAt(AtX-BaySpan*.055,AtX+BaySpan*.055,.066,Sill,Sill+Storey*.595,Style.Trim);
   }
  }
 }
 if(!Planted&&Gap>11.&&LenM>=5.&&Style.Seed%3!=0){
  const auto RootXY=P+Dir*(.18*LenM)+Ext*1.84;
  double StreetZ=0;
  const double Setback=RoadNear(RootXY,StreetZ);
  if(Setback>8.4&&Setback<Gap-1.&&FMath::Abs(HeightOnMesh(RootXY)-Level)<1.4){
   const auto Root=Position(RootXY,HeightOnMesh(RootXY)-.16);
   const int Before=StationPlants.Trees;
   StationPlants.Tree(Corridor.Get(),Style.Tree,Root,4.6+(Style.Seed%16)*.21,double(Style.Seed%360),.54);
   if(StationPlants.Trees>Before){Planted=true;++PlantedFronts;}
  }
 }
}
SetSurface(0);
