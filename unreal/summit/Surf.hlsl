 // A train of breakers advances towards the blurred shoreline. Surface.y
 // stores land fraction and increases inland. Filter high frequencies in
 // the aerial view to avoid strobes along glancing angles.
 float shallows=smoothstep(.006,.45,Surface.y);
 float surfBand=smoothstep(.042,.28,Surface.y)*(1.-smoothstep(.62,.85,Surface.y));
 float phase=Surface.y*30.-Seconds*(1.06+rain*.45)+swell*4.+1.3*r1;
 float front=sin(phase);
 float lace=hz.n(uv*.65+float2(r1,r2)*.86+drift*.35);
 float spray=saturate(.58+.58*lace+.28*r2);
 float breaker=(smoothstep(.47,.99,front+.38*r1)*.72+.11+.13*lace)*surfBand*spray;
 float rippleFade=1.-smoothstep(.46,3.6,footprint);
 breaker=lerp(.22*surfBand,breaker,rippleFade);
 float3 lagoon=lerp(float3(.013,.26,.28),float3(.049,.53,.49),swell);
 lagoon*=1.-.52*blue-.26*gold;
 base=lerp(base,lagoon,shallows*.55*(1.-f));
 float highLight=saturate(dot(l,ray));
 base+=pow(highLight,30.)*(.06+.16*gold)*float3(1.,.87,.62)*(1.-rain);
 float3 froth=lerp(float3(.75,.90,.91),float3(.98,.78,.59),gold);
 froth*=1.-.54*blue;
 extra=lerp(base,froth,saturate(foam*(.7+.56*r2)+crest+breaker));
