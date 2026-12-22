// Geometry is injected after Odyssey has added the steering and gaze transforms.
module.exports=({dest,read,save})=>{
 const file=dest+'Source/Pass/Riders.inl';
 let mesh=read(file);
 const edit=(key,value)=>{
  if(mesh.split(key).length!==2)throw Error('Missing or ambiguous frame anchor '+key.slice(0,70));
  mesh=mesh.replace(key,()=>value);
 };
 const block=(start,stop,value)=>{
  const a=mesh.indexOf(start),b=mesh.indexOf(stop,a);
  if(a===-1||b<a)throw Error('Cannot replace '+start);
  edit(mesh.slice(a,b),value+'\n');
 };
 edit('uint32 JerseyIndex=0;',`uint32 JerseyIndex=0;
  int Series=2;
  struct FFrameSpec {
   uint32 Enamel,Flash,Wall;
   double Inside,Tyre,SeatJoint,StayHeight,BladeDepth,BladeWidth,TopDepth,PostDepth,ForkDepth;
  };
  // Angles and dimensions stay independent of the clothing palette. The
  // same section counts across families allow the bunch index buffer to persist.
  const FFrameSpec& Spec() const{
   static constexpr FFrameSpec Catalogue[]={
    {0x102238,0x49f4df,0x353b42,.236,.014,.764,.618,.052,.023,.024,.031,.026}, // Veyra
    {0xff572c,0xfff8ed,0xbf9158,.279,.013,.734,.734,.029,.021,.014,.014,.014}, // Altivo
    {0x146255,0xf3aa5e,0xd3a469,.265,.021,.680,.646,.037,.023,.018,.019,.019}  // Rill
   };
   return Catalogue[Series];
  }`);
 edit('Mesh.Draw(Id,CrankPhases[Id],D/.338);',`Mesh.Series=Id?(Id-1)%3:FMath::Clamp(int(BikeModel),0,2);
  Mesh.Draw(Id,CrankPhases[Id],D/.338);`);
 edit('const uint32 Paint=Jersey, Carbon=0x1b2233;',`const FFrameSpec& Build=Spec();
   const uint32 Paint=Build.Enamel, Livery=Build.Flash, Carbon=0x1b2233;`);
 edit('Top(-.17,0,.743)','Top(-.17+(Build.SeatJoint-.743)*(-.25),0,Build.SeatJoint)');
 block('   Band(.258,-.004','   Join(Vert.Num()-N,First,N);',`   const FFrameSpec& RimSpec=Spec();
   const double Bore=RimSpec.Inside,Bead=.338-2.*RimSpec.Tyre;
   const double Lip=RimSpec.Tyre*.96,Depth=Bead-Bore;
   Band(Bore,-.003,0x455160);
   if(Close){
    Band(Bore+.23*Depth,-Lip*.78,0x253345);
    Band(Bore+.31*Depth,-Lip*.88,0x434e59);
    Band(Bore+.36*Depth,-Lip*.92,0x1d2735);
   }
   Band(Bead,-Lip,0x18212c);
   if(Close){
    Band(Bead+.002,-Lip,RimSpec.Wall);
    Band(.338-.87*RimSpec.Tyre,-RimSpec.Tyre,RimSpec.Wall);
    Band(.338-.65*RimSpec.Tyre,-.96*RimSpec.Tyre,0x22252a);
   }
   Band(.338,-.44*RimSpec.Tyre,0x191c22);
   Band(.338,.44*RimSpec.Tyre,0x191c22);
   if(Close){
    Band(.338-.65*RimSpec.Tyre,.96*RimSpec.Tyre,0x22252a);
    Band(.338-.87*RimSpec.Tyre,RimSpec.Tyre,RimSpec.Wall);
    Band(Bead+.002,Lip,RimSpec.Wall);
   }
   Band(Bead,Lip,0x18212c);
   if(Close){
    Band(Bore+.36*Depth,Lip*.92,0x1d2735);
    Band(Bore+.31*Depth,Lip*.88,0x434e59);
    Band(Bore+.23*Depth,Lip*.78,0x253345);
   }
   Band(Bore,.003,0x455160);`);
 edit('FVector(.260*cos(Angle),0,.260*sin(Angle))','FVector(Bore*cos(Angle),0,Bore*sin(Angle))');
 block('   for(double Side:{-1.,1.}){\n    V3 RearAxle=', '   Rod(Stem,V3(.55,0,.859)',read('unreal/forge/Frames.inl'));
 edit('V3(-.09,0,.60),V3(-.092,0,.63),.033,.021,Jersey','V3(-.09,0,.60),V3(-.092,0,.63),.033,.021,Paint');
 edit('V3(-.078,0,.514),.035,.035,Jersey','V3(-.078,0,.514),.035,.035,Livery');
 save(file,mesh);
};
