// Positive weight moves the hand; phase stays constant across an entire spectator.
// A secondary, slower beat breaks up the arm cycle. Feet are stationary.
if(abs(Surface.x-19.)<.1){
 float key=floor(Surface.y*.5);
 float influence=clamp(Surface.y-2.*key,0.,1.);
 float yaw=key*2.39996;
 float tempo=t*(4.35+.83*cos(yaw))+yaw;
 float shout=.55+.45*sin(t*1.89+yaw);
 return influence*float3(9.*cos(yaw)*sin(tempo),9.*sin(yaw)*sin(tempo),
    3.2*cos(tempo)*shout+2.*sin(.69*tempo));
}
// Leading hem stays on its mast. Ripple speed changes with the weather.
if(abs(Surface.x-20.)<.1){
 float reach=saturate(Surface.y);
 float swell=t*(5.7+.56*Climate.y)-reach*5.5+PositionCm.z*.034;
 float flap=reach*(9.*sin(swell)+3.*sin(2.3*swell));
 return float3(flap*.67,flap*.74,-abs(flap)*.21);
}
