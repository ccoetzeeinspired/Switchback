module.exports=({read,save,dir})=>{
 const runtime='out/ForgeRuntime/';
 function edit(path,from,to){
  const s=read(path);
  if(!s.includes(from))throw Error(path+' missing '+from);
  save(path,s.replace(from,to));
 }
 edit(dir+'studio.js','function setRoute(a, key = "") {','function setRoute(a, key = "") {\n  window.clearForgeTrial?.();');
 const f=dir+'link.js',h=runtime+'host.cjs';
 edit(runtime+'motion.cjs','indexOf(m.kit)),188','indexOf(m.kit)) + 256*([0,1,2].includes(m.bike)?m.bike:2),188');
 edit(f,'...window.atlasRider()','...window.atlasRider(),bike:window.forgeBike?.()??2');
 edit(f,'ODYSSEY  /','FORGE  /');
 edit(dir+'engine.js','const m = r.weight + r.bike,',`const model=r.forgeModel;
    const m = r.weight + r.bike + (model===0 ? .65 : model===1 ? -1 : 0),`);
 const engine=dir+'engine.js';
 const factory=require('./aero.cjs'),table=JSON.parse(read('unreal/forge/sections.json'));
 const a=read(engine),start=a.indexOf('const area ='),end=a.indexOf('const resistance =',start);
 if(start<0||end<start)throw Error('Missing drag model');
 save(engine,'const ForgeTunnel=('+factory.toString()+')('+JSON.stringify(table)+');\nif(typeof window!=="undefined")window.ForgeTunnel=ForgeTunnel;\n'+a.slice(0,start)+'const area = ForgeTunnel.area(r,model);\n    '+a.slice(end));
 save(f,read(f)+'\n'+read('unreal/forge/tunnel.js'));
 edit(dir+'engine.js','(0.005 + g / 100)','((model===0||model===1 ? .0051 : .005) + g / 100)');
 for(const [file,a,b] of [
  ['release.js','dt, rider, drafting','dt, ForgeRider(rider), drafting'],
  ['studio.js','return Engine.speed(v, w, g, dt, rider);','return Engine.speed(v, w, g, dt, ForgeRider(rider));'],
  ['director.js','Pacing.solve(route, rider,','Pacing.solve(route, ForgeRider(rider),'],
  ['director.js','Pacing.simulate(route, rider,','Pacing.simulate(route, ForgeRider(rider),'],
  ['director.js','function keyPace() {\n  return JSON.stringify([','function keyPace() {\n  return JSON.stringify([window.forgeBike?.()??2,']
 ])edit(dir+file,a,b);
 save(dir+'engine.js',read(dir+'engine.js')+'\nfunction ForgeRider(r){return {...r,forgeModel:window.forgeBike?.()??2}}\n');
 edit(h,"if(m.type==='profile'){",`if(m.type==='buildRegion'&&phone===s){require('./builder.cjs')(m,s,send);return}
  if(m.type==='profile'){`);
 edit(f,'function drop(reason){',`window.forgeSend=m=>{if(socket?.readyState!==1||!fresh())return false;socket.send(JSON.stringify(m));return true};
 function drop(reason){`);
 edit(f,"if(m.type==='ack'&&","if(m.type==='regionResult'){window.forgeResult(m);return}\n     if(m.type==='ack'&&");
 for(const file of ['builder.cjs','region.py'])save(runtime+file,read('unreal/forge/'+file));
 save(f,read(f)+'\n'+read('unreal/forge/terrain.js'));
};
