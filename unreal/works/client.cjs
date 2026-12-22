module.exports=ctx=>{
 const {read,save,dir}=ctx;
 const f=dir+'link.js';
 let link=read(f);
 const start=link.indexOf('const h=a.heights,n='),end=link.indexOf('jump.hidden=',start);
 if(start<0||end<start)throw Error('Profile sender changed');
 link=link.slice(0,start)+'const payload=odysseyProfile(a,Atlas.regions);\n     '+link.slice(end);
 link=link.replace(/badge.textContent='ODYSSEY .*?;/,"badge.textContent='ODYSSEY  /  '+(payload.cape?'Cape Peninsula':payload.survey?'GPX + offline terrain':payload.xy?'GPX + generated terrain':'Generated route');")
  .replace("{type:'profile',len:a.len,z,xy,cape:!!region}","payload");
 if(!link.includes('JSON.stringify(payload)'))throw Error('Missing profile sender');
 link=link.replace("if(profile!==a){","if(profile!==a||profileRegion!==Atlas.regions[0]){profileRegion=Atlas.regions[0];")
  .replace("const panel=document","let profileRegion;\n const panel=document")
  .replace("video.hidden||profile!==route","video.hidden||profile!==route||profileRegion!==Atlas.regions[0]")
  .replace("route, position, cadence","route, matching terrain grid, position, cadence");
 save(f,link+'\n'+read('unreal/odyssey/projection.js'));
 const runtime='out/WorksRuntime/';
 save(runtime+'survey.cjs',read('unreal/odyssey/survey.cjs'));
 save(runtime+'track.cjs',read(runtime+'track.cjs').replace(',encode(track)',",require('./survey.cjs')(encode,track)"));
 save(runtime+'host.cjs',read(runtime+'host.cjs').replace('10199,1024*1024','10199,4*1024*1024'));
 require('../odyssey/routes.cjs')(ctx);
 require('../odyssey/alpine.cjs')(ctx);
 for(const part of ['garage','setup'])require('./'+part+'.cjs')(ctx);
};
