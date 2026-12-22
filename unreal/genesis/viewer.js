import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const stage=document.querySelector('main'),status=document.querySelector('#status');
const r=new THREE.WebGLRenderer({alpha:true,antialias:true});
r.setPixelRatio(Math.min(2,devicePixelRatio));
r.toneMapping=THREE.ACESFilmicToneMapping;
r.toneMappingExposure=1.04;
stage.append(r.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(29,1,.005,50);
const env=new THREE.PMREMGenerator(r);
scene.environment=env.fromScene(new RoomEnvironment(),.04).texture;
env.dispose();
const key=new THREE.DirectionalLight(0xffead4,2.1);key.position.set(-1,4,2);scene.add(key);
const control=new OrbitControls(camera,r.domElement);
control.minDistance=.12;control.maxDistance=14;control.maxPolarAngle=Math.PI*.96;
const draw=()=>r.render(scene,camera);
control.addEventListener('change',draw);
const views=[
 ['Studio',[.025,.535,0],[.39,.13,1],1.36,2.1],
 ['Profile',[.025,.53,0],[0,.03,1],1.23,2.08],
 ['Drive',[-.24,.28,.06],[-.27,.18,1],.51,.85],
 ['Front brake',[.55,.336,-.051],[.5,.22,-1],.35,.39],
 ['Cockpit',[.446,.902,0],[-.65,.58,1],.48,.68],
 ['Saddle',[-.19,.946,0],[-.66,.44,-1],.34,.48]];
let selected=0;
function shot(i){
 selected=i;
 const [,target,ray,h,w]=views[i];
 const distance=Math.max(h,w/camera.aspect)/(.515)+.09;
 control.target.set(...target);
 camera.position.set(...ray).normalize().multiplyScalar(distance).add(control.target);
 control.update();draw();
}
function choices(id,items,fn){
 const parent=document.getElementById(id);
 const buttons=items.map(([title,color],i)=>{
  const button=document.createElement('button');button.title=title;button.setAttribute('aria-label',title);
  if(id==='paints')button.style.setProperty('--paint',color);else button.textContent=title;
  button.onclick=()=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));fn(i)};
  parent.append(button);return button;
 });
 buttons[0].click();
}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;
 r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();shot(selected);
}
new ResizeObserver(resize).observe(stage);resize();
const bytes=Uint8Array.from(atob('BIKE_DATA'),ch=>ch.charCodeAt(0));
new GLTFLoader().parse(bytes.buffer,'',g=>{
 scene.add(g.scene);
 const paints=new Set();
 g.scene.traverse(m=>{if(m.material?.name.includes('Kiln red'))paints.add(m.material)});
 if(!paints.size)throw Error('Missing paint');
 const colours=[['Kiln red','#ff420e'],['Racing green','#006852'],['Cobalt','#2857d1'],['Pearl','#f8f4df'],['Graphite','#34353c']];
 choices('paints',colours,i=>{
  document.getElementById('colour').textContent=colours[i][0];
  for(const m of paints)m.color.set(colours[i][1]);draw();
 });
 choices('shots',views,shot);
 status.hidden=true;
},e=>{status.textContent='Model unavailable';console.error(e)});
