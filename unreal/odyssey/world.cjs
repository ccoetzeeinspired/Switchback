// Replace the old fixed cliff and sea ONLY after the regional renderer returns.
module.exports=({read,save,dest})=>{
 const dir=dest+'Source/Pass/',file=dir+'Road.cpp',road=read(file);
 const at=road.indexOf(' auto Sky=[&]');
 if(at<0||!road.slice(0,at).includes('#include "Peninsula.inl"')||!road.slice(at).includes('FRandomStream Sea('))throw Error('Road terrain fallback changed');
 save(dir+'Uplands.inl',read('unreal/odyssey/Uplands.inl'));
 save(file,road.slice(0,at)+' #include "Uplands.inl"\n}\n');
};
