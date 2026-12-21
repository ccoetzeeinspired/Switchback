// Sky radiance from the sun-facing edges of the lower cloud deck.
// The crest and cloud base use the same density field as the volume above.
float clearEvening=sunset*(1.-storm)*(1.-mist);
float sunward=saturate(dot(sun.xy,d.xy));
float cloudLip=smoothstep(.40,.51,density)*(1.-smoothstep(.54,.68,density));
float sideDepth=hz.n((p+sun.xy*.086)*2.6+t);
float backlit=saturate(.68+1.85*(.5-sideDepth));
float blush=pow(cosA,13.)*.56+.18+.33*sunward;
float3 shadedVapour=lerp(float3(.115,.091,.161),float3(.44,.179,.134),edge);
float3 ember=float3(1.28,.44,.106)*blush*(.17+.83*backlit);
float3 edgeLight=float3(2.,.94,.38)*pow(cosA,38.)*trans;
shade=lerp(shade,shadedVapour*(1.32-.46*scatter)+ember*(.33+1.16*cloudLip)+edgeLight,clearEvening*.91);
sky=lerp(sky,shade,cloud);
// Illuminated cirrus, streaked along the wind over the low deck.
float highCloud=smoothstep(.48,.77,hz.fb(p*float2(1.06,6.9)+float2(Seconds*.002,1.6)));
sky+=warm*highCloud*(.095+.20*clearEvening)*(1.-cloud)*(1.-night)*(1.-storm);
float aureole=pow(cosA,55.)*(.52+.48*trans);
sky+=clearEvening*float3(.95,.32,.08)*aureole*.47;
