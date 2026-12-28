// A fixed fork-level lens, offset from the front tyre. Slightly down and
// along the lane. Aim across several stations to avoid following GPX noise.
if(CameraMode==18){
 Eye=Point(Station+.87,-2.12,.37);
 Aim=(Point(Station+5.25,-1.98,.055)-Eye).Rotation();
 Aim.Roll-=Lean*.32;
 Lens=82.;
}
