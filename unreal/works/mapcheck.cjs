// Manual online integration check. The first run caches two public GeoTIFFs.
// Run after staging Works, with no other region builds in progress.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),cache=path.join(root,'out/atlas');
const disk=fs.statfsSync(cache);
assert.ok(disk.bavail*disk.bsize>=8*1024**3,'Keep 8 GiB free before downloading');
const forest=require('../odyssey/routes.cjs').courses().find(t=>t.id==='forest');
const points=[...forest.xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/g)];
assert.ok(points.length>100);
const x=points.map(p=>Number(p[2])),y=points.map(p=>Number(p[1]));
const bounds=[Math.min(...x)-.045,Math.min(...y)-.04,Math.max(...x)+.045,Math.max(...y)+.04];
assert.ok(bounds[0]>=8&&bounds[2]<9&&bounds[1]>=48&&bounds[3]<49,'Expected one DEM and one cover tile');
const tiles=['Copernicus_DSM_COG_10_N48_00_E008_00_DEM.tif','ESA_WorldCover_10m_2021_v200_N48E006_Map.tif'];
const absent=tiles.filter(file=>!fs.existsSync(path.join(cache,file)));
function run(){
 const {status,error,stderr,stdout}=spawnSync('python',['-u','out/WorksRuntime/region.py',...bounds.map(String)],
  {cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:4000000,timeout:480000});
 if(error)throw error;
 assert.equal(status,0,stderr);
 const lines=stdout.trim().split(/\r?\n/);
 const pack=JSON.parse(lines.pop());
 const fetched=lines.filter(l=>l.startsWith('Fetching ')).map(l=>l.slice(9));
 return {pack,fetched};
}
console.log('Missing tiles before check',absent);
const {pack,fetched}=run();
assert.deepEqual(fetched,absent);
assert.equal(pack.format,'switchback-terrain-1');
assert.deepEqual(pack.bounds,bounds);
assert.ok([pack.rows,pack.cols].every(n=>Number.isInteger(n)&&n>=2&&n<=1600));
const bytes=Buffer.from(pack.grid,'base64');
assert.equal(bytes.length,2*pack.rows*pack.cols);
const types=new Set();let low=Infinity,high=-Infinity;
for(let i=0;i<bytes.length;i+=2){
 const word=bytes.readUInt16LE(i),h=(word&8191)-512;
 types.add(word>>>13);low=Math.min(low,h);high=Math.max(high,h);
}
assert.ok(types.has(1)&&types.size>1&&high>low+50,'Expected forest, varied cover and relief');
const cached=run();
assert.equal(cached.fetched.length,0);
assert.ok(cached.pack.grid===pack.grid,'Cached grid changed');
const added=absent.reduce((n,file)=>n+fs.statSync(path.join(cache,file)).size,0);
console.log({cols:pack.cols,rows:pack.rows,types:[...types],low,high,added,cacheHit:true});
