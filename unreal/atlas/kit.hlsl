// UV.y selects the finish of each curved rider component.
if(layer==9){
 int finish=(int)round(Surface.y);
 float rim=pow(1.-saturate(dot(N,v)),3.);
 float3 reflected=reflect(-v,N);
 float spec=pow(saturate(dot(reflected,l)),70.);
 if(finish==1){
  rough=.78;
  extra+=pigment*litSky*(.11+.48*rim);
 }else if(finish==2){
  rough=.105;
  extra+=lerp(float3(.025,.042,.035),float3(.025,.38,.57),smoothstep(-.03,.23,reflected.z))*(.58+rim)+spec*1.2;
 }else if(finish==3){
  rough=.32;extra+=litSky*(.13*rim+.37*spec);
 }else if(finish==4){
  rough=.58;extra+=pigment*float3(.27,.118,.093)*saturate(dot(-l,N)+.33);
 }else if(finish==5){
  rough=.26;extra+=litSky*(.18*rim+.49*spec);
 }
}
