// Only the near streets get projecting slabs. The outward normal comes from
// the footprint winding, including the re-entrant corners of L-shaped blocks.
const double Span=(Q-P).Size();
if(Gap>11. && Gap<135. && (Base-B.Centre).SizeSquared()<255.*255. && Span>3. && B.Size>5.){
 const FVector2D Along=(Q-P)/Span;
 const FVector2D Outward=FVector2D(Along.Y,-Along.X)*(Winding>0?1.:-1.);
 auto BayPoint=[&](double X,double Offset,double Z){return Position(P+Along*X+Outward*Offset,Level+Z);};
 auto Face=[&](double X0,double X1,double R,double Bottom,double Cap,uint32 Dye){
  Quad(BayPoint(X0,R,Bottom),BayPoint(X1,R,Bottom),BayPoint(X1,R,Cap),BayPoint(X0,R,Cap),Dye);
 };
 auto Slab=[&](double X0,double X1,double R,double Z,uint32 Dye){
  Quad(BayPoint(X0,0,Z),BayPoint(X0,R,Z),BayPoint(X1,R,Z),BayPoint(X1,0,Z),Dye);
 };
 const uint32 Trim=ID%3==0?0xe1d0b3:0xf5f4eb;
 const double Balcony=ID%4==0?.32:1.05;
 const int Bays=FMath::Clamp(FMath::RoundToInt(Span/3.35),1,20);
 const double Step=Span/Bays;
 for(double Floor=3.1;Floor<B.Size-.9&&Floor<48.;Floor+=3.1){
  Slab(.1,Span-.1,Balcony,Floor,Trim);
  Face(.1,Span-.1,Balcony,Floor-.22,Floor,Trim);
  if(Balcony>.5){
   Face(.16,Span-.16,Balcony-.06,Floor+.04,Floor+.79,ID%3==0?0x648787:0xa6b5b5);
   Face(.14,Span-.14,Balcony,Floor+.86,Floor+.94,0x384a50);
   for(int K=0;K<=Bays;K++){
    const double X=.16+(Span-.32)*K/Bays;
    Face(X-.04,X+.04,Balcony,Floor,Floor+.94,0x405158);
    if(K%3==0&&Floor+3.1<B.Size)
     Quad(BayPoint(X,0,Floor),BayPoint(X,Balcony,Floor),BayPoint(X,Balcony,Floor+3.1),BayPoint(X,0,Floor+3.1),Trim);
   }
  }
 }
 // Cornice and a recessed strip of ground-floor shop glass.
 Slab(0,Span,.46,B.Size+.04,Trim);
 Face(0,Span,.46,B.Size-.24,B.Size+.05,Trim);
 Face(.16,Span-.16,.05,.18,2.72,0x243e49);
 for(int K=0;K<Bays;K++){
  Face(K*Step+.08,K*Step+.25,.12,.08,2.87,Trim);
  if((K+ID)%3==1){
   const uint32 Awning=ID%2?0x146663:0xb65d42;
   Slab(K*Step,(K+1)*Step,1.38,2.78,Awning);
   Face(K*Step,(K+1)*Step,1.38,2.53,2.78,Awning);
  }
 }
}
