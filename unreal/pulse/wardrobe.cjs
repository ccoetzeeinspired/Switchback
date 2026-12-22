// Only change the name and tactic on freshly created AI slots.
function setupPeloton(){
 const host=document.getElementById('horizon');
 if(!host||document.getElementById('sbGroup')||Race.roster.length!==8)return;
 const factory=Race.roster.map(([name,role])=>[name,role]);
 const roles=[...new Set(factory.map(x=>x[1]))],key='pulse.groups.v1';
 const valid=text=>typeof text==='string'&&text.length<=18&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M} .’'\-]*$/u.test(text);
 const clean=list=>Array.isArray(list)&&list.length===8&&list.every(r=>Array.isArray(r)&&r.length===2&&valid(r[0])&&r[0].trim()===r[0]&&roles.includes(r[1])&&r[0].toLowerCase()!=='you')&&new Set(list.map(r=>r[0].toLowerCase())).size===8;
 const groups=[{name:'Original riders',list:factory}];
 let active=0;
 try{
  const stored=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(stored?.groups)){
   for(const entry of stored.groups.slice(0,8)){
    if(valid(entry?.name)&&clean(entry.list)&&!groups.some(g=>g.name.toLowerCase()===entry.name.toLowerCase()))groups.push({name:entry.name,list:entry.list});
   }
   active=Math.max(0,groups.findIndex(g=>g.name===stored.active));
  }
 }catch{}
 const start=Race.start;
 Race.start=function(...args){
  const state=start(...args);
  if(state&&active)for(const rider of state.field)[rider.name,rider.role]=groups[active].list[rider.id];
  return state;
 };
 function make(type,parent,text){
  const el=document.createElement(type);
  if(text)el.textContent=text;
  parent.append(el);
  return el;
 }
 const box=make('details',host);box.id='sbGroup';
 const summary=make('summary',box);
 make('p',box,'Choose a group for your next race. Each rider keeps their bike, kit and weight. Save under another name to create a new group.');
 const picker=make('select',make('label',box,'Saved groups'));
 const title=make('input',make('label',box,'Group name'));
 title.maxLength=18;title.placeholder='Sunday club';title.autocomplete='off';
 const rows=Race.roster.map(([,,weight,color],i)=>{
  const row=make('div',box);row.className='sbPair';
  const badge=make('span',row,String(21+i));
  badge.style.borderLeft='6px solid #'+color.toString(16).padStart(6,'0');
  badge.title=weight+' kg';
  const name=make('input',row),role=make('select',row);
  name.maxLength=18;name.autocomplete='off';name.setAttribute('aria-label','Rider '+(21+i));
  role.setAttribute('aria-label','Role '+(21+i));
  for(const value of roles)role.add(new Option(value,value));
  return {name,role};
 });
 const tools=make('div',box);tools.className='sbActions';
 const apply=make('button',tools,'Save and use'),reset=make('button',tools,'Use originals');
 apply.type=reset.type='button';
 const message=make('p',box);message.setAttribute('role','status');
 function show(){
  summary.textContent='Peloton · '+groups[active].name;
  picker.replaceChildren();
  groups.forEach((g,i)=>picker.add(new Option(g.name,String(i))));
  picker.value=String(active);title.value=active?groups[active].name:'';
  rows.forEach(({name,role},i)=>{[name.value,role.value]=groups[active].list[i]});
 }
 function choose(index){
  if(inRide)return;
  active=index;
  show();
  try{
   localStorage.setItem(key,JSON.stringify({groups:groups.slice(1),active:groups[active].name}));
   message.textContent='Next race · '+groups[active].name;
  }catch{message.textContent='Selected for this session. Local storage unavailable.'}
 }
 picker.onchange=()=>choose(+picker.value);
 reset.onclick=()=>choose(0);
 apply.onclick=()=>{
  if(inRide)return;
  const name=title.value.trim(),list=rows.map(r=>[r.name.value.trim(),r.role.value]);
  if(!valid(name)||!clean(list)){
   message.textContent='Enter a group name and eight distinct rider names. Use letters, numbers, spaces, dots, apostrophes or hyphens. You is reserved.';
   return;
  }
  let i=groups.findIndex(g=>g.name.toLowerCase()===name.toLowerCase());
  if(i===0){message.textContent='Choose another group name. The original group stays available.';return}
  if(i<0)i=groups.length;
  if(i>8){message.textContent='Eight groups saved. Use an existing name to update it.';return}
  groups[i]={name,list};choose(i);
 };
 show();
}
module.exports=({dir,read,save})=>{
 const file=dir+'link.js',css=dir+'link.css';
 save(file,read(file)+'\n;('+setupPeloton.toString()+')();\n');
 save(css,read(css)+`
#sbGroup{grid-column:1/-1;min-width:0;border-top:1px solid #d5b995;padding:12px 0 0}
#sbGroup summary{cursor:pointer;font-weight:700}
#sbGroup .sbPair{display:grid;align-items:center;gap:7px;grid-template-columns:34px minmax(0,1fr) minmax(100px,.8fr);margin:7px 0}
#sbGroup .sbPair span{padding:4px;font-size:13px;font-weight:700}
#sbGroup input,#sbGroup select{box-sizing:border-box;margin:0;min-height:44px;width:100%;min-width:0;padding:6px;border-radius:8px;font-size:15px;color:#103b35;background:#fff9f0}
#sbGroup label{display:block;margin:8px 0}
#sbGroup p{font-size:14px;line-height:1.45}
#sbGroup .sbActions{display:flex;gap:8px;flex-wrap:wrap}
#sbGroup button{min-height:44px;background:#103b35;color:white;padding:10px}
#sbGroup button+button{background:#fff9f0;color:#103b35}
`);
};
