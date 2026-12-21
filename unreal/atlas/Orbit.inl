// Ride beside the bike, or circle it at constant radius in the local road frame.
// Use a longer tangent than the bike's wheelbase to damp small GPX heading changes.
if(CameraMode==4||CameraMode==5){
 const double Arc=CameraMode==4?1.37:Clock*.29;
 const FVector Tangent=(Point(Station+2.,-1.65,0)-Point(Station-2.,-1.65,0)).GetSafeNormal();
 const FVector Side=FVector::CrossProduct(FVector::UpVector,Tangent).GetSafeNormal();
 const FVector Focus=Point(Station,-1.65,.875)+Tangent*6.;
 const double DistanceCm=CameraMode==4?254.:248.;
 Eye=Focus+(Tangent*cos(Arc)+Side*sin(Arc))*DistanceCm+FVector::UpVector*(CameraMode==4?16.:40.+25.*sin(Arc));
 Aim=(Focus-Eye).Rotation();
 Lens=CameraMode==4?74.:78.;
}
