// k in radians per metre, angular frequencies from sqrt(9.81 * |k|).
// The shallow margin stays pinned to the coast and the foam ribbons.
// Coarser far cells stop moving before they can alias across the horizon.
if(abs(Surface.x-44.)<.1){
 float2 xy=PositionCm.xy*.01;
 float a=dot(xy,float2(.146,.079))-1.276*Seconds;
 float b=dot(xy,float2(.063,-.079))-.996*Seconds;
 float strength=(1.-smoothstep(.01,.31,Surface.y))*(1.+.46*saturate(Climate.y-1.));
 return float3(0.,0.,(16.*sin(a)+21.*sin(b))*strength*(1.-smoothstep(410.,680.,length(xy-CloudFrame.xy))));
}
