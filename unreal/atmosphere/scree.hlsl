// Cliff colour sampled only in map space becomes a vertical smear on
// near-vertical slopes. Break it into stone and ledges using all three
// projected coordinates. Preserve the survey's large-scale snow line.
[branch] if(steep>.032&&distanceM<7400.){
 float3 stoneP=p*float3(.00071,.00071,.00128);
 float2 beds=air.volumeAt(Vapour,VapourSampler,stoneP);
 float2 cleft=air.volumeAt(Vapour,VapourSampler,stoneP*3.41+.05*beds.x);
 float outcrop=saturate(.19+1.42*beds.x-.93*cleft.y);
 float breaks=smoothstep(.043,.274,steep)*(1.-smoothstep(3700.,7400.,distanceM));
 float flake=1.-smoothstep(3.,13.,footprint);
 float vein=abs(beds.x+.27*(cleft.x-.5)-.48);
 float fissureMask=1.-smoothstep(.006,.052,vein);
 float3 stoneTint=float3(.18,.147,.115)*(.65+.65*outcrop);
 if(layer==37){
  float cold=saturate((reliefColour.b-.22)*4.75);
  float catchment=(.51-beds.x)*.72+.22*(cleft.y-.5)+.8*(N.z-.61);
  float ice=smoothstep(.43,.74,cold+catchment);
  stoneTint=lerp(stoneTint.bgr*.72,float3(.72,.805,.88),ice);
 }
 reliefColour=lerp(reliefColour,stoneTint,breaks*(.31+.23*flake));
 shadow*=1.+breaks*((outcrop-.46)*.42-(.12+.21*flake)*fissureMask);
 float3 edgeAxis=normalize(float3(N.y,-N.x,.001));
 bump+=breaks*flake*(edgeAxis*(cleft.x-.5)*.71+float3(0.,0.,(cleft.y-.5)*.51));
}
