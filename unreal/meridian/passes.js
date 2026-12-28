// Optional local OSM climbs. Keep a rider's existing GPX terrain installation intact.
function meridianPasses(data){
 if(!data.length)return
 const existing=window.odRegions,regions=data.map(a=>new Atlas.Region(a.pack))
 window.odRegions=()=>{
  const all=existing?.()||Atlas.regions
  // User packs take precedence over the illustrative bundled examples.
  return [...all.slice(0,-1),...regions,...all.slice(-1)]
 }
 const library=document.createElement('details')
 library.id='mLibrary'
 library.innerHTML='<summary>Mountain passes <span style="color:#386d63;font-size:12px;margin-left:6px">ITALY &amp; FRANCE</span></summary><div id="mCards"></div><p style="font-size:12px">Simulated ascents with estimated grades. Roads © OpenStreetMap contributors, ODbL. Elevation from Copernicus DEM. See Offline terrain packs for credits.</p>'
 const style=document.createElement('style')
 style.textContent='#mLibrary{margin:14px 0 0;padding:12px 14px;background:#e5ebe1;border-radius:16px}#mLibrary summary{font-size:15px;font-weight:700;cursor:pointer}#mCards{display:grid;gap:10px;margin-top:12px}#mCards button{width:100%;display:block;text-align:left;position:relative;overflow:hidden;background:#103f39;color:#fcfcf6;padding:14px 15px 16px;border-radius:13px;min-height:108px}#mCards button:focus-visible{outline:3px solid #ff8643}#mCards span,#mCards strong{display:block;position:relative}#mCards strong{font-size:20px;line-height:1.1;font-weight:700;margin:7px 0}#mCards span{font-size:12px;line-height:1.4}#mCards span:first-of-type{font-size:10px;font-weight:700;letter-spacing:1.6px;color:#ffb67c}#mCards svg{position:absolute;right:0;bottom:0;height:100%;width:39%}#mCards button:hover{background:#17514a}'
 document.head.append(style)
 $('library').append(library)
 for(const a of data){
  const card=document.createElement('button')
  card.type='button';card.id='load-'+a.id
  const hs=Array.from(a.xml.matchAll(/<ele>([\d.]+)<\/ele>/g),m=>Number(m[1]))
  const profile=Array.from({length:111},(_,i)=>{
   const h=hs[Math.round(i*(hs.length-1)/110)]
   return [i,Math.round(98-72*(h-a.low)/Math.max(1,a.high-a.low))].join(',')
  }).join(' ')
  card.innerHTML='<svg aria-hidden="true" viewBox="0 0 110 100" preserveAspectRatio="none"><polygon points="0,100 '+profile+' 110,100" fill="#266257"/><polyline points="'+profile+'" stroke="#ffad65" stroke-width="1.5" fill="none"/></svg><span></span><strong></strong><span></span>'
  card.firstElementChild.nextElementSibling.textContent=a.country.toUpperCase()+'   /   CLIMB'
  card.querySelector('strong').textContent=a.name+' →'
  card.lastElementChild.textContent=(a.metres/1000).toFixed(2)+' km  ·  '+a.low+' to '+a.high+' m'
  card.onclick=()=>{
   if(inRide)return
   const before=route
   importGPX(a.xml)
   if(before===route)return
   route.origin='© OpenStreetMap contributors · filtered Copernicus DEM estimate'
   config.opposition=$('opposition').value='off'
   $('raceHint').hidden=true
   $('prompt').hidden=true
   preview()
   library.open=false
   $('routeCard').scrollIntoView({block:'start'})
  }
  $('mCards').append(card)
 }
}
