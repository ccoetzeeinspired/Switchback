// A closed fictional circuit with a long east-west axis, two rising sectors
// and opposing straights. GPX import resamples this to uniform chainage.
function circuit(){
 const pts=[],pi=Math.PI;
 for(let i=0;i<=1200;i++){
  const q=2*pi*i/1200;
  const x=-1120*Math.cos(q),y=490*Math.sin(q)+90*Math.sin(2*q);
  const h=360+20*Math.sin(q)+12*Math.sin(2*q)+7*Math.cos(3*q);
  const lat=44+y/111195,lon=5+x/(111195*Math.cos(44*pi/180));
  pts.push('<trkpt lat="'+lat.toFixed(7)+'" lon="'+lon.toFixed(7)+'"><ele>'+h.toFixed(2)+'</ele></trkpt>');
 }
 return '<?xml version="1.0"?><gpx version="1.1" creator="Switchback"><trk><name>Compass Circuit</name><trkseg>'+pts.join('')+'</trkseg></trk></gpx>';
}
module.exports=circuit;
