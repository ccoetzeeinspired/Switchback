// Each wing carries a signed span around an integer phase code.
// Gull bodies share the exact phase with the wing roots.
if(abs(Surface.x-8.)<.1){
 float id=round(Surface.y*.25);
 float span=Surface.y-4.*id;
 float pathPhase=id*.581;
 float beatPhase=id*2.17;
 float glide=t*.185+pathPhase;
 float beat=sin(t*10.4+beatPhase)*smoothstep(.1,.75,sin(t*1.27+beatPhase));
 float bank=.26*sin(glide+.6);
 float flap=span*bank+.38*abs(span)*beat;
 return float3(3150.*sin(glide),1230.*cos(glide),304.*sin(t*.43+pathPhase)+100.*flap);
}
if(abs(Surface.x-18.)<.1){
 float rocking=Seconds*1.48+Surface.y;
 float heave=11.*sin(rocking)+3.*sin(rocking*1.81);
 float heel=sin(rocking*.71)*max(0.,PositionCm.z+55.)*.041;
 return float3(.25*heel,heel,heave);
}
