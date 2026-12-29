// Table, striped scalloped canopy, bentwood chairs and ceramic cups.
const uint32 Cloth0=(Key0>>5)%3==0?0xd8532e:(Key0>>5)%3==1?0x087f77:0xe29a27;
auto Cafe0=[&](double X0,double Y0,double H0){
 return Centre0+(Along0*X0+Edge0*(Y0+1.12)+FVector(0,0,H0))*100.;
};
auto Leg0=[&](double X0,double Y0,double W0,double Z0,double H0,uint32 Tint0){
 for(int K:{-1,1}){
  const double Q=K*W0;
  Quad(Cafe0(X0-W0,Y0+Q,Z0),Cafe0(X0+W0,Y0+Q,Z0),Cafe0(X0+W0,Y0+Q,H0),Cafe0(X0-W0,Y0+Q,H0),Tint0);
  Quad(Cafe0(X0+Q,Y0-W0,Z0),Cafe0(X0+Q,Y0+W0,Z0),Cafe0(X0+Q,Y0+W0,H0),Cafe0(X0+Q,Y0-W0,H0),Tint0);
 }
 Quad(Cafe0(X0-W0,Y0-W0,H0),Cafe0(X0+W0,Y0-W0,H0),Cafe0(X0+W0,Y0+W0,H0),Cafe0(X0-W0,Y0+W0,H0),Tint0);
};
Leg0(0.,0.,.036,-.08,2.91,0x6e5037);
Leg0(0.,0.,.43,.739,.79,0xc89459);
Leg0(-.26,.20,.047,.79,.902,0xfff5ef);
Leg0(.28,-.16,.044,.79,.896,0xf5f4ec);
for(int K=0;K<16;K++){
 auto Radial0=[&](int J,double R0,double H0){return Cafe0(cos(PI*J/8.)*R0,sin(PI*J/8.)*R0,H0);};
 const uint32 Colour0=K%2==0?Cloth0:0xf6edcf;
 Quad(Radial0(K,.03,2.87),Radial0(K+1,.03,2.87),Radial0(K+1,1.62,2.29),Radial0(K,1.62,2.29),Colour0,.88,1.12);
 Quad(Radial0(K,1.62,2.29),Radial0(K+1,1.62,2.29),Radial0(K+1,1.62,2.12),Radial0(K,1.62,2.12),Colour0,.85);
}
for(int J:{-1,1}){
 Leg0(J*.84,0.,.224,.44,.49,0xa77a58);
 for(double Y0:{-.175,.175})for(double X0:{.67,1.01})Leg0(J*X0,Y0,.021,-.12,X0>1?.92:.47,0x403e39);
 for(int N0=0;N0<3;N0++)Quad(Cafe0(J*1.01,-.19,.64+N0*.096),Cafe0(J*1.01,.19,.64+N0*.096),
  Cafe0(J*1.01,.19,.71+N0*.096),Cafe0(J*1.01,-.19,.71+N0*.096),0xb77c4c);
}
FStreetVisit Patron;
Patron.Role=EStreetRole::Wait;Patron.Key=Key0;Patron.Index=I0;
Patron.Side=Sign0;Patron.Offset=5.85;Patron.Level=.137;
StreetLife.Visits.Add(Patron);
