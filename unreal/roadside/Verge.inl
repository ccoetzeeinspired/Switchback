if(CameraMode==19||CameraMode==20){
 const double RsSign=CameraMode==19?-1.:1.;
 Eye=Point(Station+.87,RsSign*2.67,.94);
 Aim=(Point(Station+8.5,RsSign*4.91,.88)-Eye).Rotation();
 Aim.Roll-=Lean*.22;
 Lens=75.;
}
