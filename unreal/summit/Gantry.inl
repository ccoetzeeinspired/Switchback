// Local course distance in metres. Keep both uprights outside the race lane.
if(Close && Length>240 && I>=0 && I<=Length){
 const int FinishAt=2*FMath::FloorToInt((Length-3.)/2.);
 const bool EndGate=I==FinishAt;
 const bool Prime=I==78||EndGate||(I>0&&I%5000==0&&I<FinishAt-140);
 SetSurface(0);
 auto WorldPoint=[&](double X,double Y0,double H){
  return FMath::Lerp(From.At(Y0,H),To.At(Y0,H),X*.5);
 };
 auto Board=[&](double X,double A,double B,double Z0,double Z1,uint32 Tone){
  Quad(WorldPoint(X,A,Z0),WorldPoint(X,B,Z0),WorldPoint(X,B,Z1),WorldPoint(X,A,Z1),Tone);
 };
 constexpr uint32 Ink=0x073b37,Snow=0xfff8df,Flame=0xff6224;
 if(Prime){
  for(int Sign:{-1,1}){
   const double L=Sign*4.1;
   Board(0,L-.23,L+.23,-.15,5.4,Ink);
   Board(.52,L-.23,L+.23,-.15,5.4,Ink);
   for(double R:{L-.23,L+.23})
    Quad(WorldPoint(0,R,-.15),WorldPoint(.52,R,-.15),WorldPoint(.52,R,5.4),WorldPoint(0,R,5.4),Flame);
   for(int K=0;K<4;K++)Board(-.012,L-.23,L+.23,.44+K*.42,.58+K*.42,K%2?Flame:Snow);
  }
  Board(0,-4.33,4.33,4.23,5.4,Ink);
  Board(.52,-4.33,4.33,4.23,5.4,Ink);
  Board(-.015,-4.33,4.33,5.32,5.4,Flame);
  for(double H:{4.23,5.4})
   Quad(WorldPoint(0,-4.33,H),WorldPoint(0,4.33,H),WorldPoint(.52,4.33,H),WorldPoint(.52,-4.33,H),Ink);
  // Five rows of three-bit lettering, read from the approaching bicycle.
  static constexpr int Letters[][5]={
   {7,4,7,1,7},{5,5,5,7,5},{7,2,2,2,7},{7,2,2,2,2},{7,4,4,4,7},{5,5,7,5,5},
   {6,5,6,5,6},{2,5,7,5,5},{7,4,4,4,7},{5,5,6,5,5},
   {7,4,6,4,4},{7,2,2,2,7},{5,7,7,7,5},{7,2,2,2,7},{7,4,7,1,7},{5,5,7,5,5}};
  const int Count=EndGate?6:10;
  for(int K=0;K<Count;K++)for(int Row=0;Row<5;Row++)for(int Col=0;Col<3;Col++){
   if(!(Letters[(EndGate?10:0)+K][Row]&(4>>Col)))continue;
   const double L=(K*4+Col-Count*2+.5)*.156,Z=5.18-Row*.15;
   Board(-.02,L,L+.157,Z-.151,Z,Snow);
  }
  for(int Sign:{-1,1})for(int K=0;K<3;K++){
   const double L=(3.44+K*.21)*Sign;
   Board(-.02,L-.06,L+.06,4.52,5.13,Flame);
  }
  for(int K=0;K<32;K++)for(int J=0;J<2;J++){
   const double X=J*.24,Y0=(K-16)*.24;
   Quad(WorldPoint(X,Y0,.025),WorldPoint(X+.24,Y0,.025),WorldPoint(X+.24,Y0+.24,.025),WorldPoint(X,Y0+.24,.025),(J+K)%2?Snow:Ink);
  }
 }
 if((I>=40&&I<=104)||(I>FinishAt-70&&I<FinishAt)){
  for(int Sign:{-1,1}){
   const double L=Sign*3.86;
   auto Banner=[&](double A,double B,double Bottom,double Cap,uint32 RGB0){
    Quad(WorldPoint(A,L,Bottom),WorldPoint(B,L,Bottom),WorldPoint(B,L,Cap),WorldPoint(A,L,Cap),RGB0);
   };
   Banner(.015,1.985,.14,.87,I%10<4?Flame:Ink);
   Banner(.015,1.985,.87,.93,Snow);
   for(int K=0;K<3;K++)Banner(.66+K*.23,.79+K*.23,.29,.68,Snow);
   Board(0,L-.035,L+.035,0,.96,0x777d7a);
  }
 }
}
