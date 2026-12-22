// Extend the inland generator only. WorldCover is packed above the DEM bits.
module.exports=({read,save,dest})=>{
 const file=dest+'Source/Pass/Uplands.inl',body=read(file);
 const a=body.indexOf(' const bool Wood=Grove>');
 const b=body.indexOf('\n}\n// Roadbed',a);
 if(a<0||b<=a||!body.includes('SurveyHeight('))throw Error('Inland mesh generator changed');
 save(file,body.slice(0,a)+read('unreal/forge/Land.inl').trimEnd()+body.slice(b));
};
