// Independent neighbourhood shops. Use the winding so lettering reads
// from outside on both orientations of the footprint. Preserve the original
// limit on projection from a building that has passed corridor checks.
if(Step>2.38&&Gap<66.&&ID%5!=0){
 const uint32 Enamels[]={0x155451,0xab482b,0x253b4c,0x854439,0x354540,0x3c6670};
 const int Choice=(ID/5)%4;
 const uint32 Panel=Enamels[ID%6];
 const double Middle=(ID%Bays+.5)*Step+.04;
 const double L=Middle-Step*.46,R=Middle+Step*.46;
 Face(L,R,.175,2.18,2.87,Panel);
 Slab(L,R,.423,2.83,Panel);
 Face(L,R,.423,2.8,2.89,0xffedd2);
 for(double EdgeX:{L+.041,R-.041}){
  Face(EdgeX-.055,EdgeX+.055,.167,.11,2.54,Panel);
  Quad(BayPoint(EdgeX,0,.12),BayPoint(EdgeX,.185,.12),BayPoint(EdgeX,.185,2.61),BayPoint(EdgeX,0,2.61),Panel);
 }
 if(Gap<47.){
  // Rows of a 5 x 7 alphabet. Merge horizontal strokes into one face.
  const uint8 Alphabet[][7]={
   {14,17,17,31,17,17,17},{30,17,17,30,17,17,30},{14,17,16,16,16,17,14},
   {31,16,16,30,16,16,31},{31,16,16,30,16,16,16},{17,17,17,31,17,17,17},
   {16,16,16,16,16,16,31},{14,17,17,17,17,17,14},{31,4,4,4,4,4,4},
   {17,17,17,17,17,10,4},{30,17,17,30,20,18,17}
  };
  const int Words[][5]={{2,0,4,3,-1},{9,3,6,7,-1},{5,7,8,3,6},{1,0,10,-1,-1}};
  const double Scale0=.054,SignX=Winding>0?-1.:1.;
  const int Letters=Choice==2?5:Choice==3?3:4;
  SetSurface(51);
  for(int Char0=0;Char0<Letters;Char0++)for(int Row0=0;Row0<7;Row0++){
   const int Bits=Alphabet[Words[Choice][Char0]][Row0];
   for(int Col0=0;Col0<5;){
    if(!(Bits&(16>>Col0))){++Col0;continue;}
    const int First=Col0;
    while(Col0<5&&(Bits&(16>>Col0)))++Col0;
    const double Left0=Middle+SignX*(Char0*7+First-3.5*Letters+1.)*Scale0;
    const double Low0=2.321+(6-Row0)*Scale0;
    Face(Left0,Left0+SignX*(Col0-First)*Scale0,.195,Low0,Low0+Scale0,0xffedc3);
   }
  }
  SetSurface(0);
 }
 const double Hook=R-.12;
 auto Blade=[&](double X0,double R0,double R1,double Low,double High,uint32 Dye){
  Quad(BayPoint(X0,R0,Low),BayPoint(X0,R1,Low),BayPoint(X0,R1,High),BayPoint(X0,R0,High),Dye);
 };
 Blade(Hook,.08,1.35,2.82,2.89,0x272f30);
 Blade(Hook,.49,1.28,2.04,2.83,Panel);
 for(double Dir:{-1.,1.}){
  const double X0=Hook+.015*Dir;
  for(int K=0;K<2;K++){
   const double DX=.547+.63*K;
   Blade(X0,DX,DX+.038,2.116,2.75,0xffefd3);
   Blade(X0,.55,1.217,2.116+.607*K,2.148+.607*K,0xffefd3);
  }
  SetSurface(51);
  for(int K=0;K<4;K++){
   double X1=.685+K*.118;
   Blade(X0,X1,X1+.054,2.31+.05*(K%2),2.54+.05*(K%2),0xffedd1);
  }
  SetSurface(0);
 }
}
