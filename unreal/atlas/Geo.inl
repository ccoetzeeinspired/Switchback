// Cape sheet bounds, SW/NE. District styles follow the projected location,
// not the route distance, so a cut or reversed GPX retains the same identity.
{
 const FVector2D GeoXY=ToGrid(From.CenterCm);
 const double Lon=18.25+.385*GeoXY.X/Width,Lat=-33.83-.56*GeoXY.Y/Depth;
 const bool Atlantic=Lon<18.408&&Lat> -34.01;
 const bool City=Lat> -33.945;
 const bool Bay=Lat< -34.085&&Lat> -34.212&&Lon>18.419;
 const bool Chappies=Lon<18.379&&Lon>18.342&&Lat> -34.099&&Lat< -34.057;
 SetSurface(0);
 // Static site centres (Cape Town Heritage). Shapes and dimensions are illustrative.
 // https://www.cape-town-heritage.co.za/landmark/cape-town-stadium.html
 // https://www.cape-town-heritage.co.za/heritage-site/green-point-lighthouse.html
 if(I==FirstStation&&S==1){
  auto Site=[&](double East,double North){
   FVector2D XY((East-18.25)*Width/.385,(-33.83-North)*Depth/.56);
   return Position(XY,FMath::Max(2.,Ground(XY)));
  };
  const FVector Bowl=Site(18.411138,-33.903399);
  if(FVector::Dist2D(Origin,Bowl)<500000.){
   auto Seat=[&](int J,double Scale,double High){
    const double A=J*PI/40.;
    return Bowl+FVector(129.*cos(A)*Scale,151.*sin(A)*Scale,High+4.*cos(2.*A))*100.;
   };
   for(int J=0;J<80;J++){
    auto CourseBand=[&](double R0,double Z0,double R1,double Z1,uint32 Tone){
     Quad(Seat(J,R0,Z0),Seat(J+1,R0,Z0),Seat(J+1,R1,Z1),Seat(J,R1,Z1),Tone);
    };
    CourseBand(.79,-11.,.96,31.,0xd1d3d0);
    CourseBand(.96,31.,1.,42.,0xeeeae4);
    CourseBand(1.,42.,1.,44.,0x818b8b);
    CourseBand(1.,44.,.59,43.,0xfffbee);
    CourseBand(.59,43.,.59,40.,0xa8b2b5);
    CourseBand(.79,35.,.45,1.,0x526171);
    CourseBand(.45,1.,0.,0.,0x417344);
    for(int K=1;K<5;K++){
     const double R=.795+.034*K;
     CourseBand(R,K*6.,R+.005,K*6.+.7,0x9ba3a4);
    }
   }
  }
  const FVector Tower=Site(18.399942,-33.901407);
  if(FVector::Dist2D(Origin,Tower)<240000.){
   for(int J=0;J<8;J++){
    auto Tube=[&](double R0,double Z0,double R1,double Z1,uint32 Tone){
     auto Lighthouse=[&](int K,double R,double Z){return Tower+Circle[K]*R*100.+Lift*Z;};
     Quad(Lighthouse(J,R0,Z0),Lighthouse(J+1,R0,Z0),Lighthouse(J+1,R1,Z1),Lighthouse(J,R1,Z1),Tone);
    };
    Tube(3.8,-8.,3.8,3.,0xf3ecd5);
    for(int K=0;K<6;K++)Tube(3.8-K*.19,3.+K*1.9,3.61-K*.19,4.9+K*1.9,K%2?0xfff8e9:0xbb3426);
    Tube(2.66,14.4,3.5,15.,0x313c42);
    Tube(3.5,15.,1.9,15.2,0x343536);
    Tube(1.9,15.2,1.9,17.5,0xffda87);
    Tube(2.4,17.5,0.,19.,0xb13628);
   }
  }
 }
 if(Chappies&&Rail){
  // Granite parapets and coping. Preserve sections of steel barrier.
  if(Lat< -34.0875||Lat> -34.076){
   SetSurface(2);
   Strip(4.18*Y,4.18*Y,-.15,.71,0x8f7764);
   Strip(4.62*Y,4.62*Y,-1.2,.71,0x87705a);
   SetSurface(0);
   Strip(4.14*Y,4.14*Y,.70,.81,0xb4a58d);
   Strip(4.14*Y,4.66*Y,.81,.81,0xd3c8b6);
   Panel(.005,4.14,4.66,-.09,.81,0x897565);
   if(I%10==0)Panel(-.012,4.10,4.24,.72,.85,0xffb74b);
  }
 }
 if(Chappies&&Close&&I%20==0){
  const FVector2D Incoming=(Center(I)-Center(I-18)).GetSafeNormal();
  const FVector2D Exiting=(Center(I+18)-Center(I)).GetSafeNormal();
  const double Turn=Incoming.X*Exiting.Y-Incoming.Y*Exiting.X;
  if(Turn*Y<-.14){
   Panel(.12,4.71,4.80,-.3,1.97,0x505a60);
   Panel(.08,4.39,5.12,1.18,2.14,0xf9f4da);
   Panel(.065,4.42,5.09,1.21,2.11,0xb72a1b);
   for(double DSign:{-1.,1.}){
    auto Zig=[&](double Across,double Up){return Local(.045,Across,1.66+DSign*Up);};
    Quad(Zig(4.46,0),Zig(4.70,0),Zig(5.03,.40),Zig(4.79,.40),0xfffdf1);
   }
  }
 }
 if(Urban&&!Rail){
  Strip(4.36*Y,4.36*Y,-.12,.16,0x817e77);
  Strip(4.36*Y,4.61*Y,.16,.16,0xdfd6c3);
  Strip(4.61*Y,10.7*Y,.14,.14,Bay?0xbc9783:0xb4afa1);
  if(I%20==0){
   const uint32 Plaster[]={0xede2cb,0xe1ba9d,0x9dbbbb,0xe6dfd6,0xd3ac64,0xd9e0da};
   const uint32 BodyTone=Plaster[Scatter.RandRange(0,5)];
   const uint32 TrimTone=Bay?0x28737a:Atlantic?0xf9f0db:0x414c51;
   const int Stories=City?Scatter.RandRange(4,9):Atlantic?Scatter.RandRange(2,4):Bay?Scatter.RandRange(1,2):Scatter.RandRange(1,3);
   const double RoofZ=Stories*3.05+.42;
   const FVector GeoAxis=FVector::CrossProduct(From.RightCm,Lift)*.01;
   auto House=[&](double X,double R,double H){return From.At(R*Y,H)+GeoAxis*X;};
   auto Wall=[&](double X,double W,double R,double Bottom,double H,uint32 Finish){
    Quad(House(X,R,Bottom),House(X+W,R,Bottom),House(X+W,R,H),House(X,R,H),Finish);
   };
   auto Slab=[&](double X,double W,double Near,double Far,double Z,uint32 Tone){
    Quad(House(X,Near,Z),House(X+W,Near,Z),House(X+W,Far,Z),House(X,Far,Z),Tone);
   };
   Wall(-8.,16.,9.,-4.,RoofZ,BodyTone);
   Wall(-8.,16.,20.,-4.,RoofZ,BodyTone);
   const bool Pitched=!City&&!Atlantic;
   for(double SideX:{-8.,8.}){
    Quad(House(SideX,9,-4),House(SideX,20,-4),House(SideX,20,RoofZ),House(SideX,9,RoofZ),BodyTone,.79);
    if(Pitched)Quad(House(SideX,9,RoofZ),House(SideX,20,RoofZ),House(SideX,14.5,RoofZ+2),House(SideX,14.5,RoofZ+2),BodyTone);
   }
   if(Pitched){
    for(double Eave:{8.55,20.45})
     Quad(House(-8.3,Eave,RoofZ),House(8.3,Eave,RoofZ),House(8.3,14.5,RoofZ+2),House(-8.3,14.5,RoofZ+2),Bay?0x62787c:0xa35c47);
   }else Slab(-8.2,16.4,8.6,20.3,RoofZ,0x8a9394);
   Wall(-8.2,16.4,8.6,RoofZ-.29,RoofZ,TrimTone);
   for(int Storey=0;Storey<Stories;Storey++){
    const double Z=Storey*3.05;
    if(!Close){Wall(-7.4,14.8,8.85,Z+.85,Z+2.6,0x445967);continue;}
    for(int BayNo=-2;BayNo<=2;BayNo++){
     const bool Entry=BayNo==0&&Storey==0;
     const double W=City||Atlantic?2.79:1.91,X=3.*BayNo-.5*W,Low=Z+(Entry?.14:.82);
     Wall(X-.08,W+.16,8.93,Low-.05,Z+2.64,TrimTone);
     Wall(X,W,8.88,Low,Z+2.56,Entry?0x254441:0x314f5d);
     Wall(X,W,8.85,Z+1.98,Z+2.55,0x668691);
     Wall(X+.5*W,.065,8.81,Low,Z+2.56,TrimTone);
    }
    if(Atlantic&&Storey){
     Slab(-7.7,15.4,7.5,9.,Z,0xc9c8c4);
     Wall(-7.7,15.4,7.5,Z-.19,Z+.02,0xf3efdf);
     Wall(-7.7,15.4,7.5,Z+.94,Z+1.,0x435356);
     for(int Bar=-5;Bar<=5;Bar++)Wall(Bar*1.51,.06,7.5,Z,Z+1.,0x435356);
    }
   }
   if(Close&&(Bay||City)){
    for(int Stripe=0;Stripe<20;Stripe++){
     const double X=-7.+Stripe*.7;
     const uint32 Fabric=Stripe%2?TrimTone:0xf6eedc;
     Quad(House(X,8.8,3.08),House(X+.7,8.8,3.08),House(X+.7,7.32,2.68),House(X,7.32,2.68),Fabric);
     Wall(X,.7,7.32,2.49,2.68,Fabric);
    }
   }
  }
  if(I%40==8){
   Front(5.3,0,.14,.11,5.7,0x334444);
   Panel(0,5.22,5.4,.11,5.7,0x53595b);
   Panel(.04,3.9,5.31,5.55,5.7,0x4e5c60);
   Panel(.04,3.71,4.3,5.38,5.55,0xe1ddcf);
  }
 }
 SetSurface(0);
}
