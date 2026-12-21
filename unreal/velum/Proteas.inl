// Sparse drifts of silver-green protea leaves with shell-pink flower heads.
// Roots follow the exposed shoulder, clear of both road markings and sea rail.
FRandomStream Flora(1573+I*37+S*793);
if(Flora.FRand()<.24f+.14f*sin(I*.092+S)){
 SetSurface(3);
 const double StemX=.37+Flora.FRand();
 const double Clump=Rail?.54:.82;
 const FVector RootStock=Local(StemX,Rail?4.91:4.81,-.12);
 for(int Branch=0;Branch<3;Branch++){
  const FVector Shoot=RootStock+Roadward*((Branch-1)*.32)+Lift*(Clump*(.81+.42*Flora.FRand()));
  const FVector Wood=Roadward*.017;
  Quad(RootStock-Wood,RootStock+Wood,Shoot+Wood,Shoot-Wood,0x7d643f);
  BendTips(0.,.24);
  for(int K=0;K<12;K++){
   const double Theta=K*2.4+Branch;
   const FVector Fan=Roadward*cos(Theta)+Inland*sin(Theta);
   const FVector Wing=(Roadward*(-sin(Theta))+Inland*cos(Theta))*.062;
   const FVector Petiole=FMath::Lerp(RootStock,Shoot,.22+K*.062);
   const FVector Midrib=Petiole+Fan*(.23-.01*K)+Lift*.13;
   const FVector EndLeaf=Midrib+Fan*.073+Lift*.067;
   const uint32 Tone=K%3==0?0x9cb277:K%3==1?0x527358:0x75884f;
   Quad(Petiole-Wing*.19,Petiole+Wing*.19,Midrib+Wing,Midrib-Wing,Tone,.42,2.15);
   BendTips(.08,.37);
   Quad(Midrib-Wing,Midrib+Wing,EndLeaf+Wing*.55,EndLeaf-Wing*.55,Tone,.98,1.24);
   BendTips(.37,.51);
  }
  if(Flora.FRand()>.62f)continue;
  for(int K=0;K<8;K++){
   const FVector Radial=Roadward*Circle[K].X+Inland*Circle[K].Y;
   const FVector Blade=(Roadward*Circle[K].Y-Inland*Circle[K].X)*.036;
   const FVector Bloom=Shoot+Radial*(K%2?.097:.07)+Lift*(K%2?.118:.152);
   Quad(Shoot-Blade,Shoot+Blade,Bloom+Blade*.22,Bloom-Blade*.22,K%2?0xe1664f:0xffab8c,.66,1.85);
   BendTips(.24,.36);
  }
  const FVector Disk=Shoot+Lift*.13;
  Quad(Disk-Wood*2.,Disk+Wood*2.,Disk+Wood+Lift*.04,Disk-Wood+Lift*.04,0xffdda1);
  BendTips(.31,.36);
 }
}
SetSurface(0);
