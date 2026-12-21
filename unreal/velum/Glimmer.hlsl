// Reflected cloud deck and a narrow, broken trail of amber light.
float evening=gold*(1.-mist)*(1.-rain);
float above=saturate(ray.z);
float alongSun=saturate(dot(ray.xy,l.xy)+.012);
float flare=pow(alongSun,16.);
float depthMix=smoothstep(.003,.29,above);
float3 reflection=lerp(float3(.71,.255,.144),float3(.109,.128,.226),depthMix);
reflection+=flare*float3(.39,.136,.05);
reflection*=.79+.33*swell+.38*r1;
base=lerp(base,lerp(float3(.017,.09,.13)*(.84+.28*swell),reflection,f),.82*evening);
float streakGlint=pow(highLight,335.)*(.55+.72*microFilter);
float shimmer=saturate(.49+2.8*r1+.54*sin(swellPhase)*waveFilter);
float sunpath=streakGlint*(.38+.62*shimmer)+.22*pow(highLight,52.);
base+=float3(2.68,1.24,.31)*sunpath*evening;
base+=float3(.22,.13,.09)*evening*waveFilter*smoothstep(.88,1.,cos(swellPhase))*shimmer;
