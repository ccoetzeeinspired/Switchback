// IDs 10–17 address stable roster slots, never the changing race order.
// Reuse the same filtered gap and lateral offset as the rendered bunch.
if(CameraMode>=10 && CameraMode<18){
 const int Slot=CameraMode-10;
 const int Track=3*(Slot+1)+1;
 const bool Valid=Field.IsValidIndex(Slot)&&RiderTracks.IsValidIndex(Track)&&
  FMath::Abs(Field[Slot].X-Sample)<89.&&FMath::Abs(RiderTracks[Track].X)<90.;
 const double At=Station+(Valid?RiderTracks[Track].X:0.);
 const double Lane=Valid?FMath::Clamp(RiderTracks[Track].Y,-3.4,3.4):-1.65;
 const double Shoulder=Lane< -1.5?.34:-3.16;
 const FVector Focus=Point(At+.34,Lane,.89);
 Eye=Point(At-4.3,Shoulder,2.33+.31*sin(At*.045));
 Aim=(Focus-Eye).Rotation();
 Lens=59.;
}else if(CameraMode==9){
 // Low motorbike view just ahead of the line, looking back at the sprint.
 Eye=Point(Station+6.15,.26,1.31);
 Aim=(Point(Station-.54,-1.34,1.)-Eye).Rotation();
 Lens=48.;
}
