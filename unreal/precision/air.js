function airValue(id, fallback){
 const el=$(id)
 return el.value!==''&&el.checkValidity()?Number(el.value):fallback
}
function rideAir(){
 const mode=$('roadModel').value
 if(view||testRoute||raceState||dynamics.enabled||mode==='off'||(real&&mode!=='on'))return null
 return {temp:airValue('airTemp',18),rh:airValue('airHumidity',55)}
}
$('roadModel').value=['on','off'].includes(localStorage.roadModel)?localStorage.roadModel:'demo'
$('roadModel').onchange=e=>localStorage.roadModel=e.target.value
for(const [id,fallback] of [['airTemp',18],['airHumidity',55]]){
 const el=$(id)
 el.value=localStorage[id]??fallback
 el.value=airValue(id,fallback)
 el.onchange=()=>{el.value=airValue(id,fallback);localStorage[id]=el.value}
}
