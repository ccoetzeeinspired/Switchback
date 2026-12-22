module.exports=({read,save,dir})=>{
 save(dir+'link.css',read(dir+'link.css')+'\n'+read('unreal/works/optimizer.css'));
 const runtime='out/WorksRuntime/';
 function edit(path,from,to){
  const s=read(path);
  if(!s.includes(from))throw Error(path+' missing '+from);
  save(path,s.replace(from,to));
 }
 edit(dir+'studio.js','function setRoute(a, key = "") {','function setRoute(a, key = "") {\n  window.clearForgeTrial?.();window.worksReset?.();');
 const f=dir+'link.js',h=runtime+'host.cjs';
 edit(runtime+'motion.cjs','indexOf(m.kit)),188','indexOf(m.kit)) + 256*(Number.isInteger(m.bike)&&m.bike>=0&&m.bike<27?m.bike:26),188');
 edit(f,'...window.atlasRider()','...window.atlasRider(),bike:window.forgeBuild?.()??26');
 edit(f,'ODYSSEY  /','WORKS  /');
 edit(dir+'engine.js','const m = r.weight + r.bike,',`const model=r.forgeModel;
    const m = r.weight + r.bike + ForgeTunnel.spec(model).mass,`);
 const engine=dir+'engine.js';
 const factory=require('./aero.cjs'),table={sections:JSON.parse(read('unreal/forge/sections.json')),bars:JSON.parse(read('unreal/works/bars.json'))};
 const a=read(engine),start=a.indexOf('const area ='),end=a.indexOf('const resistance =',start);
 if(start<0||end<start)throw Error('Missing drag model');
 save(engine,'const ForgeTunnel=('+factory.toString()+')('+JSON.stringify(table)+');\nif(typeof window!=="undefined")window.ForgeTunnel=ForgeTunnel;\n'+a.slice(0,start)+'const area = ForgeTunnel.area(r,model);\n    '+a.slice(end));
 save(f,read(f)+'\n'+read('unreal/works/tunnel.js')+'\n'+read('unreal/works/optimizer.js'));
 edit(dir+'engine.js','(0.005 + g / 100)','((.005+ForgeTunnel.spec(model).crr) + g / 100)');
 for(const [file,a,b] of [
  ['release.js','dt, rider, drafting','dt, ForgeRider(rider), drafting'],
  ['studio.js','return Engine.speed(v, w, g, dt, rider);','return Engine.speed(v, w, g, dt, ForgeRider(rider));'],
  ['director.js','Pacing.solve(route, rider,','Pacing.solve(route, ForgeRider(rider),'],
  ['director.js','Pacing.simulate(route, rider,','Pacing.simulate(route, ForgeRider(rider),'],
  ['director.js','function keyPace() {\n  return JSON.stringify([','function keyPace() {\n  return JSON.stringify([window.forgeBuild?.()??26,']
 ])edit(dir+file,a,b);
 save(dir+'engine.js',read(dir+'engine.js')+'\nfunction ForgeRider(r){return {...r,forgeModel:window.forgeBuild?.()??26}}\n');
 edit(dir+'release.js','...directorResult(),','...directorResult(), buildCode:window.forgeBuild?.()??26,');
 edit(dir+'release.js','window.pulseStory?.mount(card,r);',"window.pulseStory?.mount(card,r);if(ForgeTunnel.valid(r.buildCode))add('p',card,ForgeTunnel.label(r.buildCode));");
 edit(h,"if(m.type==='profile'){",`if(m.type==='buildRegion'&&phone===s){require('./builder.cjs')(m,s,send);return}
  if(m.type==='profile'){`);
 edit(f,'function drop(reason){',`window.forgeSend=m=>{if(socket?.readyState!==1||!fresh())return false;socket.send(JSON.stringify(m));return true};
 function drop(reason){`);
 edit(f,"if(m.type==='ack'&&","if(m.type==='regionResult'){window.forgeResult(m);return}\n     if(m.type==='ack'&&");
 for(const file of ['builder.cjs','region.py'])save(runtime+file,read('unreal/forge/'+file));
 save(f,read(f)+'\n'+read('unreal/forge/terrain.js'));
};
