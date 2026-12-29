// Compose silent in-game captures. The two columns use identical central
// crops and shot presets. No frame interpolation or added road detail.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {dest,roadside,pair:versions,landscapes,atmosphere,streets,identity,shots}=require('./review.cjs')
const geo=identity?require('../identity/shots.cjs'):null
const nameOfFilm=identity?'Identity.mp4':streets?'Streets.mp4':atmosphere?'Atmosphere.mp4':landscapes?'Landscapes.mp4':roadside?'Roadside.mp4':'Tarmac.mp4'
const ff=process.env.FFMPEG||'ffmpeg'
function go(...args){
 execFileSync(ff,['-hide_banner','-loglevel','error','-nostdin','-y',...args],{windowsHide:true,cwd:dest})
}
const cuts=[
 ['city','Cape Town','DAYLIGHT     /     RIDER VIEW',true],
 ['peak','Chapman’s Peak','GOLDEN HOUR     /     CHASE',true],
 ['stelvio','Passo dello Stelvio','ASCENT     /     REAR WHEEL',true],
 ['rain','Cape Town','RAIN     /     RIDER VIEW',true],
 ['water','Cape Town','RAIN     /     FORK CAMERA',false],
 ['summit','Passo dello Stelvio','ITALY     /     FORK CAMERA',false],
 ['fork','Chapman’s Peak','SOUTH AFRICA     /     FORK CAMERA',false]
]
if(roadside){
 cuts[4][2]='RAIN     /     LEFT VERGE'
 cuts[5][2]='ITALY     /     LEFT VERGE'
 cuts[6][2]='SOUTH AFRICA     /     RIGHT VERGE'
}
if(landscapes){
 cuts[1]=['avenue','Under the pines','CAPE TOWN     /     CHASE',true]
 cuts[2][2]='ASCENT     /     RIDER VIEW'
 cuts[3]=['promenade','Atlantic promenade','CAPE TOWN     /     RIDER VIEW',true]
 cuts[4][1]='Atlantic promenade'
 cuts[5][2]='ITALY     /     CHASE'
 cuts[6][2]='GOLDEN HOUR     /     RIDER VIEW'
}
if(atmosphere){
 cuts.splice(0,cuts.length,
  ['city','Chapman’s Peak','GOLDEN HOUR     /     KM 80',true],
  ['avenue','Cape Peninsula','DAYLIGHT     /     KM 30',true],
  ['stelvio','Passo dello Stelvio','DAYLIGHT     /     ITALY',true],
  ['promenade','Atlantic promenade','DUSK     /     KM 108',true],
  ['fork','Atlantic coast','GOLDEN HOUR     /     KM 95',false],
  ['summit','Open country','DAYLIGHT     /     KM 20',false],
  ['water','Chapman’s Peak','GOLDEN HOUR     /     RIGHT VERGE',false])
}
if(streets){
 cuts.splice(0,cuts.length,
  ['city','City streets','CAPE TOWN     /     DAYLIGHT',true],
  ['avenue','The high street','CAPE TOWN     /     DAYLIGHT',true],
  ['stelvio','Pavement cafés','GOLDEN HOUR     /     KM 72.6',true],
  ['promenade','Atlantic promenade','CAPE TOWN     /     DUSK',true],
  ['fork','The seafront','GOLDEN HOUR     /     CHASE',false],
  ['summit','The terrace','DAYLIGHT     /     CHASE',false],
  ['water','At street level','CAPE TOWN     /     LEFT VERGE',false])
}
if(identity)cuts.splice(0,cuts.length,...geo.cuts)
// Pick the same real time range on both sides, trimming the ends of long
// takes, e.g. when the PC was busy at a cut. Never stretch a ride to fit.
const duration=id=>id==='water'?4:5
function windowFor(id,pair){
 const inputs=(pair?versions:versions.slice(1)).map(f=>{
  const p=path.join(dest,f,id+'.rtp.json')
  if(!fs.existsSync(p)||!fs.existsSync(path.join(dest,f,id+'.mkv')))return []
  const a=JSON.parse(fs.readFileSync(p))
  return a.map(x=>((x[0]-a[0][0])>>>0)/90)
 })
 const length=duration(id)*1000
 const stop=Math.min(6800,...inputs.map(a=>a.at(-1)||6800))
 // If several windows have equally smooth delivery, frame the junction
 // arrival and the passing pedestrian at the end of the reel.
 const ideal=identity?(id==='avenue'?900:500):streets?({city:1150,avenue:100,promenade:900,stelvio:1500,water:2200})[id]??500:0
 let cost=Infinity,start=0
 if(stop<length)throw Error('Capture too short '+id)
 for(let ms=0;ms+length<stop;ms+=50){
  let score=Math.abs(ms-ideal)*1e-6
  for(const a of inputs)for(let i=1;i<a.length;i++){
   const gap=Math.min(ms+length,a[i])-Math.max(ms,a[i-1])
   score+=Math.max(0,gap-25)**2
  }
  if(score<cost){cost=score;start=ms}
 }
 return start/1000
}
function titles(){
 const time=s=>'0:00:'+s.toFixed(2).padStart(5,'0')
 let lines=[
  '[Script Info]','ScriptType: v4.00+','PlayResX: 1920','PlayResY: 1080','ScaledBorderAndShadow: yes',
  '[V4+ Styles]','Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  'Style: Main,Segoe UI,43,&H00FFFFFF,&H00FFFFFF,&H88333930,&H99000000,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1',
  '[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
 ]
 let t=0
 for(const [id,name,desc,pair] of cuts){
  const add=(x,y,fmt,str,seconds=duration(id)-.02)=>lines.push('Dialogue: 0,'+time(t)+','+time(t+seconds)+',Main,,0,0,0,,{\\fad(135,240)\\pos('+x+','+y+')'+fmt+'}'+str)
  const box=(x,y,w,h,c='261F0A',alpha='22',d)=>add(x,y,'\\p1\\1c&H'+c+'&\\1a&H'+alpha+'&','m 0 0 l '+w+' 0 '+w+' '+h+' 0 '+h,d)
  for(const left of (pair?[true,false]:[false])){
   const x=pair&&!left?1000:40
   box(x,40,identity?502:streets?420:landscapes?368:308,61,'302613')
   box(x,40,6,61,left?'EFDDBB':'5487FF','00')
   add(x+24,54,'\\fs29\\fsp1',identity?(left?'LIVING STREETS   10.5':'GEOGRAPHIC IDENTITY   10.6'):streets?(left?'ATMOSPHERE   10.4':'LIVING STREETS   10.5'):atmosphere?(left?'LANDSCAPES   10.3':'ATMOSPHERE   10.4'):landscapes?(left?'ROADSIDE   10.2':'LANDSCAPES   10.3'):roadside?(left?'TARMAC   10.1':'ROADSIDE   10.2'):(left?'MERIDIAN   10.0':'TARMAC   10.1'))
  }
  box(40,863,509,125,'302613','28',3.5)
  box(40,863,6,125,'5487FF','00',3.5)
  add(68,883,'\\fs22\\fsp2\\1c&H98B9FF&',desc,3.5)
  add(66,914,'\\fs45',name,3.5)
  if(streets&&id==='water'){
   box(1066,1006,817,45,'302613','29')
   add(1082,1013,'\\fs22','Map data © OpenStreetMap contributors    /    openstreetmap.org/copyright')
  }
  t+=duration(id)
 }
 return lines.join('\n')+'\n'
}
function encode(){
 if(streets)for(const [id,,,pair]of cuts){
  const [,metres,light,view,sky]=shots.find(s=>s[0]===id)
  for(const take of pair?versions:versions.slice(1)){
   const a=JSON.parse(fs.readFileSync(path.join(dest,take,id+'.json')))
   if(!a.fullCourse||Math.abs(a.start-metres)>=2||a.distanceM!==metres||a.sun!==light||a.cam!==view||a.weather!==sky)
    throw Error('Capture the matching route, light, weather and camera for '+take+'/'+id)
  }
 }
 if(atmosphere&&!streets&&JSON.parse(fs.readFileSync(path.join(dest,'atmosphere/summit.json'))).distanceM!==20000){
  throw Error('Capture the daylight chase on the 20 km section before encoding')
 }
 const segments=[]
 let prev=0
 for(const [id,,,pair]of cuts){
  const file='cut-'+id+'.mp4'
  const src=f=>{
   const take=f+'/'+id
   const ext=fs.existsSync(path.join(dest,take+'.mkv'))?'.mkv':'.webm'
   return ['-threads','3','-i',take+ext]
  }
  const start=windowFor(id,pair)
  const normalized='trim=start='+start+',setpts=PTS-STARTPTS,fps=60,trim=end_frame='+duration(id)*60+',setsar=1'
  // Matched framing. Keep the outside detail in frame on each turn.
  const x=identity?geo.stops[id][4]:streets?({city:120,avenue:832,promenade:858,stelvio:740})[id]??480:atmosphere?({city:262,avenue:304,promenade:462,stelvio:286})[id]??480:landscapes?({city:954,avenue:104,promenade:888,stelvio:326})[id]??480:roadside?({city:204,rain:284,peak:808,stelvio:118})[id]??480:480
  const half=normalized+',crop=960:1080:'+x+':0'
  const compare='[0:v]'+half+'[old];[1:v]'+half+'[new];[old][new]hstack=2:shortest=1,drawbox=x=958:y=0:w=4:h=1080:c=white@0.7:t=fill'
  const inputs=pair?versions.flatMap(src):src(versions[1])
  // Burn titles into the final encode, with one small input pair in memory.
  go(...inputs,'-an','-filter_complex_threads','3','-filter_complex',(pair?compare:'[0:v]'+normalized)+
     ',setpts=PTS+'+prev+'/TB,ass=tarmac.ass,setpts=PTS-STARTPTS[out]','-map','[out]',
     '-threads','3','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p',file)
  prev+=duration(id)
  console.log(id,'encoded',start)
  segments.push("file '"+file+"'")
 }
 fs.writeFileSync(path.join(dest,'cut.txt'),segments.join('\n'))
 go('-f','concat','-safe','1','-i','cut.txt','-an','-c','copy','-movflags','+faststart',nameOfFilm)
 go('-v','error','-xerror','-i',nameOfFilm,'-f','null','-')
}
if(require.main===module){
 fs.writeFileSync(path.join(dest,'tarmac.ass'),titles())
 encode()
}
module.exports={go,titles,cuts}
