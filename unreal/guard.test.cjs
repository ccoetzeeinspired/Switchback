const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const {guard,lease}=require('./guard.cjs');

function temporary(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'switchback-guard-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return dir;
}

test('native lease blocks stale commands, background arm and old sessions after resume',t=>{
 const root=path.join(process.env.LOCALAPPDATA||'', 'SwitchbackSDK');
 const sdk=fs.existsSync(root)&&fs.readdirSync(root).find(n=>n.startsWith('jdk-17'));
 const java=sdk?path.join(root,sdk,'bin','java.exe'):'java';
 const src=path.join(temporary(t),'Check.java');
 fs.writeFileSync(src,`
 class Check {
   static void check(boolean b){if(!b) throw new AssertionError();}
   public static void main(String[] args) {
     PassLease g=new PassLease();
     check(g.arm(5000,0,true)==0);
     check(g.arm(5000,999,true)==0);
     check(g.arm(5000,5000,false)==0);
     int first=g.arm(5000,4800,true);
     check(first>0);
     check(g.arm(5100,5000,true)==0);
     check(g.renew(first,6000,6100,6000));
     check(!g.renew(first,6100,7200,7000));
     check(!g.renew(first,9900,9900,9900));
     check(!g.fresh(9501,9500));
     g.clear();
     int second=g.arm(10000,9999,true);
     check(second>0 && second!=first);
     check(!g.renew(first,10000,10000,10000));
     check(g.renew(second,12000,12001,12000));
     check(!g.fresh(12002,7001));
     g.clear();
     check(!g.fresh(12005,12005));
   }
 }
 `+lease);
 const run=spawnSync(java,[src],{encoding:'utf8'});
 if(run.error?.code==='ENOENT')return t.skip('JDK 17 required');
 assert.equal(run.status,0,run.stderr);
});

function harness(t){
 const dir=temporary(t);
 const assets=path.join(dir,'assets');
 fs.mkdirSync(assets);
 const app=path.join(assets,'app.js'),link=path.join(assets,'link.js');
 fs.copyFileSync(path.resolve(__dirname,'../assets/app.js'),app);
 fs.copyFileSync(path.join(__dirname,'link.js'),link);
 guard(dir);
 const body=fs.readFileSync(app,'utf8');
 const controls=body.slice(body.indexOf('let passSession'),body.indexOf('function back()'));
 const render=body.slice(body.indexOf('function render(dt)'),body.indexOf('  if (dt) {',body.indexOf('function render(dt)')))+'\n}';
 const elements={};
 const loads=[];
 const context={
   running:false,inRide:true,real:true,connected:true,lastData:5000,performance:{now:()=>5000},
   window:{passLost:()=>context.pauseRide()},document:{hidden:false},
   passReady:()=>true,native:{
     armTrainer:()=>17,awake(){},target:(w,k)=>loads.push([w,k]),slope:(g,k)=>loads.push([g,k]),
     resetTrainer:()=>loads.push('reset')
   },
   $:k=>elements[k]??={pause(){},hidden:true},clearClickCommand(){},windLevel:0,
   tick(){},soundStart(){},statusMsg(){},testRoute:null,route:{len:100,heights:[0,1]},
   Engine:{grade:()=>2,load:()=>200},view:0,dist:1,gear:12,rider:{cap:200},base:()=>100,
   free:()=>false,offset:0,packetRate:0,num:x=>x,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
 };
 vm.runInNewContext(controls+render,context);
 return {context,loads,elements};
}
test('direct ERG and terrain changes require explicit arm and fresh stream',t=>{
 const {context:c,loads}=harness(t);
 c.resume();c.render(0);
 c.free=()=>true;c.nextSend=0;c.render(0);
 c.passReady=()=>false;c.nextSend=0;c.render(0);
 assert.equal(c.running,false);
 assert.deepEqual(loads,[[112,17],[200,17],'reset']);
});
test('stale power and lost foreground block direct changes, reset only once',t=>{
 for(const cause of ['power','background']){
   const {context:c,loads,elements}=harness(t);
   c.resume();
   if(cause==='power')c.lastData=1;else c.document.hidden=true;
   c.render(0);c.pauseRide();
   assert.deepEqual(loads,['reset']);
   assert.match(elements.pcAlert.textContent,/unconfirmed/);
   c.passResetConfirmed();
   assert.match(elements.pcAlert.textContent,/confirmed reset/);
 }
});
test('rejected native arm leaves rider paused',t=>{
 const {context:c,loads}=harness(t);
 c.native.armTrainer=()=>0;c.resume();c.render(0);
 assert.equal(c.running,false);assert.deepEqual(loads,[]);
});
