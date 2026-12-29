// Use the face slope for the tile courses. Fade fine seams before they alias.
[branch] if(layer>=52&&layer<=58){
 float2 across=normalize(float2(-N.y,N.x)+.00001);
 float2 roofUV=float2(dot(p.xy,across),p.z/max(.17,length(N.xy)));
 float2 wallUV=float2(roofUV.x,p.z);
 float micro=1.-smoothstep(.018,.124,footprint);
 float damp=hz.n(p.xy*.59+p.z*.3);
 float ageing=hz.n(wallUV*float2(.65,2.9));
 float surfaceWear=.87+.22*damp+.08*(ageing-.5);
 if(layer==52||layer==54){
  float2 course=roofUV*(layer==52?float2(4.2,3.3):float2(3.15,4.6));
  course.x+=.5*fmod(abs(floor(course.y)),2.);
  float2 seam=frac(course);
  float glaze=hz.n(floor(course)+.23);
  float roll=layer==52?cos(6.283185*seam.x):0.;
  float join=smoothstep(0.,.09,seam.x)*smoothstep(.018,.12,seam.y);
  float tile=(.77+.34*glaze+.124*roll)*(.68+.32*join);
  pigment*=surfaceWear*lerp(.92,tile,micro);
  normalWS=normalize(N+.12*micro*float3(across,0.)*roll);
  rough=.68-.18*rain;
 }else if(layer==53||layer==56){
  float rib=cos(roofUV.x*56.);
  float edge=smoothstep(.43,.48,abs(frac(roofUV.x*1.8)-.5));
  pigment*=surfaceWear*(.96+.074*rib*(1.-smoothstep(.012,.042,footprint))-.19*edge*micro);
  rough=.49+.14*damp;
 }else if(layer==55){
  float straw=hz.n(roofUV*float2(51.,2.6));
  pigment*=surfaceWear*(.88+.42*micro*(straw-.5)+.09*ageing);
  rough=.94;
 }else if(layer==57){
  float2 bond=wallUV*float2(3.91,10.7);
  bond.x+=.5*fmod(abs(floor(bond.y)),2.);
  float2 edge=abs(frac(bond)-.5);
  float grout=smoothstep(.423,.49,max(edge.x,edge.y));
  float clay=.71+.52*hz.n(floor(bond)+.51);
  pigment=lerp(pigment,lerp(pigment*clay,float3(.50,.395,.31),grout*.7),micro)*surfaceWear;
 }else{
  float2 block=wallUV*float2(.95,2.62);
  block.x+=.5*fmod(abs(floor(block.y)),2.);
  float2 edge=abs(frac(block)-.5);
  pigment*=surfaceWear*(.94+.15*hz.n(floor(block))-.21*micro*smoothstep(.464,.499,max(edge.x,edge.y)));
 }
}
