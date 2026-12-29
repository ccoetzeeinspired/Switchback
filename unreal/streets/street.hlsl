if(layer==46){
 float stone=hz.n(p.xy*8.23);
 float patina=hz.n(p.xy*.79+.2*stone);
 pigment*=.68+.38*patina+.25*stone;
 rough=.89-.38*rain;
 normalWS=normalize(N+float3(.02*(patina-.5),.035*(stone-.5),0));
}
if(layer==47||layer==48){
 // Clear-coat and dark laminated glass. Screen-space normals allow every
 // panel of the loft to react to the moving eye and the actual sun vector.
 float3 rayCar=reflect(-v,N);
 float3 skyCar=lerp(float3(.023,.032,.029),litSky,smoothstep(-.07,.39,rayCar.z));
 skyCar+=float3(1.,.93,.79)*pow(saturate(dot(rayCar,l)),128.)*(2.-1.7*blue);
 float rimCar=pow(1.-saturate(dot(N,v)),3.);
 float glazing=layer==48?1.:0.;
 extra+=skyCar*(.061+.146*glazing+.255*rimCar)*(1.-.42*mist);
 rough=.26-.14*glazing-.045*rain;
 wet=rain*.4;
}
if(layer==49)extra+=float3(1.,.035,.012)*(.57+blue);
if(layer==50)extra+=float3(1.,.932,.784)*(.3+.31*rain+1.5*blue);
if(layer==51)extra+=float3(1.,.736,.43)*(.075+.095*gold+1.32*blue);
