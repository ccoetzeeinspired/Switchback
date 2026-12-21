// Sea Point. Local metres along the road, then out toward the water.
// All longitudinal edges use both road frames so each two-metre slab joins its neighbour.
const bool GeoAtlantic=true;
auto Ribbon=[&](double R0,double R1,double Z0,double Z1,uint32 Finish){
 Strip(R0*Y,R1*Y,Z0,Z1,Finish);
};
constexpr uint32 Enamel=0x215459,Ivory=0xf6ecd4,Iron=0x253c41;
SetSurface(0);
Ribbon(4.08,4.08,-.08,.16,0x8a8172);
Ribbon(4.08,4.31,.16,.16,0xe5d7bf);
SetSurface(5);
Ribbon(4.31,5.81,.15,.15,0xbf8062);
Ribbon(5.81,8.70,.145,.145,0x72934d);
Ribbon(8.70,8.93,.16,.16,0xc78562);
Ribbon(8.93,12.48,.15,.15,I%4?0xdacdb2:0xe0d2bb);
SetSurface(0);
Ribbon(5.72,5.81,.16,.16,Ivory);
Ribbon(8.70,8.70,.12,.16,0xb9af95);
Ribbon(12.46,12.46,.13,.53,0xc8b597);
Ribbon(12.42,12.93,.53,.53,Ivory);
Ribbon(12.93,12.93,-28.,.53,0x958369);
Ribbon(12.42,12.42,.46,.53,0xefe2cd);
// Green ironwork with a pale cap looking out across the Atlantic.
Ribbon(12.61,12.61,.97,1.06,Enamel);
Ribbon(12.61,12.69,1.06,1.06,Ivory);
if(Close){
 Ribbon(12.63,12.63,.72,.76,Enamel);
 Front(12.61,-.04,.04,.53,1.05,Enamel);
 Panel(0.,12.6,12.7,.53,1.05,Enamel);
 auto Paving=[&](double A,double B,double R0,double R1,double Z,uint32 Paint){
  Quad(Local(A,R0,Z),Local(B,R0,Z),Local(B,R1,Z),Local(A,R1,Z),Paint);
 };
 Paving(0,.023,8.93,12.45,.158,0xa89581);
 Paving(0,.023,4.31,5.73,.158,0x986e57);
 Ribbon(10.65,10.68,.158,.158,0xb0a593);
 // The backs face the street. Slatted hardwood alternates in tone.
 if(I%32==10){
  auto Plank=[&](double A,double B,double R0,double R1,double Z,double H,uint32 Paint){
   Paving(A,B,R0,R1,H,Paint);
   Front(R0,A,B,Z,H,Paint);
   Front(R1,A,B,Z,H,Paint);
   Panel(A,R0,R1,Z,H,Paint);
   Panel(B,R0,R1,Z,H,Paint);
  };
  for(double XSeat:{.25,1.68}){
   Plank(XSeat,XSeat+.075,7.91,8.01,.14,1.07,Iron);
   Plank(XSeat,XSeat+.075,8.32,8.41,.14,.77,Iron);
   Plank(XSeat,XSeat+.075,7.94,8.46,.74,.79,Enamel);
  }
  for(int Slat=0;Slat<4;Slat++){
   const double P=.112*Slat;
   const uint32 Teak=Slat%2?0xa96139:0xbe7b48;
   Plank(.08,1.92,8.02+P,8.12+P,.535,.586,Teak);
   Plank(.08,1.92,8.01,8.05,.645+P,.741+P,Teak);
  }
 }
 // Frosted tapered lanterns on stepped cast-metal bases.
 if(I%24==12){
  auto Lathe=[&](double A,double B,double Z,double H,uint32 Tone){
   auto RingPoint=[&](int J,double R,double Level){
    return Local(1.+Circle[J].X*R,6.19+Circle[J].Y*R,Level);
   };
   for(int J=0;J<8;J++)Quad(RingPoint(J,A,Z),RingPoint(J+1,A,Z),
    RingPoint(J+1,B,H),RingPoint(J,B,H),Tone);
  };
  Lathe(.24,.24,.13,.31,Iron);
  Lathe(.24,.12,.31,.43,Enamel);
  Lathe(.12,.095,.43,1.06,Enamel);
  Lathe(.095,.072,1.06,1.13,0xbc904d);
  Lathe(.072,.048,1.13,3.85,Enamel);
  Lathe(.048,.195,3.85,4.,Iron);
  SetSurface(13);
  Lathe(.195,.30,4.,4.47,Ivory);
  SetSurface(0);
  Lathe(.30,.39,4.47,4.51,Iron);
  Lathe(.39,.10,4.51,4.69,Enamel);
  Lathe(.10,.018,4.69,4.79,0xb18b49);
 }
 // Beds of orange aloes between the palms. Keep each rosette anchored to its station.
 if(I%8==2){
  for(int Plant=0;Plant<3;Plant++){
   const double AlongBed=.35+Plant*.6,AcrossBed=6.65+.24*cos(I+Plant);
   for(int Leaf=0;Leaf<8;Leaf++){
    const double Angle=Leaf*2.40+I,DX=cos(Angle),DY=sin(Angle);
    const double Reach=.44-.036*Leaf,High=.39+.05*Leaf;
    Quad(Local(AlongBed,AcrossBed,.14),
     Local(AlongBed+DX*.13-DY*.076,AcrossBed+DY*.13+DX*.076,.32),
     Local(AlongBed+DX*Reach,AcrossBed+DY*Reach,High),
     Local(AlongBed+DX*.13+DY*.076,AcrossBed+DY*.13-DX*.076,.32),
     Leaf%2?0x46836a:0x82a05d);
   }
   Front(AcrossBed,AlongBed,AlongBed+.022,.31,.85,0x5f8042);
   Front(AcrossBed,AlongBed-.04,AlongBed+.057,.79,.98,0xf16624);
   Panel(AlongBed,AcrossBed-.04,AcrossBed+.04,.79,.98,0xff993f);
  }
 }
}
#include "Palm.inl"
SetSurface(0);
