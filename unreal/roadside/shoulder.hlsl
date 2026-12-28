// Derivatives outside varying branches. All new maps share Tarmac's wrapping
// sampler. Project the height field through the actual bank and road frames.
float3 rsDx=ddx(rel)*.01,rsDy=ddy(rel)*.01;
float2 rsUV=float2(Surface.y,Paint.b*8.);
float2 rsU=ddx(rsUV),rsV=ddy(rsUV);
float rsFade=1.-smoothstep(.012,.062,footprint);
[branch] if(layer==27){
 // Rolled sections. Fold by fold, the sky sits above a dark road reflection.
 float2 beam=float2(rsUV.x,rsUV.y*.25);
 float film=hz.fb(beam*float2(.53,2.1));
 float oxide=smoothstep(.56,.8,hz.n(beam*float2(2.5,9.))*.48+film*.52);
 float joint=abs(frac(beam.x*.125-.016)-.5)*8.;
 float overlap=1.-smoothstep(.004,.011+footprint,joint);
 float zinc=hz.n(beam*95.)-.5;
 float pits=hz.n(beam*float2(28.,142.))-.5;
 float streaks=hz.n(beam*float2(89.,4.))-.5;
 float damp=saturate(oxide+.29*streaks*rsFade);
 float gleam=smoothstep(-.13,.32,reflect(-v,N).z);
 float3 coat=lerp(float3(.218,.253,.27),float3(.497,.551,.576),gleam);
 float soiling=.71+.39*film+(.16*zinc+.12*pits)*rsFade;
 pigment=lerp(coat,float3(.241,.145,.089),damp*.74)*soiling*Paint.r;
 pigment*=1.-.54*overlap*rsFade;
 normalWS=normalize(N+rsFade*float3(.021*zinc,.025*pits,.041*streaks));
 rough=lerp(.43,.79,damp)-rain*.21;
 extra+=litSky*gleam*.15*(1.-damp);
 wet*=.64;
}
[branch] if(layer==28||layer==29||layer==31){
 bool wall=layer==31,kerb=layer==29;
 float2 sets=wall?float2(.5,-.5):kerb?float2(.5,.71):float2(.5,.5);
 float2 tc=rsUV*sets+(kerb?float2(.041,.618):float2(.0,.0));
 float2 gx=rsU*sets,gy=rsV*sets;
 float3 diffuse;
 float2 micro,finishRG;
 [branch] if(wall){
  diffuse=Texture2DSampleGrad(BondBase,PitchBaseSampler,tc,gx,gy).rgb;
  micro=Texture2DSampleGrad(BondRelief,PitchBaseSampler,tc,gx,gy).rg*2.-1.;
  finishRG=Texture2DSampleGrad(BondFinish,PitchBaseSampler,tc,gx,gy).rg;
  diffuse*=lerp(float3(2.06,2.12,2.17),float3(2.54,2.04,1.68),Paint.g);
 }else{
  diffuse=Texture2DSampleGrad(WalkBase,PitchBaseSampler,tc,gx,gy).rgb;
  micro=Texture2DSampleGrad(WalkRelief,PitchBaseSampler,tc,gx,gy).rg*2.-1.;
  finishRG=Texture2DSampleGrad(WalkFinish,PitchBaseSampler,tc,gx,gy).rg;
  diffuse*=kerb?float3(1.29,1.35,1.42):lerp(float3(1.04,1.105,1.21),float3(1.32,.91,.78),Paint.g);
 }
 float stain=hz.fb(p.xy*.48+p.z*.31);
 float indent=1.-smoothstep(.002,.008+footprint,abs(frac(rsUV.x+.5)-.5));
 float joint=kerb?indent*rsFade:0.;
 float channel=kerb&&Paint.g>.1?1.-smoothstep(.013,.176,.354-rsUV.y):0.;
 float seep=1.-smoothstep(.01,.24,rsUV.y);
 float shade=Paint.r*(.62+.38*finishRG.r)*(.79+.42*stain);
 shade*=1.-.49*joint-.62*channel;
 shade*=1.-(wall?.47:.25)*seep;
 pigment=diffuse*shade;
 rough=clamp(finishRG.g*(1.-rain*(.46+.19*channel)),.23,.92);
 float3 along=rsDx*rsV.y-rsDy*rsU.y;
 float3 vertical=rsDy*rsU.x-rsDx*rsV.x;
 float hand=sign(rsU.x*rsV.y-rsV.x*rsU.y);
 along*=hand*rsqrt(max(1.e-18,dot(along,along)));
 vertical*=hand*rsqrt(max(1.e-18,dot(vertical,vertical)));
 float3 ridges=micro.x*along+micro.y*vertical*(wall?-1.:1.);
 normalWS=normalize(N+.85*ridges*(1.-smoothstep(.04,.14,footprint)));
 extra+=litSky*rain*(.013+.075*channel)*pow(1.-saturate(dot(v,normalWS)),3.);
}
[branch] if(layer==33){
 float2 cell=frac(p.xy*18.)-.5;
 float stamp=(1.-smoothstep(.206,.32,length(cell)))*rsFade;
 float3 bump=float3(cell*stamp,0.);
 normalWS=normalize(N+1.45*bump);
 pigment*=.69+.21*stamp+.20*hz.n(p.xy*5.);
 rough=.64-.31*rain;
}
[branch] if((layer==2||layer==14)&&distanceM<173.){
 // Crossing runs of bedding. Blend three world projections instead of
 // snapping the projection when a cut turns through a hairpin.
 float3 weights=pow(abs(N),4.);
 weights/=max(.0001,dot(weights,float3(1.,1.,1.)));
 float3 stoneRGB=0.,stoneBump=0.;
 float2 stoneMask=0.;
 [unroll] for(int face=0;face<3;++face){
  float3 ax=face==0?float3(0,1,0):float3(1,0,0);
  float3 ay=face==2?float3(0,1,0):float3(0,0,-1);
  float rate=layer==14?.218:.31;
  float3 axisU=ax*rate+ay*.032;
  float3 axisV=ay*rate-ax*.018;
  float2 tc=float2(dot(p,axisU),dot(p,axisV));
  float2 gx=float2(dot(rsDx,axisU),dot(rsDx,axisV));
  float2 gy=float2(dot(rsDy,axisU),dot(rsDy,axisV));
  stoneRGB+=Texture2DSampleGrad(BluffBase,PitchBaseSampler,tc,gx,gy).rgb*weights[face];
  float2 tilt=Texture2DSampleGrad(BluffRelief,PitchBaseSampler,tc,gx,gy).rg*2.-1.;
  stoneBump+=(ax*tilt.x+ay*tilt.y)*weights[face];
  stoneMask+=Texture2DSampleGrad(BluffFinish,PitchBaseSampler,tc,gx,gy).rg*weights[face];
 }
 float facing=1.-smoothstep(69.,171.,distanceM);
 float3 rockTint=layer==14?float3(1.14,1.26,1.39):float3(.99,1.07,1.24);
 float3 under=lerp(float3(.61,.61,.61),1.42*sqrt(max(.001,pigment)),.67);
 float3 strata=stoneRGB*rockTint*(.52+.75*stoneMask.r)*under;
 pigment=lerp(pigment,strata,(layer==14?.68:.63)*facing);
 normalWS=normalize(normalWS+facing*(stoneBump-N*dot(N,stoneBump))*.96);
 rough=lerp(rough,stoneMask.g*(1.-rain*.41),.72*facing);
}
[branch] if((layer==32||layer==6||layer==5)&&distanceM<92.){
 float2 tc=uv/2.64,gx=dxRoad/2.64,gy=dyRoad/2.64;
 float3 vegetation=Texture2DSampleGrad(TurfBase,PitchBaseSampler,tc,gx,gy).rgb;
 float2 comb=Texture2DSampleGrad(TurfRelief,PitchBaseSampler,tc,gx,gy).rg*2.-1.;
 float2 blade=Texture2DSampleGrad(TurfFinish,PitchBaseSampler,tc,gx,gy).rg;
 float cover=hz.fb(uv*.61);
 float opacity=1.-smoothstep(38.,90.,distanceM);
 float dryness=layer==32?Paint.g:saturate((pigment.r-pigment.g)*4.+.43);
 float3 family=lerp(float3(1.12,2.36,2.23),float3(1.97,1.74,1.23),dryness);
 float3 straw=vegetation*family*(.68+.82*cover)*(.72+.28*blade.r);
 if(layer==32){
  float fringe=smoothstep(.025,.24,rsUV.y+.16*(hz.n(uv*9.)-.56));
  float fleck=hz.n(uv*4.1);
  float3 stones=Texture2DSampleGrad(GritBase,PitchBaseSampler,uv/2.48,dxRoad/2.48,dyRoad/2.48).rgb;
  pigment=lerp(stones*.79,straw,fringe*(1.-dryness*.58)*smoothstep(.1,.65,cover+fleck*.43));
  rough=lerp(.88,blade.g,.54)-.31*rain;
 }else{
  pigment=lerp(pigment,straw,opacity*.48*smoothstep(.41,.91,N.z));
 }
 normalWS=normalize(N+float3(comb,0.)*.79*opacity);
}else if(layer==32){pigment=float3(.197,.147,.078);}
