// Coordinates in projected metres. One bilinear read, including the next
// slice, gives continuous 3D density and a separate erosion field.
struct FPassAir {
 float2 volumeAt(Texture2D tab,SamplerState samp,float3 q){
  float z=frac(q.z)*128.;
  float2 tile=float2(fmod(floor(z),16.),floor(z/16.));
  float2 tc=(tile*128.+1.5+frac(q.xy)*126.)/float2(2048.,1024.);
  float4 s=Texture2DSampleLevel(tab,samp,tc,0.);
  return lerp(s.rb,s.ga,frac(z));
 }
 float3 scaleM(){return float3(.000123,.000123,.000159);}
 float3 moving(float3 pos,float seconds){
  return (pos-float3(10.,-3.8,.22)*seconds)*scaleM()+float3(.81,.34,.46);
 }
 float floorM(float cameraZ){
  return max(cameraZ+260.,1060.+.84*max(cameraZ-460.,0.));
 }
 float profile(float h){
  return smoothstep(0.,.15,h)*(1.-smoothstep(.35,1.,h));
 }
 float density(float shape,float h,float cover){
  return saturate(4.5*(shape-.607+cover-.35*(1.-profile(h))))*saturate(h*32.)*saturate((1.-h)*16.);
 }
 float3 sunlight(float gold,float blue){
  return lerp(lerp(float3(1.,.929,.79),float3(1.,.474,.17),gold),float3(.95,.29,.19),blue);
 }
 // Smooth daylight, sunset and dusk, including the anti-solar twilight band.
 float3 sky(float e,float mu,float gold,float blue,float rain,float mist){
  float3 high=lerp(float3(.009,.105,.349),float3(.023,.062,.158),gold);
  high=lerp(high,float3(.003,.009,.042),blue);
  float3 low=lerp(float3(.622,.807,.97),float3(.984,.396,.178),gold);
  low=lerp(low,float3(.329,.149,.215),blue);
  float3 c=lerp(high,low,exp(-e*(8.4+1.3*gold)));
  float m=saturate(mu);
  c+=sunlight(gold,blue)*(.135+.485*gold+.15*blue)*pow(m,8.)*exp(-1.7*e);
  c+=float3(.19,.061,.048)*saturate(-mu)*exp(-95.*(e-.095)*(e-.095))*(gold+.56*blue);
  c=lerp(c,float3(.107,.146,.205)+.203*exp(-e*9.),rain*.92);
  return lerp(c,float3(.48,.559,.621),mist*.93*exp(-.84*e));
 }
};
FPassAir air;
