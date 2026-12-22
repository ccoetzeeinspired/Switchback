// Wheel and cockpit selection are orthogonal to frame selection. Every
// option emits the same vertex and index counts for each level of detail.
module.exports=({dest,read,save})=>{
 const file=dest+'Source/Pass/Riders.inl';
 let mesh=read(file);
 function replace(key,value){
  if(mesh.split(key).length!==2)throw Error('Parts anchor changed: '+key.slice(0,64));
  mesh=mesh.replace(key,()=>value);
 }
 replace('int Series=2;','int Series=2,RollingSet=2,Cockpit=2;');
 replace('Spec() const{','Spec(int ModelIndex) const{');
 replace('Catalogue[Series]','Catalogue[ModelIndex]');
 replace('Build=Spec();','Build=Spec(Series);');
 replace('RimSpec=Spec();','RimSpec=Spec(RollingSet);');
 replace('Mesh.Draw(Id,CrankPhases[Id],D/.338);',`Mesh.RollingSet=Id?Mesh.Series:FMath::Clamp(int(WheelModel),0,2);
  Mesh.Cockpit=Id?Mesh.Series:FMath::Clamp(int(BarModel),0,2);
  Mesh.Draw(Id,CrankPhases[Id],D/.338);`);
 replace('Band(Bore+.31*Depth,-Lip*.88,0x434e59);','Band(Bore+.31*Depth,-Lip*.88,RimSpec.Flash);');
 replace('Band(Bore+.31*Depth,Lip*.88,0x434e59);','Band(Bore+.31*Depth,Lip*.88,RimSpec.Flash);');
 replace('// At road speed a spoke',`for(double HubSide:{-1.,1.}){
     Rod(Hub+FVector(0,.024*HubSide,0),Hub+FVector(0,.03*HubSide,0),.020,.020,RimSpec.Flash);
     Annulus(Hub+FVector(0,.03*HubSide,0),.021,.009,0x454a56);
    }
    // At road speed a spoke`);
 replace('Rod(SteerPoint(V3(.55,-.206,.859)),SteerPoint(V3(.55,.206,.859)),.014,.014,Carbon);',`// Compact round, flattened aerofoil, or backswept with flared drops.
   const double HalfBar=Cockpit==0?.188:Cockpit==1?.199:.213;
   const double EndFlare=Cockpit==2?.039:.003;
   const double ShortDrop=Cockpit==1?.019:0.;
   const uint32 Tape=Spec(Cockpit).Flash;
   const int Segments=Close?10:6;
   for(double Side:{-1.,1.}){
    const double Chord=Cockpit==0?.038:Cockpit==1?.014:.017;
    const double Rise=Cockpit==0?.009:.014;
    const int Initial=Vert.Num();
    // Use steering basis for the section normals as well as the centre.
    for(int Step=0;Step<=5;Step++){
     const double U=Step*.2;
     const double SweepX=(Cockpit==2?-.028:.009)*sin(PI*U);
     const V3 Mid=SteerPoint(V3(.55+SweepX,HalfBar*Side*U,.859+.008*U*U));
     const double Rx=FMath::Lerp(Chord,.015,U*U),Rz=FMath::Lerp(Rise,.015,U*U);
     for(int Arc=0;Arc<Segments;Arc++){
      const double A=2.*PI*Arc/Segments;
      const V3 Horizontal(BarCos*cos(A),BarSin*cos(A),0.);
      const V3 Vertical(0.,0.,sin(A));
      const V3 N=(Horizontal*Rz+Vertical*Rx).GetSafeNormal();
      Add(Mid+Horizontal*Rx+Vertical*Rz,Step==3?Tape:Carbon,Shade(N),N);
     }
     const int K=Vert.Num()-Segments;
     if(K>Initial)Join(K-Segments,K,Segments);
    }
   }`);
 replace('const V3 Hood=SteerPoint(V3(.558,Sign*.204,.874)),Hook=SteerPoint(V3(.605,Sign*.206,.791));',`const V3 Hood=SteerPoint(V3(.558,Sign*HalfBar,.874));
    const V3 Hook=SteerPoint(V3(.605-ShortDrop*.45,Sign*(HalfBar+.55*EndFlare),.791+.55*ShortDrop));`);
 replace('const V3 Bend=SteerPoint(V3(.563,Sign*.206,.741));',`const V3 Bend=SteerPoint(V3(.563,Sign*(HalfBar+EndFlare),.741+ShortDrop));
     const V3 BarEnd=SteerPoint(V3(.48,Sign*(HalfBar+EndFlare),.738+ShortDrop));`);
 replace('Rod(Bend,SteerPoint(V3(.48,Sign*.206,.738)),.015,.014,Carbon);',`Rod(Bend,BarEnd,.015,.014,Carbon);
     Rod(FMath::Lerp(Bend,BarEnd,.72),FMath::Lerp(Bend,BarEnd,.88),.0154,.0154,Tape);
     Oval(BarEnd,V3(.005,.014,.014),Tape);
     Oval(Hood,V3(.026,.018,.021),Carbon,.28);`);
 replace('Rod(Hood,SteerPoint(V3(.623,Sign*.206,.828)),.013,.008,0x485459);',`const V3 BrakePivot=SteerPoint(V3(.623-ShortDrop*.45,Sign*(HalfBar+.31*EndFlare),.828));
     Rod(Hood,BrakePivot,.013,.008,0x485459);
     Rod(BrakePivot,BrakePivot+V3(0,.011*Sign,0),.005,.005,0xb9c3c4);`);
 replace('Rod(SteerPoint(V3(.623,Sign*.206,.828)),SteerPoint(V3(.61,Sign*.206,.767)),.008,.006,0x485459);','Rod(BrakePivot,SteerPoint(V3(.61-ShortDrop*.45,Sign*(HalfBar+.8*EndFlare),.767+ShortDrop)),.008,.006,0x485459);');
 save(file,mesh);
};
