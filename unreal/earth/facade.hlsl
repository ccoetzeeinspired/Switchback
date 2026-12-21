if(layer==9&&Surface.y>5.5){rough=.85;extra*=.15;}
if(layer==10){
 float z=Surface.y;
 float along=abs(N.x)>abs(N.y)?p.y:p.x;
 float2 cell=float2(along/2.67,z/3.1);
 float2 tile=frac(cell);
 float shade=hz.n(floor(cell));
 float aa=min(.14,.003+footprint*.31);
 float2 glazing=smoothstep(float2(.11,.23)-aa,float2(.11,.23)+aa,tile)*(1.-smoothstep(float2(.89,.86)-aa,float2(.89,.86)+aa,tile));
 float glass=glazing.x*glazing.y*smoothstep(.04,.18,z);
 float mullion=1.-smoothstep(.008,.019+aa,abs(tile.x-.5));
 float3 reflectedSky=lerp(float3(.023,.058,.073),float3(.22,.37,.49),saturate(reflect(-v,N).z+.26));
 float3 masonry=pigment*(.85+.14*hz.n(cell*.52)+.055*hz.n(cell*19.));
 masonry*=.86+.14*smoothstep(.01,.06,tile.y);
 pigment=lerp(masonry,float3(.035,.063,.074)*(.45+shade),glass);
 extra+=glass*(1.-mullion)*reflectedSky*(.22+shade*.74);
 extra+=glass*blue*float3(.79,.41,.16)*smoothstep(.58,.73,shade);
 rough=lerp(.82,.29,glass);
}
