// No network sockets or UE process. Exercise the staged Peloton adapter.
const suite=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {EventEmitter}=require('node:events');
const dir=path.resolve(__dirname,'../../out/ApexRuntime');
const staged=fs.existsSync(path.join(dir,'host.cjs'));
const test=staged?suite:suite.skip;
const host=staged?fs.readFileSync(path.join(dir,'host.cjs'),'utf8'):'';
function start(flags,installed=true){
 const sockets=[],launches=[],udp=new EventEmitter(),stdin=new EventEmitter();
 class WebSocketServer extends EventEmitter{
  constructor(options){super();this.options=options;sockets.push(this)}
 }
 udp.bind=()=>{};
 const deps={
  ws:{WebSocketServer},'node:dgram':{createSocket:()=>udp},
  'node:os':{networkInterfaces:()=>({sample:[{address:'192.168.1.12',family:'IPv4'}]})},
  'node:fs':{existsSync:()=>installed},
  'node:child_process':{spawn:(file,args)=>{launches.push([file,...args]);return new EventEmitter()}},
  './motion.cjs':require(path.join(dir,'motion.cjs')),
  './track.cjs':{...require(path.join(dir,'track.cjs')),prepare(){}}
 };
 vm.runInNewContext(host,{
  __dirname:dir,console:{log(){},warn(){}},Buffer,setInterval(){},clearInterval(){},
  process:{argv:['node','host','--ride',...flags],stdin,env:{}},
  require(name){
   if(Object.hasOwn(deps,name))return deps[name];
   if(['node:crypto','node:path','node:url'].includes(name))return require(name);
   throw Error('Unexpected dependency '+name);
  }
 });
 sockets[1].emit('listening');
 const renderer=Object.assign(new EventEmitter(),{readyState:1,send(){}});
 sockets[0].emit('connection',renderer);
 const ready=()=>udp.emit('message',Buffer.alloc(4),{port:10197,address:'127.0.0.1'});
 return {sockets,launches,stdin,ready};
}
test('PC demo binds locally and opens one Apex viewer only after the renderer handshake',()=>{
 const {sockets,launches,ready}=start(['--demo','--hd']);
 assert.equal(sockets[1].options.host,'127.0.0.1');
 assert.equal(launches.length,1);
 assert.equal(launches[0][0],path.resolve(dir,'../Apex90/Saved/Atlas/Windows/Pass/Binaries/Win64/PassClear.exe'));
 assert.ok(launches[0].includes('-PassData='+path.resolve(dir,'../Apex90/Saved')));
 assert.ok(!launches[0].includes('-ClassicRider'));
 ready();ready();
 assert.equal(launches.length,2);
 assert.match(launches[1][2],/apex-client\/assets\/index\.html#pass=127\.0\.0\.1-\d{8}$/);
});
test('phone host keeps the viewer free and D can still open the desktop',()=>{
 const {launches,sockets,stdin,ready}=start(['--lan','--eco']);
 ready();
 assert.equal(sockets[0].options.host,'127.0.0.1');
 assert.equal(sockets[1].options.host,'192.168.1.12');
 assert.equal(launches.length,1);
 assert.ok(launches[0].includes('-Eco'));
 stdin.emit('data','d\n');
 assert.equal(launches.length,2);
});
test('classic flag reaches Unreal, missing executable cannot start a different project',()=>{
 assert.ok(start(['--classic']).launches[0].includes('-ClassicRider'));
 assert.throws(()=>start([],false),/Missing Apex/);
});
