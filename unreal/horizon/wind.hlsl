float t=Seconds;
if(abs(Surface.x-3.)<.1 && Surface.y>.001){
 float gust=sin(PositionCm.x*.0023+PositionCm.y*.0028-t*2.4);
 float sway=(gust+.3*sin(PositionCm.y*.014+t*4.1))*Surface.y*(4.+Climate.y*2.2);
 return float3(sway,-sway*.44,-abs(sway)*.12);
}
if(abs(Surface.x-8.)<.1){
 float wing=sin(t*9.8)*smoothstep(-.6,.3,sin(t*1.4));
 return float3(2300.*sin(t*.22),1300.*cos(t*.22),280.*sin(t*.43)+31.*abs(Surface.y)*wing);
}
return float3(0,0,0);
