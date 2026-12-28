// A route index derived solely from the local elevation and land cover.
function meridianStops(a,r){
 const palette=['#cebd81','#58a574','#b4c6d3','#ad8b77','#59c5e8','#c2d560','#f6f8ff','#63cbb8']
 const names=['Open land','Woods','Built up','Rock','Water nearby','Fields','Snow','Wetland']
 const count=100,strip=[],best=new Map(),points=[]
 for(let i=0;i<count;i++){
  const t=(i+.5)/count
  if(!r){strip.push('#b0cebd');continue}
  const k=Math.round(t*(a.coords.length-1)),p=r.project(a.coords[k])
  const q=r.project(a.coords[k===a.coords.length-1?k-1:k+1])
  const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1
  const votes=new Array(8).fill(0)
  for(const m of [-240,-120,-50,0,50,120,240]){
   const x=Math.floor((p[0]-m*dy/length)*r.cols/r.width),y=Math.floor((p[1]+m*dx/length)*r.rows/r.height)
   if(x>=0&&y>=0&&x<r.cols&&y<r.rows)votes[r.data[y*r.cols+x]>>>13]++
  }
  const code=votes[4]>=2?4:votes.indexOf(Math.max(...votes))
  strip.push(palette[code])
  const score=votes[code]+Math.sin(Math.PI*t)*.25
  if(score>(best.get(code)?.score??2))best.set(code,{score,name:names[code],t,colour:palette[code]})
 }
 const hi=a.heights.reduce((j,h,i)=>h>a.heights[j]?i:j,0)
 if(a.heights.length>1)points.push({name:'High point',t:hi/(a.heights.length-1),colour:'#ff8949'})
 for(const stop of Array.from(best.values()).sort((a,b)=>(b.name==='Water nearby')-(a.name==='Water nearby')||b.score-a.score)){
  if(points.length<5&&points.every(p=>Math.abs(p.t-stop.t)>.055))points.push(stop)
 }
 return {strip,points:points.sort((a,b)=>a.t-b.t)}
}
if(typeof module!=='undefined')module.exports=meridianStops
else window.Meridian=(()=>{
 const panel=document.createElement('details')
 panel.id='meridian'
 panel.style.cssText='color:#fff;border-top:1px solid #ffffff36;margin-top:12px;padding-top:9px'
 panel.innerHTML='<summary>Explore the route</summary><div style="font-size:13px;line-height:1.45;margin:9px 0" id="mLayers"></div><div style="display:flex;height:9px;overflow:hidden;border-radius:6px" id="mStrip"></div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px" id="mJumps"></div><p id="mSource" style="color:#bcd6cf;font-size:11px;line-height:1.55;margin:8px 0 0"></p>'
 $('scout').append(panel)
 let layersOnPC=null,region=null
 function layers(m){
  layersOnPC=m
  const labels=[region?'Terrain pack':route.coords?.length?'GPS track':'Elevation profile']
  if(m?.satellite)labels.push('Satellite colour on PC')
  if(m?.roads)labels.push('Road map on PC')
  $('mLayers').textContent=labels.join('  ·  ')
  $('mSource').textContent=(region?'Nearby cover is sampled every 1% of the route. ESA WorldCover 2021. ':'')+
   (m?.satellite?'Colour from Sentinel-2 or local imagery. ':'')+(m?.roads?'Roads © OpenStreetMap contributors. Data coverage varies.':'')
 }
 function update(){
  if(view||inRide||!route?.heights?.length)return
  const a=route
  region=a.coords?.length>1&&(window.odRegions?.()||Atlas.regions).find(r=>a.coords.every(p=>r.contains(p)))
  const {strip,points}=meridianStops(a,region)
  $('mJumps').replaceChildren()
  $('mStrip').replaceChildren()
  if(region)for(const colour of strip){
   const line=document.createElement('span')
   line.style.cssText='flex:1;background:'+colour
   $('mStrip').append(line)
  }
  for(const {name,t,colour} of points){
   const b=document.createElement('button')
   b.type='button'
   b.textContent=name+' · '+(a.len*t/1000).toFixed(1)+' km'
   b.style.cssText='background:#22534a;color:white;font-size:13px;padding:8px 11px;min-height:40px;border-left:4px solid '+colour
   b.onclick=()=>{
    if(view||inRide||scout.course!==a||route!==a)return
    stopScout();scout.pos=a.len*t;scoutDraw()
    $('world').scrollIntoView({block:'center'})
   }
   $('mJumps').append(b)
  }
  layers(layersOnPC)
 }
 update()
 return {update,layers}
})()
