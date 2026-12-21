// Stage after summit and cliffs. The light direction is shared by the
// shadow caster, solar disc and water reflection.
module.exports=({read,overlay})=>{
 const src='Source/Pass/',sh='ShadersAtlas/';
 const asset=f=>read('unreal/velum/'+f);
 const shader=(f,a,b)=>overlay(sh+f+'.hlsl',a,b);
 overlay(src+'Sun.inl','.78-.58*Late-.755*Night','.78-.65*Late-.755*Night');
 overlay(src+'Sun.inl','5.2f+2.7f*Late','5.2f+1.75f*Late');
 shader('sky','float3(.045,.117,.242)','float3(.028,.067,.172)');
 shader('sky','float3(1.36,.59,.28)','float3(1.38,.437,.153)');
 shader('sky','float3(1.,.53,.165)','float3(1.,.392,.109)');
 shader('sky','exp(-e*5.7)','exp(-e*(5.7+2.1*sunset))');
 shader('sky','sky=lerp(sky,shade,cloud);',asset('Afterglow.hlsl'));
 shader('sky','float streak=hz.fb(p*float2(1.5,6.));','');
 shader('sky','sky+=.12*warm*smoothstep(.43,.73,streak)*(1.-cloud)*(1.-night);','');
 shader('surface','normalWS=normalize(float3(r1*amp,r2*amp,1.));',asset('Sunpath.hlsl'));
 shader('surface','float3 froth=lerp',asset('Glimmer.hlsl')+'\n float3 froth=lerp');
 shader('surface','rough=.24;wet=0;','rough=.24+.17*evening;wet=0;');
 shader('surface','float3(1.,.603,.372)','float3(.945,.434,.244)');
 const coast=src+'Coast.inl';
 overlay(coast,'const double Heel=Fleet','SetSurface(18);\n  const int HullFirst=UV.Num();\n  const double Heel=Fleet');
 overlay(coast,'Rig(-4.9,1.2,1.8),Livery);',`Rig(-4.9,1.2,1.8),Livery);
  // Narrow mast, overlapping transverse sail panels and an orange pennant.
  Quad(Rig(-.09,0,1.4),Rig(.09,0,1.4),Rig(.09,0,17.),Rig(-.09,0,17.),0x353b43);
  Quad(Rig(0,0,16.87),Rig(-1.4,.34,16.48),Rig(-1.4,.34,16.48),Rig(0,0,16.22),0xff6326);
  Quad(Rig(-3.1,.83,7.1),Rig(-.08,.11,7.1),Rig(-.08,.11,7.54),Rig(-2.98,.78,7.54),Livery);
  const double WavePhase=double(Salt(I,J)%64)*.1;
  for(int K0=HullFirst;K0<UV.Num();K0++)UV[K0].Y=WavePhase;`);
 overlay(coast,'const FVector2D Nest=Roost','const int BirdFirst=UV.Num();\n   const FVector2D Nest=Roost');
 overlay(coast,'.43,.94,0x303b44);\n   }',`.43,.94,0x303b44);
   }
   const double PhaseKey=4.*double((Salt(I,J)%43+G)%48);
   for(int K0=BirdFirst;K0<UV.Num();K0++)UV[K0].Y+=PhaseKey;`);
 shader('wind',`if(abs(Surface.x-8.)<.1){
 float wing=sin(t*9.8)*smoothstep(-.6,.3,sin(t*1.4));
 return float3(2300.*sin(t*.22),1300.*cos(t*.22),280.*sin(t*.43)+31.*abs(Surface.y)*wing);
}`,asset('Flight.hlsl'));
};
