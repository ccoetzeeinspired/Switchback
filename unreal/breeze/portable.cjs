// Standalone, local-only workshop. Embed the three stills but leave out movie files.
const path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../out/breeze-review');
const stills={};
for(const key of ['umbrail','summit','forest'])stills[key]='data:image/jpeg;base64,'+fs.readFileSync(path.join(out,key+'.jpg')).toString('base64');
const page=fs.readFileSync(path.join(out,'index.html'),'utf8')
 .replace(/<a id="worksDemo".*?<\/a>/,'<small>Offline edition</small>')
 .replace('<video controls playsinline muted loop></video>','<img id="still" alt="In-game frame preview" style="display:block;width:100%;border-radius:14px;margin:14px 0">')
 .replace("const video=document.querySelector('video');","const video=by('still');")
 .replace("video.poster=id+'.jpg';video.src=id+'.mp4';","video.src=stillImages[id];")
 .replace('<script>',()=>'<script>const stillImages='+JSON.stringify(stills)+';')
 .replace('Unreal · ride film','Unreal · ride preview')
 .replace('Films show one preset per frame. Custom parts appear in the illustration and in live Unreal rides.','Each still shows one preset. The garage illustration follows your parts selection.')
 .replace(/<article><small>Build your world.*?<\/article>/,'<article><small>Compare with a friend</small><p>Pick the same route, power, weight, position and wind. Exchange the three-digit build codes and check the splits. GPX files stay in your browser.</p></article>');
if(page.includes('breeze-client/assets')||page.includes("document.querySelector('video')"))throw Error('Workshop markup changed');
fs.writeFileSync(path.join(out,'Switchback Wind Lab.html'),page);
