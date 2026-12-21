// Metre-space material synthesis. The lighting model and shadow maps are Unreal's.
float3 p=PositionCm.xyz*.01;
float3 v=normalize(EyeRay.xyz);
float3 l=normalize(SunVector.xyz);
// Projected coordinates can be tens of km from the origin. Keep derivatives
// camera-relative so adjacent pixels retain sub-millimetre differences.
float3 rel=GetTranslatedWorldPosition(Parameters);
float3 N=cross(ddx(rel),ddy(rel));
if(abs(Surface.x-9.)<.1)N=Parameters.TangentToWorld[2];
N=dot(N,N)>1.e-15?normalize(N):float3(0,0,1);
N*=dot(N,v)<0?-1.:1.;
float3 pigment=Paint.rgb;
int layer=(int)round(Surface.x);
float distanceM=RangeCm*.01;
float rain=saturate(Climate.y-1.),mist=saturate(1.-abs(Climate.y-1.));
float gold=saturate(1.-abs(Climate.x-1.)),blue=saturate(Climate.x-1.);
float3 litSky=lerp(float3(.41,.5,.63),float3(.39,.37,.425),gold);
litSky=lerp(litSky,float3(.165,.213,.38),blue);
float3 extra=float3(0.,0.,0.);
float2 uv=p.xy;
float detail=1.-smoothstep(4.,37.,distanceM);
float footprint=max(length(ddx(rel)),length(ddy(rel)))*.01;
float grainVisibility=1.-smoothstep(.004,.016,footprint);
float3 normalWS=N;
float rough=.82;
float wet=rain;
[branch] if(layer==1 || layer==5 || layer==7){
 float2 st=uv*.85;
 float patch=hz.fb(st*.62);
 float fine=hz.n(st*8.4);
 float2 flecks=hz.pair(floor(uv*82.));
 float grit=(.54*flecks.x+.46*flecks.y-.5)*detail*grainVisibility;
 float tire=1.-smoothstep(.09,.37,abs(abs(abs(Surface.y)-1.92)-.73));
 float edge=smoothstep(3.2,3.94,abs(Surface.y));
 float band=abs(frac(dot(st,float2(.087,.122))+.24*hz.n(st*1.2)+.03*hz.n(st*9.))-.5);
 float fracture=(1.-smoothstep(.0001,.004+.002*detail,band))*smoothstep(.46,.75,patch);
 float3 tar=lerp(float3(.062,.073,.089),float3(.153,.166,.173),patch);
 tar*=1.+.16*(fine-.5)+.76*grit-.102*tire-.62*fracture;
 tar=lerp(tar,float3(.27,.227,.175),edge*saturate(.6*patch+grit));
 rough=lerp(.81,.32,rain);
 if(layer==1)pigment=tar;
 if(layer==7){
  float missing=smoothstep(.59,.78,hz.n(uv*6.)*.36+fine*.28+.36*flecks.y);
  pigment=lerp(pigment*(.8+.35*grit),tar,missing*detail);
  rough=.64-rain*.35;
 }
 if(layer==5)pigment*=.56+.77*patch+grit+.19*(fine-.5);
 if(layer!=5){
  normalWS=normalize(float3(0,0,1)+float3((flecks-.5)*.115*detail*grainVisibility,0));
  float puddle=rain*smoothstep(.54,.77,patch+.12*(fine-.5));
  rough=lerp(rough,.14,puddle);
  extra+=float3(.135,.156,.194)*puddle*pow(1.-saturate(dot(v,normalWS)),4.);
 }
}
[branch] if(layer==2 || layer==6){
 // Oblique sediment beds and mineral veins continue across adjacent rock faces.
 float2 s=float2(p.x*.72+p.y*.69+p.z*.165,p.z*.87+p.x*.054-p.y*.105);
 if(layer==6)s=uv*.21+p.z*.036;
 float bend=hz.fb(s*.48);
 float grains=hz.fb(s*3.9+float2(1.66*bend,bend));
 float band=s.y*1.8+.81*bend+.15*grains;
 float split=abs(frac(band)-.5);
 float shelf=1.-smoothstep(.008,.084,split);
 float stone=hz.fb(s*float2(.95,3.2)+bend);
 float veining=smoothstep(.62,.83,grains)*smoothstep(.44,.69,bend);
 float freckles=(hz.n(s*43.)-.5)*(1.-smoothstep(.01,.035,footprint));
 float variation=.64*stone+.36*grains;
 float3 rock=lerp(float3(.112,.097,.095),float3(.576,.415,.292),variation);
 rock=lerp(rock,float3(.53,.464,.395),.38*bend+.33*veining);
 rock*=.19+1.39*variation-.39*shelf+.29*freckles*detail;
 if(layer==2){
  pigment=lerp(rock,pigment,.23)*(.35+.58*saturate(pigment.r*2.4));
  normalWS=normalize(N+float3(.14*(grains-.5),.25*(variation-.5),.21*(stone-.5)+.21*shelf));
 }else{
  // Smooth biome transitions across the low-resolution land-cover grid.
  float scrub=hz.fb(uv*.017+2.7*bend);
  float canopy=smoothstep(.33,.69,scrub+.44*(grains-.5)+.21*(stone-.5));
  float3 bush=lerp(float3(.193,.152,.081),float3(.042,.084,.038),canopy);
  bush*=.47+.94*variation;
  float crag=smoothstep(.118,.38,1.-abs(N.z)+.33*(bend-.5));
  float3 slope=lerp(bush,rock*.62,crag);
  float beach=1.-smoothstep(1.,8.,p.z+2.*bend);
  pigment=lerp(slope,pigment,.065);
  pigment=lerp(pigment,rock*1.23,beach);
 }
}
[branch] if(layer==3){
 float leaf=hz.n(uv*19.+p.z*13.);
 pigment*=.64+.76*leaf;
 extra+=pigment*.31*saturate(dot(-l,N));
 rough=.68;
}
[branch] if(layer==4){
 float2 drift=float2(Seconds*.54,-Seconds*.27);
 float2 q=uv*float2(.53,1.2);
 float swell=hz.fb(q*.19+drift*.3);
 float r1=hz.fb(q*1.1+drift+2.6*swell)-.5;
 float r2=hz.fb(q.yx*2.6-drift*.86+1.77*r1)-.5;
 float amp=(1.+rain*.48)*lerp(.65,.22,smoothstep(15.,1250.,distanceM));
 normalWS=normalize(float3(r1*amp,r2*amp,1.));
 float3 ray=reflect(-v,normalWS);
 float f=.044+.79*pow(1.-saturate(dot(normalWS,v)),4.);
 float glitter=pow(saturate(dot(l,ray)),235.);
 float3 water=lerp(pigment*float3(.35,.99,1.22),float3(.008,.127,.185),.16);
 float foam=smoothstep(.21,.63,pigment.r);
 float3 clouds=lerp(float3(.22,.45,.63),float3(.77,.404,.164),gold);
 clouds=lerp(clouds,float3(.105,.14,.21),blue);
 float3 base=lerp(water*(.83+.37*swell),clouds,f*(.71+.8*r1));
 base+=glitter*lerp(float3(1.55,1.58,1.71),float3(2.3,1.17,.43),gold)*(1.-rain);
 float crest=smoothstep(.77,.92,swell+.36*r1+.2*r2)*(.32+.52*rain);
 extra=lerp(base,float3(.71,.848,.831),saturate(foam*(.7+.56*r2)+crest));
 pigment=water*.11;
 rough=.24;wet=0;
}
float cloudShade=hz.n(uv*.0021+float2(Seconds*.009,0.));
pigment*=1.-.17*smoothstep(.52,.81,cloudShade);
pigment*=1.-.31*wet;
float3 ambient=litSky*(.7+.32*saturate(N.z))*pigment;
float3 haze=lerp(float3(.62,.76,.895),float3(1.,.603,.372),gold);
haze=lerp(haze,float3(.245,.163,.217),blue);
haze=lerp(haze,float3(.28,.335,.38),rain);
float strength=.00022+.00245*rain+.0061*mist;
float fog=min(.989,1.-exp(-strength*max(0.,distanceM-6.)));
GlowRGB=lerp(ambient+extra,haze,fog);
Rough=rough;
BumpWS=normalWS;
return pigment*(1.-fog);
