// Soft cloud penumbra on terrain, roads and the water. These are the
// same moving density slices as the sky, seen back along the solar ray.
float z0=air.floorM(CloudFrame.z);
float3 dir=l/max(.098,l.z);
float3 cast=air.moving(p+dir*(z0+238.-p.z),Seconds);
float2 veil=air.volumeAt(Vapour,VapourSampler,cast);
float second=air.volumeAt(Vapour,VapourSampler,cast+dir*220.*air.scaleM()).x;
float blocked=smoothstep(.528,.78,.53*veil.x+.47*second+.11*rain);
float eclipse=blocked*(.278-.107*gold-.192*blue)*(1.-rain-mist);
pigment*=1.-eclipse;
pigment*=1.-.31*wet;
if(layer==4||layer==44||layer==45)extra*=1.-.59*eclipse;
float3 ambient=litSky*(.7+.32*saturate(N.z))*pigment;
// Integrate exponential height fog between the camera and this point.
// Use the actual slant length. Below the camera the lower endpoint is
// denser. The shallow-ray limit leaves the horizon continuous.
float span=length(CloudFrame.xyz-p);
float dh=abs(CloudFrame.z-p.z)*.00147;
float integrated=dh<.002?1.-.5*dh:(1.-exp(-dh))/dh;
float height=exp(-max(0.,min(p.z,CloudFrame.z))*.00147)*integrated;
float strength=.000094+.000102*height+(.00238*rain+.0058*mist)*(.52+.48*height);
float mu=dot(-v,l);
float column=max(0.,span-7.)*strength;
float3 spectral=lerp(float3(.82,.992,1.19),float3(1.,1.,1.),saturate(gold+blue+rain+mist));
float3 transmission=exp(-column*spectral);
float3 haze=air.sky(max(0.,-v.z),mu,gold,blue,rain,mist);
haze+=air.sunlight(gold,blue)*(.156+.29*gold)*pow(saturate(mu),28.)*(1.-rain-mist)*(1.-.9*blue);
GlowRGB=lerp(haze,ambient+extra,transmission);
Rough=rough;
BumpWS=normalWS;
return pigment*transmission;
