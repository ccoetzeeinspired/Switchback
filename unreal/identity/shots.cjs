// Shared stops keep the offline viewer, native captures and film in sync.
// The keys refer to reusable recording slots. A light of 0 is daylight.
const stops={
 city:[26253,0,'eyes','Muizenberg station',98],
 avenue:[70,0,'eyes','The Cenotaph',0],
 promenade:[9604,0,'eyes','Boshof Gates',856],
 stelvio:[26377,0,'eyes','Het Posthuys',900],
 valley:[31390,0,'eyes','False Bay',454],
 fork:[26255,1,'chase','Muizenberg station'],
 summit:[31080,0,'chase','False Bay'],
 water:[108175,1,'eyes','Atlantic coast']
}
const lightNames=['Daylight','Golden hour','Dusk']
const rows=['city','avenue','promenade','stelvio','valley'].map(id=>{
 const [m,l,,title]=stops[id]
 return [id,title,(m/1000).toFixed(3)+' km · '+lightNames[l]]
})
const cuts=['city','avenue','stelvio','promenade','fork','summit','water'].map((id,i)=>{
 const [m,l,,title]=stops[id]
 return [id,title,lightNames[l].toUpperCase()+'     /     KM '+(m/1000).toFixed(2),i<4]
})
const localities=['City Centre','Mowbray','Bishopscourt','Tokai','False Bay','Simon’s Town','Southern peninsula','Western peninsula','Atlantic coast','Chapman’s Peak','Hout Bay','Atlantic coast','The Glen','Three Anchor Bay']
module.exports={stops,rows,cuts,localities}
