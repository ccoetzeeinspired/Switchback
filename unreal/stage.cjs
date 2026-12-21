const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const dir='out/pass/';
fs.mkdirSync(dir+'assets',{recursive:true});
fs.cpSync('assets',dir+'assets',{recursive:true});
for(const file of ['link.js','link.css'])fs.copyFileSync('unreal/'+file,dir+'assets/'+file);
function adapt(file,edits){
 let text=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 for(const [before,after] of edits){
   if(!text.includes(before))throw Error(file+': missing '+before);
   text=text.replace(before,after);
 }
 fs.writeFileSync(dir+file,text);
}
adapt('assets/index.html',[
 ["connect-src 'none'","connect-src ws://*:8999"],
 ['<title>Switchback 2.0.1</title>','<title>Switchback Pass · 3.0 RC1</title>'],
 ['</html>','<link rel="stylesheet" href="link.css"><script src="link.js"></script></html>']
]);
adapt('assets/release.css',[
 ['#live #video {','#live #pcVideo, #live #video {'],
 ['#live #road,\n  #live #video {','#live #road,\n  #live #pcVideo, #live #video {']
]);
adapt('assets/app.js',[
 ['function startRide() {',`function startRide() {
  if (!passReady()) { testRoute=null; return statusMsg("Wait for PC video or disconnect the PC link."); }`],
 ['function tick() {','function tick() { if(running && !passReady()){window.passLost();return;}'],
 ['function resume() {',`function resume() {
  if (!passReady()) return statusMsg("Wait for PC video.");`]
]);
adapt('assets/expedition.js',[
 ['Math.max(85, route.len / 115)', '(!$("pcVideo")?.hidden ? 72 : Math.max(85, route.len / 115))'],
 ['Math.min(48, route.len / 20)', 'Math.min(!$("pcVideo")?.hidden ? 14 : 48, route.len / 20)']
]);
adapt('assets/studio.js',[
 ['function showScene(a, d, grade) {','function showScene(a, d, grade) { if(window.passScene?.(a))return;']
]);
adapt('AndroidManifest.xml',[
 ['package="local.switchback.ride"','package="local.switchback.pass"'],
 ['android:name=".Ride"','android:name="local.switchback.ride.Ride"'],
 ['android:label="Switchback"','android:usesCleartextTraffic="true" android:label="Switchback Pass"'],
 ['<uses-sdk','<uses-permission android:name="android.permission.INTERNET"/><uses-sdk'],
 ['versionCode="21"','versionCode="30"'],
 ['versionName="2.0.1"','versionName="3.0.0-rc1"']
]);
require('./guard.cjs').guard(dir);
