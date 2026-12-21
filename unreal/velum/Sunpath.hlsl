// Longer wavelengths run diagonally through the existing capillaries.
// Dampen unresolved slopes as their wavelength approaches a screen pixel.
float swellPhase=dot(uv,float2(.43,.17))-Seconds*1.51+2.1*swell;
float crossedPhase=dot(uv,float2(.27,-.64))-Seconds*2.12;
float waveFilter=1.-smoothstep(.75,5.8,footprint);
float2 longSlope=float2(.045,.017)*cos(swellPhase)+float2(.019,-.042)*cos(crossedPhase);
float microFilter=1.-smoothstep(.042,.43,footprint);
float2 waveSlope=float2(r1,r2)*amp*(.54+.46*microFilter)+waveFilter*longSlope*(.74+.35*rain);
normalWS=normalize(float3(waveSlope,1.));
