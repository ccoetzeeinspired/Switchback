float3 d=normalize(-EyeRay.xyz),sun=normalize(SunVector.xyz);
float3 eye=CloudFrame.xyz;
float e=max(0.,d.z),mu=dot(d,sun),toward=saturate(mu);
float gold=saturate(1.-abs(Climate.x-1.)),blue=saturate(Climate.x-1.);
float rain=saturate(Climate.y-1.),mist=saturate(1.-abs(Climate.y-1.));
float clearAir=1.-rain-mist;
float3 warm=air.sunlight(gold,blue);
float3 sky=air.sky(e,mu,gold,blue,rain,mist);
float3 daylight=warm*clearAir*(1.-.84*blue);
float rim=pow(toward,29.);
sky+=daylight*(.54*rim+.89*pow(toward,520.)+2.8*pow(toward,5800.)+17.*smoothstep(.999953,.999984,mu));
if(e>.001){
 // A thin, higher veil streaked by upper winds. Parallax uses the
 // same projected camera as the denser cloud volume below.
 float2 high=(eye.xy+6200.*d.xy/(e+.072)-float2(16.,4.)*Seconds)*float2(.00037,.00127);
 float plume=hz.fb(high+hz.n(high*.53)*2.1);
 float veil=smoothstep(.48,.8,plume)*smoothstep(.01,.2,e);
 sky+=veil*daylight*(.079+.22*rim+.096*gold);
 if(blue>.22){
  float2 starP=d.xy*372./(1.+e);
  float2 starId=hz.pair(floor(starP));
  float spark=1.-smoothstep(.0,.32,length(frac(starP)-.5));
  sky+=spark*step(.994,starId.x)*(.044+.126*starId.y)*blue*clearAir*smoothstep(.08,.4,e);
 }
}
float bottom=air.floorM(eye.z),thick=1080.;
float nearM=(bottom-eye.z)/max(e,.0001);
[branch] if(nearM<32000.&&e>.001){
 // Sample on concentric shells, with a fixed fractional step. Adjacent
 // rays cross the same shells, even when one is nearly horizontal.
 // A fixed-height march would skip hundreds of metres between samples
 // and turn the undersides of clouds into horizontal stripes.
 float logStep=Climate.z>.5?.029:.0135;
 float ratio=exp(logStep);
 float nextM=exp(floor(log(nearM)/logStep)*logStep);
 float farM=min(32000.,nearM+thick/e);
 float cover=.192*rain+.068*mist;
 float trans=1.;
 float3 scatter=0.;
 float3 ambient=lerp(float3(.258,.311,.395),float3(.12,.082,.138),gold);
 ambient=lerp(ambient,float3(.061,.059,.102),blue);
 ambient=lerp(ambient,float3(.148,.177,.22),rain);
 float3 beam=daylight*(1.11+.61*gold);
 float3 horizon=air.sky(0.,mu,gold,blue,rain,mist);
 float3 ds=sun*air.scaleM();
 float3 start=air.moving(eye,Seconds);
 float3 ray=d*air.scaleM();
 // 126 shells suffice even at the minimum 260 m base clearance.
 [loop]for(int j=0;j<126;++j){
  if(trans<.018||nextM>=farM)break;
  float leftM=max(nextM,nearM);
  nextM*=ratio;
  float stepM=min(nextM,farM)-leftM;
  float dist=leftM+stepM*.5;
  float h=((dist-nearM)*e)/thick;
  float3 q=start+dist*ray;
  float2 field=air.volumeAt(Vapour,VapourSampler,q);
  // Threshold after erosion to keep wisps continuous at the boundary.
  float fine=1.-smoothstep(31.,106.,dist*logStep);
  float erosion=air.volumeAt(Vapour,VapourSampler,q*3.77+float3(.14,.37,.29)).y;
  float rho=air.density(field.x+.18*(erosion-.5)*fine,h,cover);
  [branch] if(rho>.001){
   float tau=0.;
   // Directional extinction from successive midpoints up to 1 km away.
   float s1=air.volumeAt(Vapour,VapourSampler,q+ds*57.).x;
   float s2=air.volumeAt(Vapour,VapourSampler,q+ds*215.).x;
   tau+=.69*air.density(s1,h+57.*sun.z/thick,cover)+1.33*air.density(s2,h+215.*sun.z/thick,cover);
   if(Climate.z<.5){
    float s3=air.volumeAt(Vapour,VapourSampler,q+ds*542.).x;
    float s4=air.volumeAt(Vapour,VapourSampler,q+ds*970.).x;
    tau+=1.94*air.density(s3,h+542.*sun.z/thick,cover)+1.29*air.density(s4,h+970.*sun.z/thick,cover);
   }else tau*=1.56;
   float edge=exp(-tau);
   float3 light=ambient*(.87+.54*h)+beam*(.076+.81*edge+.33*exp(-tau*.46));
   light+=daylight*(.34+1.95*rim+1.3*pow(toward,124.))*(.15+.85*edge)*(1.-.65*rho);
   float opacity=1.-exp(-rho*stepM*.0037);
   float clarity=exp(-dist*(.000053+.000166*rain+.0006*mist))*smoothstep(.018,.153,e);
   scatter+=trans*opacity*lerp(horizon,light,clarity);
   trans*=1.-opacity;
  }
 }
 // Forward scatter is strongest within a few degrees of the disc.
 // Retain a soft solar core through the bright edges of broken clouds.
 float mottled=pow(toward,190.)*.47+pow(toward,2160.)*1.29;
 float solar=6.6*smoothstep(.999945,.999982,mu);
 sky=sky*trans+scatter+daylight*(1.-trans)*(mottled+solar)*(.081+.63*sqrt(trans)+.157*gold);
}
return sky;
