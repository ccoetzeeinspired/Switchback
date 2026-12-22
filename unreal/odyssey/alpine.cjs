// Optional local asset. Keep rider imports and the saved regional pack independent.
module.exports=({dir,read,save})=>{
 const fs=require('node:fs');
 if(!fs.existsSync('out/Umbrail.gpx')||!fs.existsSync('out/Umbrail.json'))return;
 const track=read('out/Umbrail.gpx'),pack=JSON.parse(read('out/Umbrail.json'));
 const file=dir+'link.js';
 const link=read(file).replace('odysseyProfile(a,Atlas.regions)','odysseyProfile(a,window.odRegions?.()||Atlas.regions)');
 save(file,link+'\n;('+mount.toString()+')('+JSON.stringify(track)+','+JSON.stringify(pack)+');\n');
};
function mount(gpx,pack){
 const alpine=new Atlas.Region(pack);
 window.odRegions=()=>[...Atlas.regions.slice(0,-1),alpine,Atlas.regions.at(-1)];
 $('odLibrary').insertAdjacentHTML('beforebegin',`<section class="card" style="margin:14px 0;background:#123d37;color:#fff">
 <small style="letter-spacing:2px;color:#ffc38c">SWITZERLAND · OFFLINE</small>
 <h2 style="color:white;margin:6px 0">Via Pass Umbrail</h2>
 <p>7.06 km · Alpine descent · 2,500 to 1,900 m</p>
 <button id="odAlps" style="width:100%;background:#ff844b;color:#0b2925">Load descent →</button>
 <details style="font-size:13px"><summary>Map and elevation sources</summary>
 Road © OpenStreetMap contributors, ODbL. Surface heights estimated from Copernicus DEM. Scenery is illustrative. For simulation only. See Offline terrain packs for credits.</details>
 </section>`);
 $('odAlps').onclick=()=>{
  if(inRide)return;
  const last=route;
  importGPX(gpx);
  if(last===route)return;
  route.origin='© OpenStreetMap contributors · Copernicus DEM estimate';
  config.opposition=$('opposition').value='club';
  config.camera=$('camera').value='chase';
  $('raceHint').hidden=false;
  $('pcSun').value='0';$('pcWeather').value='0';
  $('prompt').hidden=true;
  preview();
  $('launch').scrollIntoView({behavior:'smooth',block:'center'});
 };
}
