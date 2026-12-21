// Sandstone. Warp two intersecting systems of joint planes in world space.
// No view-dependent UV axis switching as the camera rounds a bend.
[branch] if(layer==14){
 float2 ridgeUV=float2(.75*p.x-.66*p.y+.15*p.z,.89*p.z+.07*p.x+.036*p.y);
 float2 slopeUV=float2(.44*p.x+.89*p.y-.18*p.z,.76*p.z-.07*p.y);
 float oxide=hz.fb(ridgeUV*.47+slopeUV*.28);
 float sediment=hz.fb(ridgeUV*float2(.81,3.2)+oxide*.7);
 float splitNoise=hz.n(slopeUV*4.2+.19*sediment);
 float2 striation=ridgeUV*float2(.36,1.63)+float2(.15*oxide,.075*splitNoise);
 striation+=float2(.33*sediment,.41*oxide);
 float2 splitWidth=abs(frac(striation)-.5);
 float mineralFade=1.-smoothstep(.024,.12,footprint);
 float fineFade=1.-smoothstep(.006,.033,footprint);
 float darkJoint=(1.-smoothstep(.002,.022+footprint*.13,splitWidth.x))*smoothstep(.36,.65,splitNoise+.18*oxide);
 float flake=(1.-smoothstep(.005,.054,splitWidth.y))*smoothstep(.26,.72,sediment);
 float salt=smoothstep(.61,.83,sediment+.1*splitNoise);
 float grit=(hz.n(slopeUV*23.+.22*oxide)-.5)*fineFade;
 float warm=smoothstep(.34,.66,oxide+.23*(splitNoise-.5));
 float3 mineral=lerp(float3(.223,.179,.155),float3(.579,.343,.183),warm);
 mineral=lerp(mineral,float3(.67,.544,.396),salt*.69);
 mineral*=.43+sediment*1.07+grit*.39;
 float patina=hz.n(ridgeUV*float2(1.83,.13)+.29*splitNoise);
 float stain=smoothstep(.59,.86,patina+.09*sediment);
 mineral*=1.-stain*(.32+rain*.22);
 float3 underlying=lerp(pigment,mineral,.65);
 pigment=underlying*(.43+.64*saturate(pigment.r*1.91))*(1.-(.71*darkJoint+.42*flake)*mineralFade);
 float3 relief=float3(oxide-.5,splitNoise-.5,sediment-.5+flake);
 normalWS=normalize(N+relief*.37*mineralFade);
 rough=lerp(.92,.43,rain*(.67+.33*stain));
}
