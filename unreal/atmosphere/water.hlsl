[branch] if(layer==4||layer==44||layer==45){
 float ocean=layer==44?1.:0.;
 float offshore=(1.-smoothstep(.01,.31,Surface.y))*ocean;
 float2 drift=float2(Seconds*.54,-Seconds*.27);
 float broad=hz.fb(uv*float2(.073,.118)-drift*.35);
 float2 windPlane=float2(dot(uv,float2(.8,.6)),dot(uv,float2(-.6,.8)));
 float train=hz.fb(windPlane*float2(.011,.039)-drift*.105)-.5;
 float crossSea=hz.fb(windPlane.yx*float2(.022,.013)+drift*.11)-.5;
 float texel=1.-smoothstep(.075,.45,footprint);
 float wave=1.-smoothstep(.51,4.1,footprint);
 float r1=hz.fb(uv*float2(.51,1.42)+drift+2.3*broad)-.5;
 float r2=hz.fb(uv.yx*float2(.91,2.36)-drift*.86+1.33*r1)-.5;
 float a=dot(uv,float2(.146,.079))-1.276*Seconds;
 float b=dot(uv,float2(.063,-.079))-.996*Seconds;
 float c=dot(uv,float2(.63,.31))-2.624*Seconds+broad*3.65+11.2*train;
 float d=dot(uv,float2(.27,-1.04))-3.247*Seconds+12.4*crossSea+3.1*broad;
 float2 slope=offshore*(.086*float2(.146,.079)*cos(a+9.1*train)+.114*float2(.063,-.079)*cos(b+10.4*crossSea));
 slope+=float2(.155*train,.182*crossSea)*(.39+.61*wave);
 slope+=float2(.141*(broad-.5),.079*(r2+r1))*(1.-smoothstep(1.3,6.4,footprint));
 slope+=wave*(.72+.24*train)*(float2(.033,.014)*cos(c)+float2(.008,-.025)*cos(d));
 slope+=float2(r1,r2)*(.17*wave+.34*texel);
 slope*=(1.+rain*.46)*(1.-smoothstep(4.,26.,footprint));
 normalWS=normalize(float3(-slope,1.));
 float3 ray=reflect(-v,normalWS);
 float e=max(.0,ray.z),mu=dot(l,ray);
 float fresnel=.021+.92*pow(1.-saturate(dot(normalWS,v)),5.);
 float3 warm=air.sunlight(gold,blue);
 float3 reflected=air.sky(e,mu,gold,blue,rain,mist);
 // Reflect the cloud field at the rough surface's dominant direction.
 float h=air.floorM(CloudFrame.z)-p.z;
 float3 q=air.moving(p+ray*(h+248.)/max(e,.057),Seconds);
 float shape=air.volumeAt(Vapour,VapourSampler,q).x;
 float cover=smoothstep(.56,.76,shape+.15*rain)*smoothstep(.035,.21,e);
 float3 overcast=lerp(float3(.70,.761,.81),float3(.492,.282,.195),gold);
 reflected=lerp(reflected,overcast*(1.-.73*blue-.67*rain+.41*(.5-shape)),.73*cover);
 float shallows=smoothstep(.002,.46,Surface.y)*ocean;
 float3 deep=lerp(float3(.004,.038,.062),float3(.011,.158,.195),.5+.46*(broad-.48)+.074*wave*sin(c));
 float3 sea=lerp(deep,float3(.025,.441,.407),shallows);
 sea*=1.-.49*gold-.81*blue-.17*mist-.33*rain;
 // A lobe of unresolved facets replaces the mirror as the eye
 // approaches the horizon. Keep the blue-green body colour visible.
 float3 underwater=sea*(.83+train*.51+.36*crossSea+.17*texel*r1);
 // Small facets inside a pixel span many ripples in the distance.
 // Soften the narrow Fresnel lobe before the swell turns into bands.
 fresnel=lerp(fresnel,.74+.37*train+.31*crossSea,.72*smoothstep(.83,5.4,footprint));
 float3 base=lerp(underwater,reflected,fresnel*(.42+.21*wave+.16*gold));
 float hi=saturate(mu);
 float wind=(1.-rain-mist)*(1.-.86*blue);
 float glitter=pow(hi,1376.)*(.57+.68*texel)+.086*pow(hi,108.);
 base+=warm*wind*glitter*(2.12+gold*1.31)*saturate(.58+1.52*train+.46*crossSea+wave*(.81*r2+.23*sin(c)))*(1.-cover);
 float breaker=smoothstep(.021,.179,Surface.y)*(1.-smoothstep(.47,.79,Surface.y))*ocean;
 float foamT=Surface.y*37.-Seconds*(1.34+rain*.48)+4.*broad+.81*r1;
 float lace=hz.n(uv*.43+float2(r1,r2)+drift*.28);
 float froth=breaker*lerp(.24,(.13+.78*smoothstep(.45,.99,sin(foamT)+r1*.46))*(.54+.58*lace),wave);
 float crest=smoothstep(.81,1.,broad+.31*r1+.23*r2)*(.28+.58*rain)*wave;
 if(layer==45)froth=.62+.26*lace+.106*sin(foamT+2.2*lace);
 float3 whitecap=lerp(float3(.727,.873,.897),float3(.85,.676,.508),gold)*(1.-.68*blue-.36*rain);
 extra=lerp(base,whitecap,saturate(froth+crest));
 pigment=sea*.064;
 rough=.691+.14*(1.-texel);
 wet=0.;
}
