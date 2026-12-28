// Lower thirds for the local preview only. Times refer to edited demo clips.
const labels=[
 ['Cape Town','SOUTH AFRICA','City start'],
 ['False Bay','SOUTH AFRICA','Coastal road'],
 ['Cape Peninsula','SOUTH AFRICA','Southern loop'],
 ["Chapman’s Peak",'SOUTH AFRICA','Atlantic coast'],
 ['Pass Umbrail','SWITZERLAND','Descent'],
 ['Pass Umbrail','SWITZERLAND','Rider view'],
 ['Passo dello Stelvio','ITALY','Ascent'],
 ['Col du Tourmalet','FRANCE','Ascent']
]
module.exports=plan=>{
 const time=s=>'0:00:'+s.toFixed(2).padStart(5,'0')
 let title=String.raw`[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Place,Segoe UI,49,&H00FFFFFF,&H00FFFFFF,&H88333930,&H99000000,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Label,Segoe UI,23,&H0093BFFF,&H00FFFFFF,&H88333930,&H99000000,-1,0,0,0,100,100,1,0,1,0,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
 let start=0
 for(let i=0;i<plan.length;i++){
  const [name,country,road]=labels[i],end=start+plan[i][4]
  const line=(style,commands,text)=>'Dialogue: 0,'+time(start+.26)+','+time(Math.min(start+4.1,end-.55))+','+style+',,0,0,0,,{\\fad(230,360)'+commands+'}'+text+'\n'
  const rect=(width,col,opacity)=>line('Place','\\p1\\pos(72,882)\\1c&H'+col+'&\\1a&H'+opacity+'&','m 0 0 l '+width+' 0 '+width+' 122 0 122')
  title+=rect(504,'202419','35')+rect(6,'4885FF','00')
  title+=line('Label','\\pos(102,901)',country+'    /    '+road.toUpperCase())
  title+=line('Place','\\pos(100,928)',name)
  start=end
 }
 return title
}
