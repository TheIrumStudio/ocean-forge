import * as T from 'three';
import {finishPass} from './film.js';
import {Band,randomStream} from './spectrum.js';
import {noiseMap,environment,viewSky} from './horizon.js';
import {vessel} from './ship.js';
import {ocean,spray} from './sea.js';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const $=s=>document.querySelector(s),canvas=$('canvas'),boot=$('#boot');
let timer;
function hint(s){clearTimeout(timer);$('#hint').textContent=s;$('#hint').classList.add('show');timer=setTimeout(()=>$('#hint').classList.remove('show'),3100)}
async function main(){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);renderer.autoClear=false;
 renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
 const camera=new T.PerspectiveCamera(34,1,.13,4200),reflectCam=camera.clone();
 const world=new T.Scene(),effects=new T.Scene();
 const large=new Band(184,.64,.105,1.47,372),small=new Band(23,.082,.97,12,602);
 const rt=new T.WebGLRenderTarget(768,512,{minFilter:T.LinearFilter});
 const U={};
 for(const [k,value] of Object.entries({
    custom:+OCEAN.custom, hullScale:new T.Vector2(OCEAN.length/52,OCEAN.beam/11.78), wakeGain:OCEAN.wake,
    t:0,travel:0,sea:1,px:800,sun:new T.Vector3(),storm:0,dusk:0,grain:noiseMap(),impact:0,flash:0,
    displace1:large.disp,displace2:small.disp,normal1:large.norm,normal2:small.norm,
    mirror:rt.texture,mirrorMatrix:new T.Matrix4()
 }))U[k]={value};
 const paint=environment(renderer,U),film=finishPass(renderer,U);
 const {boat,body,shade}=await vessel(U,renderer);
 const sky=new T.Mesh(new T.SphereGeometry(3200,40,25),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
   fragmentShader:viewSky+'varying vec3 d;void main(){vec3 dir=normalize(d);dir.y=max(.0004,dir.y);gl_FragColor=vec4(sky(dir,.15),1.);}'}));
 sky.renderOrder=-10;
 world.add(sky,ocean(U));effects.add(spray(U));
 const rainGeo=new T.BufferGeometry(),rainPos=[],rng=randomStream(1234);
 for(let k=0;k<13800;k++){
   let x=rng()*91,y=rng()*54,z=rng()*91;
   rainPos.push(x,y,z,x,y+.54,z)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(rainPos,3));
 const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
   vertexShader:`uniform float t;varying float a;void main(){
    float endp=mod(float(gl_VertexID),2.);
    vec3 p=position-vec3(0.,.54*endp,0.)-vec3(9.,28.,-1.2)*t;
    p=mod(p+vec3(45.,0.,45.)-cameraPosition,vec3(91.,54.,91.))-vec3(45.,22.,45.)+cameraPosition;
    p+=endp*vec3(.18,.54,-.024);a=smoothstep(0.,1.,p.y)*(1.-smoothstep(8.,38.,length(cameraPosition-p)));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.83,.94,1.,a*.28);}'}));
rain.frustumCulled=false;effects.add(rain);
 let dirtySurface=true,mode=0,paused=reduced.matches,orbit=false;
 let time=3.14,dist=0,dirty=true,ratio=1,quality=1;
 let yaw=.51,tilt=.124,radius=77,focus=5.77,view=0;
 const views=[[.51,.124,77,5.77,'전경'],[.93,-.024,70,7.92,'수면'],[-2.46,.212,71,5.72,'선미'],[.32,.44,47,7.4,'조타실'],[-.85,1.06,78,1.4,'상공']];
 let target=[yaw,tilt,radius,focus];
 function setView(n){view=n;target=views[n].slice(0,4);setOrbit(false);hint(views[n][4]);dirty=true}
 function resize(){
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
   camera.aspect=w/h;camera.fov=2*Math.atan(.3*Math.max(1,1.64/camera.aspect))*180/Math.PI;
   camera.updateProjectionMatrix();
   ratio=Math.min(devicePixelRatio,Math.sqrt(3400000/w/h))*quality;
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   film.resize(canvas.width,canvas.height);
   rt.setSize(Math.max(1,Math.floor(canvas.width*.56)),Math.max(1,Math.floor(canvas.height*.56)));
   U.px.value=.5*canvas.height/Math.tan(camera.fov*Math.PI/360);dirty=true
 }
 resize();addEventListener('resize',resize);
 function skyMode(n){
    mode=n;dirtySurface=true;U.storm.value=+(n===2);U.dusk.value=+(n===1);
    rain.visible=n===2;
    U.sea.value=[1.17,.88,1.89][n]*OCEAN.waves;
    U.sun.value.set(...[[-.849,.314,-.47],[-.79,.115,-.63],[.41,.27,-.81]][n]).normalize();
    for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',Number(b.dataset.mode)===n);
    renderer.autoClear=true;paint();shade();renderer.autoClear=false;dirty=true;
 }
 skyMode(OCEAN.weather);
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>skyMode(+b.dataset.mode);
 function setOrbit(v){orbit=v;$('#orbit').setAttribute('aria-pressed',v)}
 $('#orbit').onclick=()=>setOrbit(!orbit);
 $('#home').onclick=()=>setView(0);
 $('#view').onclick=()=>setView((view+1)%views.length);
 function displayPause(){
  const b=$('#pause');
  b.setAttribute('aria-label',paused?'재생':'일시 정지');b.title=b.ariaLabel+' · Space';
  b.querySelector('svg').innerHTML=paused?'<path d="M6 4l13 8-13 8Z" fill="currentColor"/>':'<path d="M8 5v14m8 0V5" stroke-width="3"/>'
 }
 displayPause();
 $('#pause').onclick=()=>{paused=!paused;if(paused)setOrbit(false);displayPause();dirty=true};
 $('#clean').onclick=()=>{document.body.classList.toggle('hidden');dirty=true};
 $('#full').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{hint('전체 화면을 지원하지 않는 브라우저입니다')}
 };
 document.onfullscreenchange=()=>{$('#full').setAttribute('aria-pressed',!!document.fullscreenElement)};
 addEventListener('keydown',e=>{
   if(document.querySelector("dialog[open]"))return;
   if(e.metaKey||e.altKey||e.ctrlKey)return;
   const key=e.key.toLowerCase();
   if(key===' '&&e.target.tagName==='BUTTON')e.target.blur();
   const act={h:'clean',' ':'pause',f:'full',r:'home',c:'view',o:'orbit'}[key];
   if(act){e.preventDefault();$('#'+act).click()}
   if(key==='p')$('#stats').hidden=!$('#stats').hidden;
   if(key==='escape')document.body.classList.remove('hidden');
   if(['1','2','3'].includes(key))skyMode(Number(key)-1)
 });
 const pts=new Map();let pinch=0,moved=0;
 const separation=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 const zoom=f=>{target[2]=T.MathUtils.clamp(target[2]*f,33,166);dirty=true};
 canvas.onpointerdown=e=>{
  pts.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);
  if(pts.size===2)pinch=separation();
  moved=0;setOrbit(false);$('#hint').classList.remove('show')
 };
 canvas.onpointermove=e=>{
   const p=pts.get(e.pointerId);if(!p)return;
   const x=e.x-p.x,y=e.y-p.y;moved+=Math.hypot(x,y);pts.set(e.pointerId,e);
   if(pts.size===2){const d=separation();zoom((pinch+1)/(d+1));pinch=d}
   else{
     target[0]-=x*.005;target[1]=T.MathUtils.clamp(target[1]+y*.004,-.029,1.39)
   }
   dirty=true
 };
 canvas.onpointercancel=e=>pts.delete(e.pointerId);
 canvas.onpointerup=e=>{pts.delete(e.pointerId);if(moved<6)document.body.classList.remove('hidden')};
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?.035:.0015),-.34,.34)))};
 function surface(dt,init){
   const a=U.sea.value;
   large.update(time,1.27);small.update(time,1.14);
   U.travel.value=dist;U.t.value=time;
   const {x:sx,y:sz}=U.hullScale.value;
   const H=(x,z)=>large.height(x*sx+dist,z*sz)*a;
   let y=0,rz=0,rx=0;
   for(const x of [-18,-9,0,9,18]){
     let port=H(x,-4.8),star=H(x,4.8);
     y+=(port+star)*.1;rz+=(port+star)*.5*x/810;rx+=(port-star)/48;
   }
   rz*=OCEAN.motion/sx;
   rx*=OCEAN.motion/sz;
   const k=init?1:1-Math.exp(-dt*3.25);
   body.position.y+=(y*OCEAN.motion-(OCEAN.custom?0:.125)-body.position.y)*k;
   body.rotation.z+=(T.MathUtils.clamp(rz*1.21,-.32,.32)-body.rotation.z)*k;
   body.rotation.x+=(T.MathUtils.clamp(rx*.81,-.19,.19)-body.rotation.x)*k;
   U.impact.value=T.MathUtils.clamp(.61+(H(22,1)-body.position.y-rz*22*sx)*.48,.08,1.46)
 }
 let first=true,last=0,frames=0,spent=0,acc=0;
 document.addEventListener('visibilitychange',()=>{last=performance.now();dirty=true});

 function frame(now){
  const elapsed=(now-last)*.001,dt=Math.max(0,Math.min(elapsed,.075));last=now;
  if(document.hidden)return;
  if(orbit){target[0]+=dt*.087;dirty=true}
  if(paused&&!dirty)return;
  if(!paused){time+=dt;dist+=dt*6.75}
  let s=first?1:1-Math.exp(-dt*11);
  let dif=target[0]-yaw;
  yaw+=Math.atan2(Math.sin(dif),Math.cos(dif))*s;
  tilt+=(target[1]-tilt)*s;radius+=(target[2]-radius)*s;focus+=(target[3]-focus)*s;
  dirty=Math.abs(Math.sin(target[0]-yaw))+Math.abs(target[1]-tilt)+Math.abs(target[2]-radius)+Math.abs(target[3]-focus)>.0002;
  acc+=dt;
  if(first||(!paused&&acc>.014)||dirtySurface){surface(acc,first||paused);acc=0;dirtySurface=false}
  const f=focus+.108*Math.sin(.67*time),h=Math.max(3.2,f+radius*Math.sin(tilt)+Math.sin(.48*time)*.31);
  const center=radius*.026*Math.sin(2*yaw);
  camera.position.set(center+radius*Math.cos(tilt)*Math.sin(yaw),h,radius*Math.cos(tilt)*Math.cos(yaw));
  camera.lookAt(center,f,0);
  reflectCam.copy(camera);reflectCam.position.y=-h;reflectCam.lookAt(center,-f,0);
  reflectCam.updateMatrixWorld();
  U.mirrorMatrix.value.multiplyMatrices(reflectCam.projectionMatrix,reflectCam.matrixWorldInverse);
  renderer.setRenderTarget(rt);renderer.clear();U.mirrorPass.value=1;renderer.render(boat,reflectCam);
  U.mirrorPass.value=0;film.begin();
  renderer.render(world,camera);renderer.render(boat,camera);renderer.render(effects,camera);
  U.flash.value=mode===2&&!reduced.matches ? .24*Math.exp(-Math.pow((time%13.7-8.1)*5.,2)):0;
  film.end();
  if(first){
    boot.classList.add('done');boot.setAttribute('aria-hidden','true');
    hint(matchMedia('(pointer:coarse)').matches?'드래그로 회전  ·  두 손가락으로 확대':'드래그로 회전  ·  스크롤로 확대  ·  H로 화면만 보기');
    first=false
  }
  if(!paused&&elapsed>0&&elapsed<.5){spent+=elapsed;frames++}
  if(frames>0&&frames%20===0){
    $('#stats').textContent=Math.round(frames/spent)+' FPS  ·  '+canvas.width+' × '+canvas.height;
  }
  if(frames===80){
    const fps=frames/spent;
    if(fps<28&&quality>.68){quality*=.82;resize()}
    frames=0;spent=0;
  }
 }
 function next(now){try{frame(now);requestAnimationFrame(next)}catch(e){failure(e)}}
 next(performance.now());
}
function failure(e){
 console.error(e);boot.classList.remove('done');boot.removeAttribute('aria-hidden');
 boot.innerText='장면을 불러오지 못했습니다. WebGL 2가 활성화된 브라우저에서 열어 주세요.\n'+String(e).slice(0,480);
}
$('#license').onclick=()=>document.querySelector('dialog').showModal();
main().catch(failure);
