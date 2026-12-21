// Road coordinates in centimetres. Evaluate each end of the tracking shot
// on the curve instead of extrapolating a straight line across switchbacks.
if(CameraMode==6){
 const double Drift=.5+.5*sin(Station*.034);
 Eye=Point(Station+3.65+Drift,-.34,1.08+.16*Drift);
 Aim=(Point(Station,-1.65,.91)-Eye).Rotation();
 Lens=48.;
}else if(CameraMode==7){
 const double CraneBlend=.5+.5*sin(.019*Station);
 Eye=Point(Station-9.-CraneBlend*5.,-3.3,6.7+CraneBlend*4.5);
 Aim=(Point(Station+6.,-1.45,.78)-Eye).Rotation();
 Lens=62.;
}else if(CameraMode==8){
 Eye=Point(Station-2.64,-.53,.55);
 Aim=(Point(Station+.26,-1.68,.8)-Eye).Rotation();
 Lens=70.;
}
