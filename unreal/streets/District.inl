// Each terrain worker collects exactly the pavements that were built. Fit
// complete motion envelopes here, never by testing a single animation frame.
if(Corridor&&!Corridor->Invalid&&AtlasLayer->Way.Num()){
 const auto& CityMap=Cape?*Earth:AtlasLayer->Blocks;
 const auto* PathTest=Corridor.Get();
 auto Clear=[&](FVector A,FVector B,double Radius){
  const FVector2D P=FVector2D(A)*.01,Q=FVector2D(B)*.01;
  const double Range=5.+Radius;
  FBox2D Box0(ForceInit);Box0+=P;Box0+=Q;Box0=Box0.ExpandBy(Range);
  const auto Low=PathTest->Cell(Box0.Min),High=PathTest->Cell(Box0.Max);
  if(High.X-Low.X>5||High.Y-Low.Y>5)return false;
  for(int X0=Low.X;X0<=High.X;X0++)for(int Y0=Low.Y;Y0<=High.Y;Y0++){
   const auto* List=PathTest->Cells.Find(FIntPoint(X0,Y0));
   if(List)for(const auto& Other:*List){
    if(!SBStreet::Separated(FApexCorridor::Gap2(Other,P,Q),Radius))return false;
   }
  }
  return true;
 };
 auto Outside=[&](FVector A,FVector B,double Radius){
  const FVector2D P=FVector2D(A)*.01,Q=FVector2D(B)*.01;
  const auto Cell0=FEarthRegion::Cell((P+Q)*.5);
  const int Steps=FMath::Max(1,FMath::CeilToInt((P-Q).Size()/1.35));
  for(int X0=-1;X0<=1;X0++)for(int Y0=-1;Y0<=1;Y0++){
   const auto* List=CityMap.Bins.Find(Cell0+FIntPoint(X0,Y0));
   if(!List)continue;
   for(int Id0:*List){
    const auto& House=CityMap.Features[Id0];
    if(House.Road||PathTest->Blocked.Contains(Id0)||(House.Centre-P).SizeSquared()>180.*180.)continue;
    for(int J0=0;J0<=Steps;J0++){
     if(FApexCorridor::Near(FMath::Lerp(P,Q,double(J0)/Steps),MakeArrayView(House.Line),House.Centre,Radius+.70))return false;
    }
   }
  }
  return true;
 };
 const int Begin0=FMath::Max(0,Start-80),End0=FMath::Min(Start+272,int(Length)-2);
 for(int Hand=0;Hand<2;Hand++){
  const int Sign0=Hand?1:-1;
  const auto& Bands0=StreetLife.Bands[Hand];
  TSet<int> Reserved;
  auto Free=[&](int D0,int Type){
   return D0>=0&&D0<Length&&Bands0.FindRef(D0)==Type&&!Reserved.Contains(D0);
  };
  auto Reserve=[&](int Lo,int Hi){for(int K=Lo;K<Hi;K+=2)Reserved.Add(K);};
  auto TilePoint=[&](double D0,double R0,double Z0){
   const double Lo=2.*floor(D0*.5);
   return FMath::Lerp(Point(Lo,R0*Sign0,Z0),Point(Lo+2.,R0*Sign0,Z0),(D0-Lo)*.5);
  };
  auto BandOK=[&](int D0,int Span0,double R0,double Z0,double Radius){
   for(int K=D0;K<D0+Span0;K+=2){
    const FVector A=TilePoint(K,R0,Z0),B=TilePoint(K+2,R0,Z0);
    if(!Clear(A,B,Radius)||FMath::Abs(B.Z-A.Z)>29.||(B-A).Size2D()<125.||(B-A).Size2D()>272.)return false;
   }
   return true;
  };
  // The reservation order is independent of the visible tile centre.
  for(int I0=Begin0;I0<End0;I0+=2){
   const auto& Info=AtlasLayer->At(I0);
   if(!Info.Reach[Hand]||Bands0.FindRef(I0)!=3||Info.Bridge()||Info.Gravel())continue;
   if(!Bands0.FindRef(I0-2)||!Bands0.FindRef(I0+2)||FMath::Abs(Height(I0-4)-Height(I0+4))>.48)continue;
   const uint32 Key0=SBStreet::Seed(I0,Sign0);
   const FVector Centre0=Point(I0,0,0);
   const FVector Axis=(Point(I0+2,0,0)-Point(I0-2,0,0)).GetSafeNormal2D();
   const FVector Across(-Axis.Y*Sign0,Axis.X*Sign0,0);
   const double Skew=Info.Skew[Hand]*.01;
   const FVector Out0=(Across+Axis*Skew).GetSafeNormal();
   const FVector Up(0,0,1);
   auto Apron=[&](double X0,double R0,double H0){
    const double Along0=X0+(R0-7.)*Skew;
    const double Slope=FMath::Clamp(X0+FMath::Min(R0-7.,0.)*Skew,-5.,5.);
    return Centre0+(Axis*Along0+Across*R0+Up*(H0+Height(I0+Slope)-Height(I0)))*100.;
   };
   // Do not let a side road paint over another branch of a hairpin.
   if(!Clear(Apron(-3.5,6.2,0),Apron(3.5,6.2,0),.70)||
      !Clear(Apron(0,9.3,0),Apron(0,12.,0),4.))continue;
   ++StreetLife.Junctions;
   Reserve(I0-6,I0+6);
   const int Limit=FMath::Clamp(int(Info.Reach[Hand]),11,27);
   int Reach0=11;
   while(Reach0+2<=Limit&&Clear(Apron(0,Reach0,0),Apron(0,Reach0+2,0),3.8)&&
    Outside(Apron(0,Reach0,0),Apron(0,Reach0+2,0),2.6))Reach0+=2;
   auto Mat0=[&](double X0,double X1,double R0,double R1,double H0,uint32 Dye0){
    Quad(Apron(X0,R0,H0),Apron(X1,R0,H0),Apron(X1,R1,H0),Apron(X0,R1,H0),Dye0);
   };
   SetSurface(46);
   for(int Slab0=-4;Slab0<4;Slab0++)Mat0(Slab0,Slab0+1,4.31,Reach0,.17,0x565759);
   SetSurface(0);
   Mat0(-3.93,3.93,4.33,4.50,.189,0xe3dcc5);
   for(int K=-4;K<=4;K++)Mat0(K*.815-.222,K*.815+.222,4.87,6.23,.199,0xe9e8df);
   Mat0(-3.55,3.55,6.64,6.91,.20,0xf9f6ed);
   for(int K=8;K<Reach0-1;K+=4)Mat0(-.064,.064,K,K+1.56,.19,0xffe5a7);
   for(int Edge0:{-1,1}){
    const double X0=Edge0*3.72;
    Mat0(X0-.09,X0+.09,6.97,Reach0,.197,0xf4c059);
   }
   // The side street is held at red during the event. Check the swept
   // body all the way from its arrival station to the front bumper.
   const double Lane0=(Cape?-1.:1.)*Sign0*1.69;
   const FVector Target=Apron(Lane0,9.84,.198);
   const double Run0=FMath::Max(0.,double(Reach0)-12.4)/FMath::Max(.85,Across|Out0);
   const FVector Front0=Target-Out0*251.,Back0=Target+Out0*(251.+100.*Run0);
   if(Info.Entry[Hand]&&Reach0>=13&&Clear(Front0,Back0,1.20)&&Outside(Front0,Back0,1.31)){
    FStreetVisit Event;
    Event.Role=EStreetRole::Queue;Event.Key=Key0;Event.Index=I0;Event.Side=Sign0;
    Event.Run=Run0;Event.Anchor=Target;Event.Forward=-Out0;
    StreetLife.Visits.Add(Event);++StreetLife.Queues;
   }else ++StreetLife.Rejected;
   #include "Hold.inl"
  }
  // Local café terraces and loading bays share space with walkers. A
  // missing pavement, a crossing or event spectators break the interval.
  for(int I0=Begin0;I0<End0;I0+=2){
   if((I0+Hand*18)%36!=8)continue;
   bool Clear0=true;
   for(int K=I0-4;K<I0+4;K+=2){
    const auto& Info=AtlasLayer->At(K);
    if(!Free(K,1)||K%24==0||Info.Tree==Sign0||Info.Bus==Sign0||Info.Lamp==Sign0||Info.Crossing||
       (Sign0<0&&(Info.Flags&1)&&K%38==0))Clear0=false;
   }
   if(!Clear0||FMath::Abs(Height(I0+4)-Height(I0-4))>.58)continue;
   const uint32 Key0=SBStreet::Seed(I0,Sign0);
   const FVector A0=TilePoint(I0-3,5.78,.14),B0=TilePoint(I0+3,5.78,.14);
   const FVector Along0=(B0-A0).GetSafeNormal2D();
   const FVector Centre0=TilePoint(I0,5.78,.14);
   const FVector Edge0(-Along0.Y*Sign0,Along0.X*Sign0,0.);
   if(!Clear(Centre0-Along0*260.,Centre0+Along0*260.,1.18)||
      !Outside(A0,B0,1.06)||(A0+B0-Centre0*2.).Size2D()>41.){
    ++StreetLife.Rejected;continue;
   }
   Reserve(I0-4,I0+4);
   if(Key0%5==0&&(!Cape||((I0+6)%20>=4&&(I0+6)%20<=16))&&Outside(A0+Edge0*135.,B0+Edge0*135.,1.82)){
    #include "Cafe.inl"
    ++StreetLife.Cafes;
   }else{
    SetSurface(46);
    for(int K=I0-4;K<I0+4;K+=2){
     auto Bay=[&](double R0,double R1,double H0,uint32 Tone0){
      Quad(TilePoint(K,R0,H0),TilePoint(K+2,R0,H0),TilePoint(K+2,R1,H0),TilePoint(K,R1,H0),Tone0);
     };
     Bay(4.61,7.04,.148,0x555860);SetSurface(0);
     Bay(4.73,4.82,.153,0xf2e7c7);Bay(6.91,7.,.153,0xf2e7c7);
     SetSurface(46);
    }
    SetSurface(0);
    FStreetVisit Event;
    Event.Role=EStreetRole::Park;Event.Index=I0;Event.Key=Key0;Event.Side=Sign0;Event.Anchor=Centre0+FVector(0,0,.8);
    Event.Forward=(B0-A0).GetSafeNormal()*(Cape?-Sign0:Sign0);
    StreetLife.Visits.Add(Event);++StreetLife.Parked;
   }
  }
  #include "Footways.inl"
 }
 SetSurface(0);
}
