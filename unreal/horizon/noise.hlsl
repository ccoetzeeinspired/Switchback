// Continuous gradient noise, with no textures or external downloads.
struct HNoise {
 float2 pair(float2 x) {
  float3 q=frac(x.xyx*float3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return frac((q.xx+q.yz)*q.zy);
 }
 float n(float2 p) {
  float2 a=floor(p), b=frac(p);
  float2 f=b*b*(3.-2.*b);
  return lerp(lerp(pair(a).x,pair(a+float2(1,0)).x,f.x),
              lerp(pair(a+float2(0,1)).x,pair(a+1.).x,f.x),f.y);
 }
 float fb(float2 p) {
  float2x2 r=float2x2(1.68,1.19,-1.19,1.68);
  float k=.52*n(p);
  p=mul(r,p)+4.8;k+=.26*n(p);
  p=mul(r,p);k+=.14*n(p);
  return k+.08*n(mul(r,p));
 }
};
HNoise hz;
