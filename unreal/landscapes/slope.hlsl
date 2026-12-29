// Shared normal field fitted to the height samples. Keep actual ortho colour
// at distance, with slope and climate determining exposed stone and scrub.
[branch] if(layer==36||layer==37){
 float2 gradient=float2((Surface.x-layer)/.41,Surface.y);
 N=normalize(float3(gradient,sqrt(max(.0003,1.-dot(gradient,gradient)))));
 float steep=1.-N.z;
 float habitat=hz.fb(p.xy*.013+p.z*.002);
 float weathering=hz.fb(float2(dot(p.xy,float2(.025,.043)),p.z*.061)+43.);
 float meadow=saturate((pigment.g-pigment.r)*5.+.4);
 float exposed=smoothstep(.05,.46,steep+(habitat-.5)*.27+(weathering-.5)*.13);
 float3 turf=lerp(float3(.215,.174,.097),float3(.071,.125,.047),saturate(meadow*.64+habitat*.53));
 float3 mineral=lerp(float3(.148,.115,.094),float3(.33,.27,.221),weathering);
 if(layer==37)mineral=lerp(mineral,mineral.bgr,.38);
 float3 base=lerp(turf,mineral,exposed);
 float3 reliefColour=lerp(max(pigment,float3(.018,.023,.016)),base,.13+.25*exposed);
 float shelves=hz.n(float2(.017*(p.x-p.y),p.z*.24+.005*p.x));
 float shadow=lerp(.82,1.17,habitat)*lerp(1.,.68+.6*shelves,exposed);
 float3 bump=0.;
 // Longer rock joints survive at the distances where individual stones
 // disappear. Warp the exposed beds only, leaving survey coordinates intact.
 [branch] if(steep>.018&&distanceM<4100.){
  float2 profile=float2(dot(p.xy,float2(.81,.59)),p.z+dot(p.xy,float2(.085,-.05)));
  float2 warped=profile+float2(13.*weathering,7.*habitat);
  float2 delta=float2(max(.0001,.031*footprint),0.);
  float2 tc=warped*float2(.022,.033);
  float3 face=Texture2DSampleGrad(BluffBase,PitchBaseSampler,tc,delta,delta.yx).rgb;
  float2 ridges=Texture2DSampleGrad(BluffRelief,PitchBaseSampler,tc,delta,delta.yx).rg*2.-1.;
  float fissure=hz.fb(warped*float2(.172,.027));
  float breaks=smoothstep(.025,.22,steep)*(1.-smoothstep(2000.,4100.,distanceM));
  float crags=saturate(.16+1.64*face.g+1.31*(fissure-.45));
  float snow=layer==37?saturate((pigment.b-.27)*3.):0.;
  float3 tint=lerp(float3(.8,.75,.68),float3(.88,.935,1.),snow);
  float glaze=saturate(.52+.45*(1.-N.z)+.21*weathering);
  reliefColour=lerp(reliefColour,reliefColour*tint*(.58+.97*crags),breaks*glaze);
  float3 crossSlope=normalize(float3(N.y,-N.x,.001));
  bump+=(crossSlope*ridges.x+float3(0.,0.,ridges.y))*.43*breaks;
  shadow*=lerp(1.,.69+.54*crags+.12*fissure,breaks);
 }
 [branch] if(distanceM<1950.){
  // Coarse strata run horizontally across the slope. The survey guides
  // tint and slope even beyond the mip range of individual rock faces.
  float2 uvLarge=float2(.73*p.x-.68*p.y,.31*(p.x+p.y)+p.z*1.47)*.017;
  float2 lodGrad=float2(.017*footprint,0.);
  float3 wide=Texture2DSampleGrad(FellBase,PitchBaseSampler,uvLarge,lodGrad,lodGrad.yx).rgb;
  float mask=Texture2DSampleGrad(FellFinish,PitchBaseSampler,uvLarge,lodGrad,lodGrad.yx).r;
  float gain=dot(wide,float3(.36,.55,.09));
  float blend=(1.-smoothstep(875.,1950.,distanceM))*(.32+.6*exposed);
  shadow*=lerp(1.,clamp(.68+2.85*gain,.59,1.68)*(.7+.3*mask),blend);
 }
 [branch] if(distanceM<360.){
  float3 weights=pow(abs(N),4.);
  weights/=max(.0001,dot(weights,float3(1.,1.,1.)));
  float3 faceRGB=0.,localBump=0.;
  float occlusion=0.;
  [unroll] for(int face=0;face<3;face++){
   float2 plane=face==0?p.yz:face==1?p.xz:p.xy;
   float2 st=plane*.133+float2(.21,.57)*face;
   float2 gx=float2(max(.00005,footprint*.133),0.);
   float2 tilt=Texture2DSampleGrad(FellRelief,PitchBaseSampler,st,gx,gx.yx).rg*2.-1.;
   faceRGB+=weights[face]*Texture2DSampleGrad(FellBase,PitchBaseSampler,st,gx,gx.yx).rgb;
   occlusion+=weights[face]*Texture2DSampleGrad(FellFinish,PitchBaseSampler,st,gx,gx.yx).r;
   localBump+=weights[face]*(face==0?float3(0.,tilt):face==1?float3(tilt.x,0.,tilt.y):float3(tilt,0.));
  }
  float3 grass=Texture2DSampleGrad(TurfBase,PitchBaseSampler,uv*.188,dxRoad*.188,dyRoad*.188).rgb;
  float2 blade=Texture2DSampleGrad(TurfRelief,PitchBaseSampler,uv*.188,dxRoad*.188,dyRoad*.188).rg*2.-1.;
  float local=1.-smoothstep(128.,360.,distanceM);
  float3 rock=faceRGB*float3(1.26,1.41,1.64)*(.7+.3*occlusion);
  reliefColour=lerp(reliefColour,lerp(lerp(turf,grass,.48),rock,exposed),local*.54);
  bump+=lerp(float3(blade,0.)*.24,localBump*.43,exposed)*local;
 }
 normalWS=normalize(N+bump-N*dot(bump,N));
 pigment=reliefColour*shadow;
 rough=.93-.18*wet;
}
