// Tarmac. All distances here are metres. Compute gradients before divergent
// branches, from translated positions, so distant paint and aggregate get mips.
float2 dxRoad=ddx(rel.xy)*.01,dyRoad=ddy(rel.xy)*.01;
float sidePixel=clamp(fwidth(Surface.y),.001,.20);
bool deck=Surface.x>=63.5;
bool stripe=layer==7||layer==25||layer==26;
bool verge=layer==24;
[branch] if(deck||stripe||verge){
 float lane=Surface.y,offset=abs(lane);
 float station=Surface.x-64.;
 float gravel=deck?step(.5,Paint.b):0.;
 float urban=deck?step(.5,Paint.g):0.;
 float highway=deck?step(.5,Paint.r):0.;
 float widthAA=min(.10,footprint);
 float closeFade=1.-smoothstep(.014,.095,footprint);
 float2 flat=uv;
 float district=hz.fb(flat*.036);
 float washes=hz.fb(flat*.59+float2(53.,31.));
 float scatter=hz.n(flat*11.3);
 float patina=saturate(.56*district+.34*washes+.10*scatter);
 float age=smoothstep(.27,.69,patina+.045*urban-.085*highway);
 float tracks=1.-smoothstep(.055,.45+sidePixel,abs(abs(offset-1.89)-.78)+.062*(washes-.5));
 float gutter=smoothstep(3.32,3.97,offset+.21*(washes-.5));
 float gritMask=max(gravel,verge?1.:0.);
 float3 paving=0.;
 float2 slopes=0.;
 float cavity=1.;
 float binder=.8;
 [branch] if(gritMask<.999){
  // Stochastic triangular tiling. Each lattice vertex owns an independent
  // origin in the same scan. Blend complete, co-registered material samples.
  // Barycentric weights go to zero on triangle edges, including the diagonal.
  float2 grid=float2(flat.x-flat.y*.57735027,flat.y*1.15470054)/4.35;
  float2 cell=floor(grid),q=frac(grid);
  float flip=step(1.,q.x+q.y);
  float3 weights=abs(float3(1.-q.x-q.y,q.x-flip,q.y-flip));
  weights*=weights;
  weights/=dot(weights,float3(1.,1.,1.));
  float2 origin[3]={cell+flip,cell+float2(1.-flip,flip),cell+float2(flip,1.-flip)};
  float3 broken=0.;
  float2 brokenSlope=0.,brokenFinish=0.;
  [unroll] for(int sampleIndex=0;sampleIndex<3;++sampleIndex){
   float2 seed=hz.pair(fmod(origin[sampleIndex],4096.));
   float angle=seed.y*6.2831853;
   float2 axis=float2(cos(angle),sin(angle));
   float2x2 spin=float2x2(axis.x,-axis.y,axis.y,axis.x);
   float scale=(.93+.14*seed.x)/3.;
   float2 tc=mul(spin,flat)*scale+seed;
   float2 gx=mul(spin,dxRoad)*scale,gy=mul(spin,dyRoad)*scale;
   float w=weights[sampleIndex];
   broken+=w*Texture2DSampleGrad(PitchBase,PitchBaseSampler,tc,gx,gy).rgb;
   brokenSlope+=w*mul(Texture2DSampleGrad(PitchRelief,PitchReliefSampler,tc,gx,gy).rg*2.-1.,spin);
   brokenFinish+=w*Texture2DSampleGrad(PitchFinish,PitchFinishSampler,tc,gx,gy).rg;
  }
  // Second scan is a finer, faded surface. Match average reflectance before
  // mixing and preserve the actual relative colour of the different stones.
  float2x2 turn=float2x2(.8,.6,-.6,.8);
  float2 tc2=mul(turn,flat)/4.04;
  float2 gx2=mul(turn,dxRoad)/4.04,gy2=mul(turn,dyRoad)/4.04;
  float3 fineMat=Texture2DSampleGrad(ChipBase,ChipBaseSampler,tc2,gx2,gy2).rgb;
  float2 fineSlope=mul(Texture2DSampleGrad(ChipRelief,ChipReliefSampler,tc2,gx2,gy2).rg*2.-1.,turn);
  float2 fineFinish=Texture2DSampleGrad(ChipFinish,ChipFinishSampler,tc2,gx2,gy2).rg;
  float mixRoad=.21+.7*age;
  float3 stone=lerp(fineMat*float3(.445,.527,.585),broken*float3(.81,.91,1.04),mixRoad);
  slopes=lerp(fineSlope,brokenSlope,mixRoad);
  float2 finish=lerp(fineFinish,brokenFinish,mixRoad);
  cavity=finish.r;
  float mottling=.79+.37*district+.31*(washes-.5)+.18*(scatter-.5)*closeFade;
  float polish=tracks*(.09+.115*age);
  paving=stone*mottling*(.63+.47*cavity)*(1.-polish+.08*gutter);
  binder=clamp(finish.g-.085-.115*tracks+.075*(washes-.5),.48,.94);
  // Roll-off at the sides, dust on the paint and coarse road cut.
  gritMask=max(gritMask,smoothstep(3.62,4.02,offset+.13*(scatter-.5)+.16*(washes-.5)+.2*(.85-cavity)));
 }
 [branch] if(gritMask>0.){
  float2 gc=flat/2.48;
  float3 dirt=Texture2DSampleGrad(GritBase,GritBaseSampler,gc,dxRoad/2.48,dyRoad/2.48).rgb;
  float2 gritSlope=Texture2DSampleGrad(GritRelief,GritReliefSampler,gc,dxRoad/2.48,dyRoad/2.48).rg*2.-1.;
  float2 gritFinish=Texture2DSampleGrad(GritFinish,GritFinishSampler,gc,dxRoad/2.48,dyRoad/2.48).rg;
  dirt=lerp(dot(dirt,float3(.29,.6,.11)).xxx,dirt,.47+.17*district);
  paving=lerp(paving,dirt*(.70+.53*patina)*(.55+.48*gritFinish.r)*(1.-tracks*.21),gritMask);
  slopes=lerp(slopes,gritSlope*.8,gritMask);
  cavity=lerp(cavity,gritFinish.r,gritMask);
  binder=lerp(binder,gritFinish.g,gritMask);
 }
 [branch] if(deck&&gravel<.5){
  // Edge of a resurfaced lane and intermittent bitumen-filled joints.
  float ripple=.14*(washes-.5)+.026*(scatter-.5)*closeFade;
  float joint=abs(lane+.104+ripple*.39);
  float joinMask=(1.-smoothstep(.008,.026+sidePixel,joint))*smoothstep(.24,.53,district);
  float stripeR=abs(lane-(-2.89+.29*district)+ripple);
  float seal=(1.-smoothstep(.011,.025+sidePixel,stripeR))*smoothstep(.51,.64,district+.18*washes);
  float texel=clamp(widthAA,.0015,.065);
  float nearDetail=1.-smoothstep(19.,47.,distanceM);
  // Deterministic repair jobs within a window. Never straddle the station wrap.
  float2 rnd=hz.pair(float2(floor(station/32.),8.));
  float jobS=fmod(station,32.)-6.-19.*rnd.x;
  float jobY=lane-(rnd.y>.5?1.:-1.)*(1.18+1.32*frac(19.*rnd.y));
  float2 delta=abs(float2(jobS+.085*jobY,jobY))-
                float2(.72+2.35*frac(rnd.y*13.),.37+.57*frac(5.*rnd.x));
  float sdf=max(delta.x,delta.y)+ripple*.32;
  float activeJob=step(highway*.37+.16,rnd.y);
  float repair=activeJob*(1.-smoothstep(-texel,texel,sdf));
  float bead=activeJob*(1.-smoothstep(.01,.029+texel,abs(sdf)));
  float tar=saturate(joinMask+seal+bead*nearDetail);
  paving*=1.-(.21+.21*rnd.x)*repair;
  paving=lerp(paving,float3(.023,.022,.021)*(.74+.48*washes),tar*.79);
  binder=lerp(binder,.44,tar);
  slopes*=1.-.44*repair-.31*tar;
  // Flush street hardware in towns. Use road coordinates, so no extra mesh
  // can float over a gradient, obstruct a rider or intersect a hairpin.
  [branch] if(urban+highway>.5&&nearDetail>0.){
   float2 ctl=hz.pair(float2(floor(station/64.),23.));
   float2 lid=float2(fmod(station,64.)-5.-50.*ctl.x,lane-(ctl.y>.52?2.:-2.9));
   float radial=length(lid);
   float cover=(1.-smoothstep(.331-texel,.34+texel,radial))*nearDetail;
   float groove=1.-smoothstep(.008,.014+texel,abs(radial-.295));
   float2 hatch=abs(frac(mul(float2x2(.8,-.6,.6,.8),lid)*19.)-.5);
   float relief=(1.-smoothstep(.21,.37,max(hatch.x,hatch.y)))*closeFade;
   float rim=1.-smoothstep(.006,.012+texel,abs(radial-.314));
   float keyhole=1.-smoothstep(.011,.018+texel,length(abs(lid)-float2(.216,0.)));
   float iron=(.065+.051*relief+.105*rim)*(1.-.85*max(keyhole,groove));
   float2 grate=float2(abs(fmod(station,32.)-2.6)-.334,abs(offset-3.232)-.18);
   float drain=(1.-smoothstep(-texel,texel,max(grate.x,grate.y)))*nearDetail;
   float slits=(1.-smoothstep(.21,.34,abs(frac(station*17.)-.5)))*step(max(grate.x,grate.y),-.031)*closeFade;
   paving=lerp(paving,iron*float3(1.,.95,.85),cover);
   paving=lerp(paving,float3(.074,.069,.064)*(1.-.95*slits),drain);
   binder=lerp(binder,.43,max(drain,cover));
   slopes*=1.-.72*max(drain,cover);
  }
 }
 [branch] if(stripe){
  // The exposed stone is the identical sample under the marking. Wear is
  // strongest on the edges, and resolves to coverage at riding distance.
  float border=layer==25?.065-abs(offset-3.595):layer==26?.063-offset:1.;
  float edgeLoss=1.-smoothstep(.002,.013+sidePixel,border);
  float fleck=hz.n(flat*43.)-.5;
  float scuff=clamp(.51*washes+.27*scatter+.22*(1.-cavity)+.31*fleck*closeFade+.20*edgeLoss,.0,1.);
  float coverage=(1.-smoothstep(.58,.743,scuff))*(1.-.58*edgeLoss*closeFade);
  float chalk=.695+.193*cavity+.109*(washes-.5)+.136*fleck*closeFade;
  paving=lerp(paving,pigment*chalk,coverage);
  binder=lerp(binder,.585,coverage);
  slopes*=1.-.47*coverage;
 }
 // Aggregate bumps are in the projection basis. Preserve the mesh's original
 // grade and crossfall. Use the same filtered slopes through transitions.
 float film=rain*(1.-gritMask*.83);
 float wetness=saturate(.49*district+.34*washes+.17*scatter+.095*tracks+.14*gutter-.32*gritMask);
 float puddle=film*smoothstep(.565,.657,wetness)*smoothstep(.73,.98,N.z);
 float2 slopeWS=slopes*(.8-.34*film)*(1.-.94*puddle);
 normalWS=normalize(N+float3(slopeWS,0.));
 rough=lerp(lerp(binder,max(.23,binder*.52-.075),film),.115,puddle);
 float fresnel=pow(1.-saturate(dot(v,normalWS)),4.);
 float3 cloud=lerp(float3(.13,.16,.20),float3(.32,.39,.46),saturate(1.-v.z));
 extra+=cloud*(.085*film+.48*puddle)*(.16+.84*fresnel);
 pigment=paving*(1.-film*.12-.13*puddle);
}
[branch] if(layer==5){
 float pavingNoise=hz.fb(uv*.53);
 pigment*=.56+.77*pavingNoise+.19*(hz.n(uv*7.1)-.5);
 rough=lerp(.81,.32,rain);
}
