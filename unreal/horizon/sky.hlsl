float3 d=normalize(-EyeRay.xyz),sun=normalize(SunVector.xyz);
float e=max(0.,d.z),cosA=saturate(dot(d,sun));
float sunset=saturate(1-abs(Climate.x-1.)),night=saturate(Climate.x-1.);
float storm=saturate(Climate.y-1.),mist=saturate(1.-abs(Climate.y-1.));
float3 zenith=lerp(float3(.023,.162,.403),float3(.045,.117,.242),sunset);
float3 horizon=lerp(float3(.72,.876,.99),float3(1.36,.59,.28),sunset);
zenith=lerp(zenith,float3(.006,.017,.062),night);
horizon=lerp(horizon,float3(.458,.148,.122),night);
float3 sky=lerp(zenith,horizon,exp(-e*5.7));
float3 warm=lerp(float3(1,.92,.75),float3(1.,.53,.165),sunset);
sky+=warm*(.3*pow(cosA,6)+.46*pow(cosA,95)+2.*pow(cosA,1400));
sky=lerp(sky,float3(.148,.213,.289)+.2*exp(-e*8.),storm*.87);
sky+=warm*13.*smoothstep(.99982,.99991,cosA)*(1.-storm);
if(e>.006){
 float2 p=d.xy/(e+.055);
 p=p*float2(.78,1.22)+float2(Seconds*.004,6.91);
 float t=hz.fb(p);
 float density=hz.fb(p*2.3+t*2.6)*.33+t*.72;
 float cloud=smoothstep(.47-.16*storm,.65-.11*storm,density)*smoothstep(.01,.12,e);
 // Integrate a shallow cloud volume along the view ray, denser towards its core.
 float trans=1.,scatter=0.;
 [unroll] for(int j=0;j<6;++j){
  float h=(j+.5)/6.;
  float2 slice=p+(h-.5)*d.xy*.22/(e+.15);
  float vapour=t*.53+hz.n(slice*2.6+t)*.24+hz.n(slice*5.4+t+float2(h*.39,0))*.23;
  float optical=saturate((vapour-.47+storm*.14-.36*(h-.5)*(h-.5))*4.8);
  float absorb=1.-exp(-optical*.85);
  scatter+=trans*absorb*(.48+.52*h);
  trans*=1.-absorb;
 }
 cloud=lerp(cloud,(1.-trans)*smoothstep(.015,.18,e),.66);
 float edge=1.-smoothstep(.43,.63,density);
 float3 shade=lerp(float3(.48,.58,.68),float3(.92,1.,1.08),edge);
 shade=lerp(shade,float3(.32,.21,.23)+warm*(.33+1.55*edge),sunset);
 shade*=(1.-.71*storm)*(1.-.78*night)*(.86+.34*scatter);
 shade+=warm*pow(cosA,21.)*.49*trans*(1.-storm);
 sky=lerp(sky,shade,cloud);
 float streak=hz.fb(p*float2(1.5,6.));
 sky+=.12*warm*smoothstep(.43,.73,streak)*(1.-cloud)*(1.-night);
}
return lerp(sky,float3(.55,.632,.67),mist*.88*exp(-e));
