// Under a tight radius, the inside edge covers less ground than the centre.
// A single diagonal makes the grade jump across the whole lane. Tessellate
// only that side on bends. All four boundaries remain the original chords.
const double RsHand=A+B;
if(FMath::Abs(RsHand)>.01&&FMath::Min(RsBeginLimits.Limit(RsHand),RsEndLimits.Limit(RsHand))<11.){
 const FVector Rs00=Point(I,RsBeginLimits.Offset(A),Camber(A)),Rs10=Point(I+2,RsEndLimits.Offset(A),Camber(A));
 const FVector Rs01=Point(I,RsBeginLimits.Offset(B),Camber(B)),Rs11=Point(I+2,RsEndLimits.Offset(B),Camber(B));
 constexpr int RsAlong=4,RsAcrossN=10;
 for(int Xa=0;Xa<RsAlong;++Xa){
  const double X0=double(Xa)/RsAlong,X1=double(Xa+1)/RsAlong;
  const FVector RsL0=FMath::Lerp(Rs00,Rs10,X0),RsL1=FMath::Lerp(Rs00,Rs10,X1);
  const FVector RsR0=FMath::Lerp(Rs01,Rs11,X0),RsR1=FMath::Lerp(Rs01,Rs11,X1);
  for(int Ya=0;Ya<RsAcrossN;++Ya){
   const double Y0=double(Ya)/RsAcrossN,Y1=double(Ya+1)/RsAcrossN;
   Quad(FMath::Lerp(RsL0,RsR0,Y0),FMath::Lerp(RsL1,RsR1,Y0),
    FMath::Lerp(RsL1,RsR1,Y1),FMath::Lerp(RsL0,RsR0,Y1),PavingTag);
   const int K0=UV.Num()-4;
   for(int J0=0;J0<4;J0++)
    UV[K0+J0]=FVector2D(64+(I&1023)+2.*((J0==1||J0==2)?X1:X0),FMath::Lerp(A,B,J0<=1?Y0:Y1));
  }
 }
 return;
}
