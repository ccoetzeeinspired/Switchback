// Green Point. The alternating diagonal courses wrap around all four faces.
// Keep clear of imported course variants that run up to the lighthouse.
const FVector Tower=Site(18.399942,-33.901407);
if(FVector::Dist2D(Origin,Tower)<240000.&&Corridor&&!Corridor->HouseHits(Tower,FVector(390,0,0),FVector(0,390,0))){
 SetSurface(0);
 for(int J=0;J<4;J++){
  auto BeaconPt=[&](double U,double R,double Z){
   return Tower+FVector((J==0?R:J==1?-U:J==2?-R:U)*100.,
                       (J==0?U:J==1?R:J==2?-U:-R)*100.,Z*100.);
  };
  auto Wall=[&](double R0,double Z0,double R1,double Z1,uint32 Tone){
   Quad(BeaconPt(-R0,R0,Z0),BeaconPt(R0,R0,Z0),BeaconPt(R1,R1,Z1),BeaconPt(-R1,R1,Z1),Tone);
  };
  Wall(3.05,-7.,3.05,3.,0xf6f0e4);
  for(int K=0;K<5;++K){
   const double L=3.+K*2.32;
   const uint32 Light=0xfff9e9,Red=0xbd3026;
   const auto A=BeaconPt(-3.,3.,L),B0=BeaconPt(3.,3.,L);
   const auto D=BeaconPt(3.,3.,L+2.32),E=BeaconPt(-3.,3.,L+2.32);
   Quad(A,B0,D,D,K%2?Light:Red);Quad(D,E,A,A,K%2?Red:Light);
  }
  Wall(3.,14.6,3.44,15.,0xf7f4ea);
  Wall(3.44,15.,3.44,15.27,0x38393b);Wall(3.44,15.27,0.,15.27,0x47494c);
  Wall(3.36,16.12,3.36,16.22,0x292b32);
  for(int K=0;K<9;K++){
   const double U=-3.36+K*.84;
   Quad(BeaconPt(U-.035,3.36,15.25),BeaconPt(U+.035,3.36,15.25),BeaconPt(U+.035,3.36,16.18),BeaconPt(U-.035,3.36,16.18),0x293338);
  }
 }
 for(int J=0;J<8;++J){
  auto Lantern=[&](double R0,double Z0,double R1,double Z1,uint32 Tone){
   auto Lp=[&](int K,double R,double Z){return Tower+Circle[K]*R*100.+Lift*Z;};
   Quad(Lp(J,R0,Z0),Lp(J+1,R0,Z0),Lp(J+1,R1,Z1),Lp(J,R1,Z1),Tone);
  };
  Lantern(1.86,15.26,1.86,16.64,0xb02c21);
  SetSurface(51);Lantern(1.73,16.64,1.73,18.91,0xffe6ac);SetSurface(0);
  Lantern(1.95,18.91,1.95,19.16,0x9c241c);Lantern(1.95,19.16,.51,20.52,0xc43a2c);
  Lantern(.51,20.52,0.,21.1,0x92261e);
 }
}
