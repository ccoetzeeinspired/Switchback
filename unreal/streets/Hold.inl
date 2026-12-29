// A folded barrier with reflective chevrons and an event light. The
// civilian stream has its own control, independent of the riding signals.
if(Clear(Apron(-3.5,5.6,0),Apron(3.5,5.6,0),.55)){
 auto Panel0=[&](double L,double R,double Y,double Z,double H,uint32 Dye0){
  Quad(Apron(L,Y,Z),Apron(R,Y,Z),Apron(R,Y,H),Apron(L,Y,H),Dye0);
 };
 for(int Half0:{-1,1}){
  const double Base0=Half0*1.81;
  for(double DX0:{-1.37,1.37}){
   const double X0=Base0+DX0;
   Mat0(X0-.092,X0+.092,5.34,6.,.241,0x353433);
   Panel0(X0-.035,X0+.035,5.68,.175,1.05,0x6b7172);
   Quad(Apron(X0,5.4,.19),Apron(X0,5.49,.19),Apron(X0,5.71,.93),Apron(X0,5.62,.93),0x9da4a4);
  }
  Panel0(Base0-1.52,Base0+1.52,5.61,.70,1.02,0xf6f3e8);
  for(int Stripe0=-3;Stripe0<=3;Stripe0++){
   const double X0=Base0+Stripe0*.40;
   Quad(Apron(X0-.18,5.59,.7),Apron(X0+.03,5.59,.7),
    Apron(X0+.18,5.59,1.02),Apron(X0-.03,5.59,1.02),0xe94e28);
  }
 }
 const double Post0=Lane0<0.?-3.36:3.36;
 Panel0(Post0-.055,Post0+.055,5.95,.17,3.46,0x414747);
 Quad(Apron(Post0,5.88,.17),Apron(Post0,6.02,.17),Apron(Post0,6.02,3.46),Apron(Post0,5.88,3.46),0x575950);
 Panel0(Post0-.18,Post0+.18,5.96,2.52,3.5,0x252822);
 for(int Lens0=0;Lens0<3;Lens0++){
  const double Mid0=3.32-Lens0*.31;
  SetSurface(Lens0==0?49:0);
  for(int Sector0=0;Sector0<12;Sector0++){
   auto LensPoint0=[&](int K){return Apron(Post0+.111*cos(K*PI/6),6.01,Mid0+.111*sin(K*PI/6));};
   Quad(Apron(Post0,6.01,Mid0),LensPoint0(Sector0),LensPoint0(Sector0+1),Apron(Post0,6.01,Mid0),Lens0?0x474337:0xff3623);
  }
 }
 SetSurface(0);
}
