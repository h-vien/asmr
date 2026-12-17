import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
{
const $ = id => document.getElementById(id);
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const lerp = (a,b,t) => a+(b-a)*t;
const smooth = (x,a,b) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };

// ---------- nhiễu 3D đơn giản ----------
const PERM = new Uint8Array(512); { const r=rng(12345); const p=[...Array(256).keys()]; for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]} for(let i=0;i<512;i++)PERM[i]=p[i&255]; }
const fade=t=>t*t*t*(t*(t*6-15)+10);
const grad=(h,x,y,z)=>{const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v)};
function noise(x,y,z){const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);const u=fade(x),v=fade(y),w=fade(z);
 const A=PERM[X]+Y,AA=PERM[A]+Z,AB=PERM[A+1]+Z,B=PERM[X+1]+Y,BA=PERM[B]+Z,BB=PERM[B+1]+Z;
 return lerp(lerp(lerp(grad(PERM[AA]&15,x,y,z),grad(PERM[BA]&15,x-1,y,z),u),lerp(grad(PERM[AB]&15,x,y-1,z),grad(PERM[BB]&15,x-1,y-1,z),u),v),
  lerp(lerp(grad(PERM[AA+1]&15,x,y,z-1),grad(PERM[BA+1]&15,x-1,y,z-1),u),lerp(grad(PERM[AB+1]&15,x,y-1,z-1),grad(PERM[BB+1]&15,x-1,y-1,z-1),u),v),w)}

// ---------- lưu trữ ----------
const KEY='ngoaytai.v1';
let save={n:1,found:{},served:0,bestClean:0,bestLong:0,bestScore:0};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s) save={...save,...s};}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};

// ---------- renderer ----------
const stage=$('stage'), cv=$('cv');
let renderer;
try{ renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); }
catch(e){ $('loading').textContent='Máy này chưa bật được đồ họa 3D (WebGL). Thử trình duyệt khác nha.'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0e0404);
scene.fog=new THREE.FogExp2(0x160605,.13);
const camera=new THREE.PerspectiveCamera(64,1,.015,30);
scene.add(camera);
const pmrem=new THREE.PMREMGenerator(renderer);
const envTex=pmrem.fromScene(new RoomEnvironment(),.04).texture;

// đèn soi gắn trên kính lúp
const lamp=new THREE.SpotLight(0xffe6c4,30,18,.8,.6,1.75);
lamp.position.set(.06,.1,.05); camera.add(lamp); lamp.target.position.set(0,0,-1); camera.add(lamp.target);
const fill=new THREE.PointLight(0xff8a70,2.2,4,1.6); camera.add(fill); fill.position.set(-.1,-.15,0);
scene.add(new THREE.HemisphereLight(0xffd6c2,0x3a0c0c,.22));

// ---------- ống tai ----------
const CURVE=new THREE.CatmullRomCurve3([V(0,.05,1.6),V(0,0,0),V(.22,.16,-2.2),V(.6,-.02,-4.5),V(.42,-.34,-6.9),V(.0,-.48,-9.1)]);
const LS=240, RS=60;
const FR=CURVE.computeFrenetFrames(LS,false);
function baseR(t){ return 1.0 + 1.6*(1-smooth(t,0,.1)) - .26*smooth(t,.18,.66) + .05*Math.sin(t*17) + .1*smooth(t,.85,1)*0; }
function wallR(t,a){
  const c=Math.cos(a), s=Math.sin(a);
  return baseR(t)*(1 + .075*noise(c*1.4,s*1.4,t*13) + .035*noise(c*4,s*4,t*40) - .1*Math.cos(2*a+.7)*smooth(t,.08,.3));
}
function frameAt(t){ const i=Math.round(clamp(t)*LS); return {P:CURVE.getPointAt(clamp(t)), T:FR.tangents[i], N:FR.normals[i], B:FR.binormals[i]}; }
function wallPoint(t,a,inset=0){ const f=frameAt(t); const dir=f.N.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.B,Math.sin(a)); return {p:f.P.clone().addScaledVector(dir,wallR(t,a)-inset), out:dir, T:f.T, f}; }

function skinTextures(){
  const S=512, c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d');
  const b=document.createElement('canvas'); b.width=b.height=S; const h=b.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,S,S); h.fillStyle='#808080'; h.fillRect(0,0,S,S);
  const r=rng(99);
  for(let i=0;i<5200;i++){ const x=r()*S,y=r()*S,rad=.6+r()*1.8; h.fillStyle=`rgba(${r()<.5?0:255},${r()<.5?0:255},${r()<.5?0:255},.18)`; h.beginPath(); h.arc(x,y,rad,0,7); h.fill(); }
  for(let i=0;i<900;i++){ const x=r()*S,y=r()*S; h.fillStyle='rgba(30,30,30,.5)'; h.beginPath(); h.arc(x,y,.8+r()*1.2,0,7); h.fill(); }
  for(let i=0;i<140;i++){ h.strokeStyle=`rgba(40,40,40,${.15+r()*.2})`; h.lineWidth=.6+r(); h.beginPath(); let x=r()*S,y=r()*S; h.moveTo(x,y); for(let k=0;k<4;k++){x+=(r()-.5)*60;y+=(r()-.5)*14;h.lineTo(x,y)} h.stroke(); }
  for(let i=0;i<70;i++){ const a=r(); g.fillStyle=`rgba(${190+a*40|0},${120+a*40|0},${110+a*30|0},.18)`; g.beginPath(); g.ellipse(r()*S,r()*S,10+r()*40,6+r()*20,r()*3,0,7); g.fill(); }
  for(let i=0;i<26;i++){ g.strokeStyle=`rgba(170,40,45,${.25+r()*.3})`; g.lineWidth=.6+r()*1.4; g.beginPath(); let x=r()*S,y=r()*S; g.moveTo(x,y);
    for(let k=0;k<7;k++){ const nx=x+(r()-.5)*70, ny=y+(r()-.5)*70; g.quadraticCurveTo((x+nx)/2+(r()-.5)*30,(y+ny)/2+(r()-.5)*30,nx,ny); x=nx;y=ny; } g.stroke(); }
  const mk=(cn,srgb)=>{const t=new THREE.CanvasTexture(cn); t.wrapS=t.wrapT=THREE.RepeatWrapping; if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;};
  return {map:mk(c,true), bump:mk(b,false)};
}
const skinTx=skinTextures();
const skinMat=new THREE.MeshPhysicalMaterial({vertexColors:true,map:skinTx.map,bumpMap:skinTx.bump,bumpScale:2.2,roughness:.46,clearcoat:.45,clearcoatRoughness:.28,sheen:.5,sheenColor:new THREE.Color(0xff8f7a),sheenRoughness:.45,side:THREE.DoubleSide});

function buildCanal(){
  const n=(LS+1)*(RS+1), pos=new Float32Array(n*3), col=new Float32Array(n*3), uv=new Float32Array(n*2);
  const cOut=new THREE.Color(0xE9B49A), cMid=new THREE.Color(0xE09684), cDeep=new THREE.Color(0xBE5D55), tmp=new THREE.Color();
  let k=0;
  for(let i=0;i<=LS;i++){ const t=i/LS, P=CURVE.getPointAt(t), N=FR.normals[i], B=FR.binormals[i];
    for(let j=0;j<=RS;j++){ const a=j/RS*Math.PI*2, c=Math.cos(a), s=Math.sin(a), r=wallR(t,a);
      pos[k*3]=P.x+(N.x*c+B.x*s)*r; pos[k*3+1]=P.y+(N.y*c+B.y*s)*r; pos[k*3+2]=P.z+(N.z*c+B.z*s)*r;
      tmp.copy(cOut).lerp(cMid,smooth(t,.04,.3)).lerp(cDeep,smooth(t,.45,1));
      const m=noise(c*2.2,s*2.2,t*9)*.5+.5, crease=clamp(1-(r/baseR(t)-.92)*4,0,1);
      tmp.multiplyScalar(.86+m*.22-crease*.12);
      col[k*3]=tmp.r; col[k*3+1]=tmp.g; col[k*3+2]=tmp.b;
      uv[k*2]=j/RS*3; uv[k*2+1]=t*9; k++; } }
  const idx=[]; for(let i=0;i<LS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1; idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  // nối mép đường may cho mượt
  const nr=g.attributes.normal; for(let i=0;i<=LS;i++){const a=i*(RS+1),b=a+RS; const x=(nr.getX(a)+nr.getX(b))/2,y=(nr.getY(a)+nr.getY(b))/2,z=(nr.getZ(a)+nr.getZ(b))/2; nr.setXYZ(a,x,y,z); nr.setXYZ(b,x,y,z);}
  return new THREE.Mesh(g,skinMat);
}
const canal=buildCanal(); canal.name='canal'; scene.add(canal);

// màng nhĩ
const drum=(()=>{ const f=frameAt(1), R=baseR(1)*1.15; const g=new THREE.CircleGeometry(R,48,0,Math.PI*2); const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=Math.hypot(x,y)/R; p.setZ(i,-.28*(1-d)*(1-d)+.02*noise(x*3,y*3,1));} g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:0xB8A49C,map:skinTx.map,roughness:.32,clearcoat:.8,clearcoatRoughness:.15,side:THREE.DoubleSide}));
  m.position.copy(f.P); m.lookAt(f.P.clone().sub(f.T)); m.name='drum'; return m; })();
scene.add(drum);

// lông tơ ở miệng tai
{ const cnt=90, g=new THREE.ConeGeometry(.0035,1,4); g.translate(0,.5,0);
  const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0x8a6a55,roughness:.5}),cnt); const r=rng(5), M=new THREE.Matrix4(), q=new THREE.Quaternion();
  for(let i=0;i<cnt;i++){ const t=.09+r()*.12, a=r()*Math.PI*2, w=wallPoint(t,a,-.01); const dir=w.out.clone().negate().multiplyScalar(.45).addScaledVector(w.T,1.4).normalize();
    q.setFromUnitVectors(V(0,1,0),dir); const L=.12+r()*.22; M.compose(w.p,q,V(1+r(),L,1+r())); m.setMatrixAt(i,M); }
  scene.add(m); }

// ---------- dụng cụ ----------
const metal=new THREE.MeshStandardMaterial({color:0xd8dde2,metalness:1,roughness:.22,envMap:envTex,envMapIntensity:1.2});
function bambooMat(){ const c=document.createElement('canvas'); c.width=64;c.height=256; const g=c.getContext('2d'); const gr=g.createLinearGradient(0,0,64,0); gr.addColorStop(0,'#a8783e');gr.addColorStop(.5,'#e2b873');gr.addColorStop(1,'#9c6c34'); g.fillStyle=gr; g.fillRect(0,0,64,256);
  for(let y=0;y<256;y+=3){g.fillStyle=`rgba(90,55,20,${Math.random()*.12})`;g.fillRect(0,y,64,1)} g.fillStyle='#7a4f22'; g.fillRect(0,120,64,8); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({map:t,roughness:.55,envMap:envTex,envMapIntensity:.4}); }
function shaft(r1,r2,len,mat,z0=0){ const g=new THREE.CylinderGeometry(r2,r1,len,14); g.rotateX(Math.PI/2); g.translate(0,0,z0+len/2); return new THREE.Mesh(g,mat); }
const TOOLS={};
{ // móc tre
  const g=new THREE.Group(); g.add(shaft(.016,.03,4,bambooMat(),.05));
  const sc=new THREE.SphereGeometry(.05,16,10,0,Math.PI*2,0,Math.PI/2); sc.scale(1,.55,1.2); const scoop=new THREE.Mesh(sc,bambooMat()); scoop.rotation.x=-Math.PI/2.6; scoop.position.z=.03; g.add(scoop);
  TOOLS.hook=g; }
{ // nhíp
  const g=new THREE.Group(); const legs=[];
  for(const s of[-1,1]){ const leg=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(.016,.04,3.2),metal); b.position.z=1.6; leg.add(b);
    const tip=new THREE.Mesh(new THREE.BoxGeometry(.012,.034,.12),metal); tip.position.set(-s*.01,0,.05); leg.add(tip); leg.userData.s=s; legs.push(leg); g.add(leg); }
  g.userData.legs=legs; TOOLS.tweezers=g; }
{ // ống nhỏ dầu
  const g=new THREE.Group(); const glass=new THREE.MeshPhysicalMaterial({color:0xffe2a0,roughness:.05,transmission:0,transparent:true,opacity:.55,clearcoat:1,envMap:envTex,envMapIntensity:1.5});
  g.add(shaft(.008,.03,.25,glass,0)); g.add(shaft(.03,.032,1.5,glass,.25));
  const oil=shaft(.022,.022,1.1,new THREE.MeshStandardMaterial({color:0xE6A82A,roughness:.2,emissive:0x3a2200}),.3); g.add(oil);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),new THREE.MeshStandardMaterial({color:0xD5352A,roughness:.5})); bulb.scale.set(1,1,1.8); bulb.position.z=1.85; g.add(bulb); g.userData.bulb=bulb;
  TOOLS.oil=g; }
{ // ống hút
  const g=new THREE.Group(); const tube=new THREE.MeshPhysicalMaterial({color:0xcfe9ff,roughness:.1,transparent:true,opacity:.45,clearcoat:1,envMap:envTex,envMapIntensity:1.4});
  g.add(shaft(.022,.03,.35,metal,0)); g.add(shaft(.04,.04,3.5,tube,.35));
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.022,.006,8,20),metal); g.add(rim); TOOLS.suction=g; }
{ // lông gà
  const c=document.createElement('canvas'); c.width=128;c.height=512; const x=c.getContext('2d'); const r=rng(3);
  for(let y=40;y<500;y+=2){ const w=Math.sin((y-40)/460*Math.PI)*58*(y<120?(y-40)/80:1); for(const s of[-1,1]){ x.strokeStyle=`rgba(${200+r()*40|0},${150+r()*50|0},${100+r()*40|0},${.55+r()*.4})`; x.lineWidth=1.2; x.beginPath(); x.moveTo(64,y); x.quadraticCurveTo(64+s*w*.5,y-6,64+s*w*(0.85+r()*.2),y-14-r()*10); x.stroke(); } }
  x.strokeStyle='#efe2c8'; x.lineWidth=3; x.beginPath(); x.moveTo(64,10); x.lineTo(64,512); x.stroke();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const pg=new THREE.PlaneGeometry(.34,1.4,1,8); pg.rotateX(-Math.PI/2); pg.rotateZ(Math.PI); pg.translate(0,0,.7);
  const mesh=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.15,side:THREE.DoubleSide,roughness:.9}));
  const g=new THREE.Group(); g.add(mesh); g.add(shaft(.01,.012,2.6,bambooMat(),1.3)); g.userData.mesh=mesh; TOOLS.feather=g; }
for(const k in TOOLS){ TOOLS[k].visible=false; scene.add(TOOLS[k]); }

const TOOL_LIST=[
 {id:'oil',name:'Dầu',hint:'làm mềm',svg:'<path d="M12 3c-3 4-5 6.5-5 9a5 5 0 0 0 10 0c0-2.5-2-5-5-9z"/><path d="M10 13.5a2 2 0 0 0 2 2"/>'},
 {id:'hook',name:'Móc tre',hint:'cạo cho lỏng',svg:'<path d="M19 20L8.5 9.5"/><path d="M8.5 9.5c-2.5-.5-4.5-2.5-4.5-4.5 2 0 4 2 4.5 4.5z"/>'},
 {id:'tweezers',name:'Nhíp',hint:'gắp và kéo',svg:'<path d="M4 4l7 9 7 8"/><path d="M4 4l9 7 8 7"/>'},
 {id:'suction',name:'Ống hút',hint:'hút vụn',svg:'<path d="M5 19l9-9"/><rect x="13" y="3" width="5" height="11" rx="2" transform="rotate(45 15.5 8.5)"/><path d="M3 21l2-2"/>'},
 {id:'feather',name:'Lông gà',hint:'đỡ nhột',svg:'<path d="M5 20c2-6 6-12 14-16-1 7-6 12-12 14"/><path d="M5 20l9-9"/>'},
];
let tool='tweezers';
$('tools').innerHTML=TOOL_LIST.map((t,i)=>`<button class="tool" data-t="${t.id}" aria-pressed="${t.id===tool}" aria-label="${t.name} (phím ${i+1})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${t.svg}</svg><b>${t.name}</b><small>${t.hint}</small></button>`).join('');
function setTool(id){ tool=id; for(const b of document.querySelectorAll('.tool')) b.setAttribute('aria-pressed',b.dataset.t===id); release(); }
$('tools').addEventListener('click',e=>{const b=e.target.closest('.tool'); if(b){ audioOn(); setTool(b.dataset.t); }});
addEventListener('keydown',e=>{ const i=+e.key; if(i>=1&&i<=5) setTool(TOOL_LIST[i-1].id); });

// ---------- âm thanh ASMR tự tổng hợp ----------
let AC=null, master=null, noiseBuf=null, muted=false, suckLoop=null, featherLoop=null, creak=null;
function audioOn(){
  try{
    if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=.9; master.connect(AC.destination);
      noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      suckLoop=loop('bandpass',900,1.2); featherLoop=loop('highpass',3800,.7); creak=loop('bandpass',260,6); }
    if(AC.state==='suspended') AC.resume();
  }catch(e){}
}
function loop(type,f,q){ const s=AC.createBufferSource(); s.buffer=noiseBuf; s.loop=true; const fl=AC.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=AC.createGain(); g.gain.value=0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return {g,fl}; }
function burst({f=3000,q=1,type='bandpass',dur=.05,vol=.4,sweep=0}={}){
  if(!AC||muted) return; const t=AC.currentTime, s=AC.createBufferSource(); s.buffer=noiseBuf; const fl=AC.createBiquadFilter(); fl.type=type; fl.frequency.setValueAtTime(f,t); if(sweep) fl.frequency.exponentialRampToValueAtTime(Math.max(40,f*sweep),t+dur); fl.Q.value=q;
  const g=AC.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.004); g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t,Math.random()*1.5); s.stop(t+dur+.05);
}
function tone(f1,f2,dur,vol=.2,type='sine'){ if(!AC||muted) return; const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0008,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.02); }
const SND={
  crackle:(k=1)=>{ for(let i=0;i<1+Math.floor(Math.random()*3*k);i++) setTimeout(()=>burst({f:2500+Math.random()*4500,q:2+Math.random()*4,dur:.012+Math.random()*.03,vol:.18+Math.random()*.3*k}),Math.random()*60); },
  rub:()=>burst({f:700+Math.random()*500,q:.8,dur:.09,vol:.08,type:'bandpass'}),
  squish:()=>{ burst({f:1400,q:3,dur:.18,vol:.35,sweep:.25}); },
  pop:()=>{ tone(380,70,.14,.35); burst({f:5000,q:1,dur:.02,vol:.3,type:'highpass'}); },
  snap:()=>{ burst({f:2200,q:.6,dur:.07,vol:.6,type:'highpass'}); tone(160,60,.12,.3,'triangle'); },
  drip:()=>{ tone(900+Math.random()*300,1600,.09,.12); },
  ouch:()=>{ tone(520,300,.25,.12,'sawtooth'); },
  ding:()=>{ tone(880,880,.5,.12); setTimeout(()=>tone(1320,1320,.6,.1),120); },
};
function setLoop(l,vol,f){ if(!l||!AC) return; l.g.gain.setTargetAtTime(muted?0:vol,AC.currentTime,.05); if(f) l.fl.frequency.setTargetAtTime(f,AC.currentTime,.05); }
$('mute').addEventListener('click',()=>{ audioOn(); muted=!muted; $('wave').style.display=muted?'none':''; $('mute').setAttribute('aria-label',muted?'Bật tiếng':'Tắt tiếng'); });

// ---------- ráy tai và vụn ----------
const waxMats={};
function waxMat(w){ return new THREE.MeshPhysicalMaterial({color:w.color,roughness:w.rough,clearcoat:w.coat,clearcoatRoughness:.15,sheen:w.id==='chabong'?1:0,sheenColor:new THREE.Color(0xffe0b0),sheenRoughness:.8,metalness:w.id==='sapong'?.15:0,emissive:w.id==='sapong'?0x3a2200:0x000000,envMap:envTex,envMapIntensity:w.coat*.35}); }
let waxes=[], crumbs=null, tray=[], total0=0, waxTotal0=0, removed=0, intactMass=0;
const CR_MAX=420, crumbGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,1); const p=g.attributes.position; for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)); v.multiplyScalar(1+.35*noise(v.x*2,v.y*2,v.z*2)); p.setXYZ(i,v.x,v.y,v.z);} g.computeVertexNormals(); return g;})();
const crumbMesh=new THREE.InstancedMesh(crumbGeo,new THREE.MeshStandardMaterial({roughness:.75}),CR_MAX); crumbMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); crumbMesh.count=0; scene.add(crumbMesh);
crumbMesh.setColorAt(0,new THREE.Color());
const M4=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler();

function waxMass(sx,sy,sz){ return 4.19*sx*sy*sz; }
function makeWaxMesh(w,p,r){
  const sx=p.size, sy=Math.max(.035,p.size*w.flat*.8), sz=p.size*p.len*.95;
  const g=new THREE.SphereGeometry(1,34,22); const pos=g.attributes.position; const seed=r()*50;
  for(let i=0;i<pos.count;i++){ let v=V(pos.getX(i),pos.getY(i),pos.getZ(i)); const d=v.clone();
    let k=1+.22*noise(d.x*1.6+seed,d.y*1.6,d.z*1.6)+.07*noise(d.x*5+seed,d.y*5,d.z*5);
    if(w.id==='chabong') k+=.16*noise(d.x*11,d.y*11+seed,d.z*11);
    if(w.id==='hattieu') k+=.25*Math.max(0,noise(d.x*4+seed,d.y*4,d.z*4));
    if(w.id==='banhtrang') k+=.12*Math.abs(noise(d.x*7,d.y*7,d.z*7+seed));
    v.multiplyScalar(k); v.set(v.x*sx, v.y*sy, v.z*sz);
    if(w.id==='banhtrang') v.y+=Math.pow(Math.abs(d.x),2)*sy*1.6; // mép cong lên như bánh tráng
    pos.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,waxMat(w));
  return {mesh, base:new Float32Array(pos.array), sx,sy,sz};
}
function placeWax(o){
  const wp=wallPoint(o.t,o.a,o.sy*.5); const up=wp.out.clone().negate(); const tz=wp.T.clone(); const x=new THREE.Vector3().crossVectors(up,tz).normalize(); tz.crossVectors(x,up).normalize();
  o.mesh.position.copy(wp.p); o.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,up,tz)); o.home=wp.p.clone(); o.up=up;
}
function addCrumb(pos,size,color,stuck=true){
  if(!crumbs) return; if(crumbs.length>=CR_MAX) return;
  crumbs.push({p:pos.clone(),s:size,m:waxMass(size,size*.7,size)*4,c:new THREE.Color(color),rot:V(Math.random()*6,Math.random()*6,Math.random()*6),v:V(),alive:true,stuck});
}
function crumbsDirty(){
  let n=0; for(const c of crumbs){ if(!c.alive) continue; E.set(c.rot.x,c.rot.y,c.rot.z); Q.setFromEuler(E); M4.compose(c.p,Q,V(c.s,c.s*.7,c.s)); crumbMesh.setMatrixAt(n,M4); crumbMesh.setColorAt(n,c.c); c.idx=n; n++; }
  crumbMesh.count=n; crumbMesh.instanceMatrix.needsUpdate=true; if(crumbMesh.instanceColor) crumbMesh.instanceColor.needsUpdate=true;
}

// ---------- khách ----------
let cust=null, tick=0, strikes=0, playing=false, finished=false, beforeImg='', camT=.06, camTarget=.06;
function setupCustomer(n){
  for(const o of waxes){ scene.remove(o.mesh); o.mesh.geometry.dispose(); }
  waxes=[]; crumbs=[]; tray=[]; removed=0; intactMass=0; tick=0; strikes=0; finished=false;
  cust=makeCustomer(n); const r=rng(cust.seed);
  for(const p of cust.pieces){ const w=waxById[p.type]; const m=makeWaxMesh(w,p,r);
    const o={w,t:p.t,a:p.a,...m,mass:0,mass0:0,soft:0,loose:0,intact:true,state:'stuck',lenUnits:m.sz*2};
    o.mass=o.mass0=waxMass(m.sx,m.sy,m.sz); o.mesh.userData.wax=o; placeWax(o); scene.add(o.mesh); waxes.push(o); }
  const colors=waxes.map(o=>o.w.color);
  for(let i=0;i<cust.crumbs;i++){ const t=.1+r()*.78, a=r()*Math.PI*2, s=.022+r()*.04; const wp=wallPoint(t,a,s*.45); addCrumb(wp.p,s,r()<.6?colors[Math.floor(r()*colors.length)]:0x5a4030); }
  crumbsDirty();
  waxTotal0=waxes.reduce((s,o)=>s+o.mass0,0); total0=waxTotal0+crumbs.reduce((s,c)=>s+c.m,0);
  $('custNo').textContent=n; $('custName').textContent=`Khách #${n}: ${cust.name}`; $('custStory').textContent=cust.story;
  $('iNo').textContent=n; $('iName').textContent=`Khách #${n}: ${cust.name}`; $('iStory').textContent=cust.story;
  $('howto').style.display=(n<=2)?'':'none';
  setDepth(12); camT=camTarget;
  hud(); updateStrikes();
  beforeImg=snapshot();
}
function snapshot(){
  const keep=camT; camT=.05; placeCamera(0); for(const k in TOOLS)TOOLS[k].visible=false;
  renderer.render(scene,camera); let url='';
  try{ const c=document.createElement('canvas'); c.width=400; c.height=300; const g=c.getContext('2d'); const W=cv.width,H=cv.height, s=Math.min(W/4,H/3); g.drawImage(cv,(W-s*4)/2,(H-s*3)/2,s*4,s*3,0,0,400,300); url=c.toDataURL('image/jpeg',.82); }catch(e){}
  camT=keep; return url;
}

// ---------- camera ----------
const look=V(), shake=V(); let shakeAmt=0, pxN=0, pyN=0, time=0;
function placeCamera(dt){
  camT=lerp(camT,camTarget,1-Math.exp(-dt*6));
  const f=frameAt(camT); const P=f.P.clone();
  const breath=Math.sin(time*1.3)*.012;
  P.addScaledVector(f.N,breath);
  if(shakeAmt>0){ P.add(V((Math.random()-.5)*shakeAmt,(Math.random()-.5)*shakeAmt,(Math.random()-.5)*shakeAmt)); shakeAmt*=Math.exp(-dt*6); if(shakeAmt<.002)shakeAmt=0; }
  camera.position.copy(P);
  const ahead=CURVE.getPointAt(clamp(camT+.2)); const fa=frameAt(camT+.2);
  look.copy(ahead).addScaledVector(fa.B,pxN*.35*baseR(camT+.2)).addScaledVector(fa.N,-pyN*.3*baseR(camT+.2));
  camera.up.copy(f.N).negate(); camera.lookAt(look);
}
const DEPTH=v=>.03+v/100*.71;
const dEl=$('depth'); let depthV=12;
function setDepth(v){ depthV=clamp(Math.round(v),0,100); camTarget=DEPTH(depthV); dEl.setAttribute('aria-valuenow',depthV); dEl.querySelector('.knob').style.top=depthV+'%'; dEl.querySelector('.fillb').style.height=depthV+'%'; }
const dFromEvt=e=>{ const r=dEl.getBoundingClientRect(); setDepth((e.clientY-r.top)/r.height*100); };
dEl.addEventListener('pointerdown',e=>{ dEl.setPointerCapture(e.pointerId); dFromEvt(e); dEl.dataset.drag=1; });
dEl.addEventListener('pointermove',e=>{ if(dEl.dataset.drag) dFromEvt(e); });
dEl.addEventListener('pointerup',()=>delete dEl.dataset.drag); dEl.addEventListener('pointercancel',()=>delete dEl.dataset.drag);
dEl.addEventListener('keydown',e=>{ if(e.key==='ArrowDown'||e.key==='ArrowRight'){setDepth(depthV+5);e.preventDefault();} if(e.key==='ArrowUp'||e.key==='ArrowLeft'){setDepth(depthV-5);e.preventDefault();} });
stage.addEventListener('wheel',e=>{ e.preventDefault(); setDepth(depthV+(e.deltaY>0?4:-4)); },{passive:false});

function resize(){ const w=stage.clientWidth, h=stage.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.fov=w<h?74:62; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage);

// ---------- con trỏ và thao tác ----------
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(); let px=0, py=0, inside=false, down=false, isTouch=false;
let hit=null, tip=V(), lastTip=V(), tipSpeed=0, grab=null, pressHit=null, drumHitThisPress=false, lastCrackle=0, lastRub=0, lastDrip=0;
const plane=new THREE.Plane(), REACH=2.7;
function setPointer(e){ const r=cv.getBoundingClientRect(); isTouch=e.pointerType==='touch'; px=e.clientX-r.left; py=e.clientY-r.top-(isTouch?52:0); ndc.set(px/r.width*2-1,-(py/r.height)*2+1); pxN=clamp(ndc.x*.6,-1,1); pyN=clamp(ndc.y*.6,-1,1); }
cv.addEventListener('pointerdown',e=>{ if(!playing) return; audioOn(); cv.setPointerCapture(e.pointerId); setPointer(e); inside=true; down=true; drumHitThisPress=false; pick(); press(); });
cv.addEventListener('pointermove',e=>{ setPointer(e); inside=true; });
const up=()=>{ down=false; release(); if(isTouch) inside=false; };
cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>{ if(!down) inside=false; });

function pick(){
  ray.setFromCamera(ndc,camera);
  const list=[canal,drum,crumbMesh,...waxes.filter(o=>o.state==='stuck').map(o=>o.mesh)];
  const hs=ray.intersectObjects(list,false);
  hit=hs[0]||null;
  if(hit){ const n=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):V(0,0,1); if(n.dot(ray.ray.direction)>0) n.negate(); tip.copy(hit.point).addScaledVector(n,.018); hit.n=n; }
  else tip.copy(ray.ray.origin).addScaledVector(ray.ray.direction,2);
  hit&&(hit.kind=hit.object===canal?'skin':hit.object===drum?'drum':hit.object===crumbMesh?'crumb':'wax');
  if(hit&&hit.distance>REACH){ hit.kind='far'; tip.copy(ray.ray.origin).addScaledVector(ray.ray.direction,REACH); }
}
const crumbAt=id=>{ let k=0; for(const c of crumbs) if(c.alive){ if(k===id) return c; k++; } return null; };

function press(){
  if(!hit) return;
  if(hit.kind==='far'){ toast('Xa quá, với không tới','Kéo thanh bên phải để soi sâu hơn'); return; }
  if(tool==='tweezers'){
    if(hit.kind==='wax'){ const o=hit.object.userData.wax; grab={o,local:o.mesh.worldToLocal(hit.point.clone()),world:hit.point.clone(),L:0,lastL:0,speed:0,t0:time};
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(),hit.point); o.state='grabbed'; SND.squish(); }
    else if(hit.kind==='crumb'){ const c=crumbAt(hit.instanceId); if(c){ removeCrumb(c,true); SND.pop(); } }
    else if(hit.kind==='skin'){ addTick(7,'Ui, nhíp kẹp da!'); }
  }
}
function release(){
  if(grab){ const o=grab.o; if(o.state==='grabbed'){ o.state='stuck'; o.spring=grab.dLocal?grab.dLocal.clone():null; } grab=null; }
  $('ring').classList.remove('on');
}
function removeCrumb(c,toTray){ c.alive=false; removed+=c.m; if(toTray) tray.push({type:null,mm:0}); crumbsDirty(); }

function addTick(x,msg){
  if(!playing||strikes>=3) return;
  const prev=tick; tick=clamp(tick+x*cust.ticklish,0,100);
  if(tick>=100&&playing){ strikes++; updateStrikes(); tick=55; shakeAmt=.09; SND.ouch(); release();
    if(strikes>=3){ toast('Á! Thôi tui về!','Khách nhột quá bỏ về rồi'); setTimeout(()=>finish(true),1200); }
    else toast('Á! Nhột quá!', strikes===2?'Thêm lần nữa là khách về đó':'Vuốt lông gà cho khách dịu lại'); }
  else if(msg && prev<60 && tick>=60) toast(msg);
}
function updateStrikes(){ [...$('strikes').children].forEach((el,i)=>el.classList.toggle('on',i<strikes)); }

let toastT=0;
function toast(a,b=''){ const t=$('toast'); t.innerHTML=''; t.append(a); if(b){const s=document.createElement('small'); s.textContent=b; t.append(s);} t.classList.add('on'); toastT=2.2; }
const shown={};
function hintOnce(k,a,b){ if(shown[k]) return; shown[k]=1; toast(a,b); }

function deform(o,dLocal,g){
  const pos=o.mesh.geometry.attributes.position, b=o.base, amt=1;
  const sig2=Math.max(o.sx*.9,.12)**2, ymin=-o.sy, ymax=o.sy;
  for(let i=0;i<pos.count;i++){ const x=b[i*3],y=b[i*3+1],z=b[i*3+2]; const d2=(x-g.x)**2+(y-g.y)**2+(z-g.z)**2;
    const w=Math.exp(-d2/sig2)*(.3+.7*clamp((y-ymin)/(ymax-ymin)))*amt;
    pos.setXYZ(i,x+dLocal.x*w,y+dLocal.y*w,z+dLocal.z*w); }
  pos.needsUpdate=true; o.mesh.geometry.computeVertexNormals();
}
function resetShape(o){ const pos=o.mesh.geometry.attributes.position; pos.array.set(o.base); pos.needsUpdate=true; o.mesh.geometry.computeVertexNormals(); }
function shrink(o,f){ // bớt khối lượng: thu nhỏ hình gốc
  const k=Math.cbrt(f); for(let i=0;i<o.base.length;i+=3){ o.base[i]*=k; o.base[i+1]*=k; o.base[i+2]*=k; } o.sx*=k; o.sy*=k; o.sz*=k; o.lenUnits*=k; o.mass*=f; resetShape(o);
  placeWax(o);
}
function softenLook(o){ const m=o.mesh.material, w=o.w; m.roughness=lerp(w.rough,Math.min(w.rough,.18),o.soft); m.clearcoat=lerp(w.coat,1,o.soft); m.envMapIntensity=lerp(w.coat*.35,.5,o.soft); m.color.setHex(w.color).multiplyScalar(1-.18*o.soft); }

let flying=[], drops=[]; const dropGeo=new THREE.SphereGeometry(.018,10,8), dropMat=new THREE.MeshPhysicalMaterial({color:0xF2B640,roughness:.05,clearcoat:1,emissive:0x402600,envMap:envTex});
function detach(o){
  o.state='gone'; release(); const mm=Math.round((o.lenUnits*(1+o.w.stretch*o.soft*.9)+(o._L||0))*MM_PER_UNIT*10)/10;
  removed+=o.mass; if(o.intact) intactMass+=o.mass;
  tray.push({type:o.w.id,mm,intact:o.intact});
  const first=!save.found[o.w.id]; save.found[o.w.id]=Math.max(save.found[o.w.id]||0,mm); store();
  SND.pop(); setTimeout(SND.ding,120);
  toast(o.intact?`Ra nguyên miếng! ${mm} mm`:`Ra rồi! ${mm} mm`, first?`Mới: ${o.w.name}`:o.w.name);
  flying.push({mesh:o.mesh,t:0,from:o.mesh.position.clone()});
}
function tear(o,dLocal){
  const f=.3+Math.random()*.3; const chunk=new THREE.Mesh(o.mesh.geometry.clone(),o.mesh.material); chunk.quaternion.copy(o.mesh.quaternion); chunk.scale.setScalar(Math.cbrt(f)); chunk.position.copy(tip);
  scene.add(chunk); flying.push({mesh:chunk,t:0,from:tip.clone(),dispose:true});
  removed+=o.mass*f*.55; // phần gắp ra được
  const lost=o.mass*f*.45; o.intact=false; shrink(o,1-f);
  const n=3+Math.floor(Math.random()*4); for(let i=0;i<n;i++){ const a=o.a+(Math.random()-.5)*.6, t=clamp(o.t+(Math.random()-.5)*.08,.08,.95), s=Math.cbrt(lost/n/16.8)*1.2; const wp=wallPoint(t,a,s*.45); addCrumb(wp.p,s,o.w.color); }
  // giữ tổng khối lượng: vụn mới bù phần còn lại
  crumbsDirty(); SND.snap(); addTick(14);
  toast('Đứt rồi!', o.soft<.5?'Nhỏ thêm dầu cho mềm rồi kéo chậm lại':'Cạo cho lỏng chân rồi kéo chậm lại');
}

// ---------- vòng lặp ----------
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000); last=now; time+=dt;
  placeCamera(dt);
  if(inside&&playing) pick(); else hit=null;
  tipSpeed=lerp(tipSpeed,tip.distanceTo(lastTip)/Math.max(dt,.001),.3); const moved=tip.distanceTo(lastTip); lastTip.copy(tip);
  if(playing) act(dt,moved);
  tick=Math.max(0,tick-dt*(tool==='feather'&&down?0:7));
  for(const o of waxes){ if(o.spring&&o.state==='stuck'){ o.spring.multiplyScalar(Math.exp(-dt*10)); deform(o,o.spring,o.springAt||V()); if(o.spring.length()<.002){o.spring=null; resetShape(o);} } }
  // vụn bay về ống hút
  let dirty=false; for(const c of crumbs||[]){ if(c.alive&&!c.stuck){ c.p.add(c.v.clone().multiplyScalar(dt)); dirty=true; } }
  if(dirty) crumbsDirty();
  for(let i=flying.length-1;i>=0;i--){ const f=flying[i]; f.t+=dt*1.4; const to=camera.localToWorld(V(-.42,-.34,-.95)); const e=smooth(f.t,0,1); f.mesh.position.lerpVectors(f.from,to,e); f.mesh.rotation.x+=dt*2; if(!f.s0) f.s0=f.mesh.scale.x; f.mesh.scale.setScalar(f.s0*lerp(1,.25,e));
    if(f.t>=1){ scene.remove(f.mesh); if(f.dispose)f.mesh.geometry.dispose(); flying.splice(i,1); } }
  for(let i=drops.length-1;i>=0;i--){ const d=drops[i]; d.t+=dt*4; d.m.position.lerpVectors(d.from,d.to,d.t); d.m.scale.set(1,1+d.t,1); if(d.t>=1){ scene.remove(d.m); drops.splice(i,1); } }
  drawTool(dt);
  if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); }
  hud();
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
function act(dt,moved){
  const nearWax=(r)=>waxes.filter(o=>o.state==='stuck'&&o.mesh.position.distanceTo(tip)<r+o.sx);
  // âm thanh vòng lặp
  setLoop(suckLoop,down&&tool==='suction'?.22:0,700+Math.random()*500);
  setLoop(featherLoop,down&&tool==='feather'?clamp(tipSpeed*.08,0,.12):0);
  setLoop(creak,grab?clamp(grab.L*.6,0,.35):0,200+(grab?grab.L*500:0));
  if(!down||!hit) { if(grab) holdGrab(dt); return; }
  const k=hit.kind;
  if(k==='far'){ if(grab) holdGrab(dt); return; }
  if(k==='drum'&&!drumHitThisPress&&tool!=='feather'){ drumHitThisPress=true; addTick(60); toast('Ui da! Đụng màng nhĩ!','Màng nhĩ mỏng lắm, nhẹ tay thôi'); }
  if(tool==='hook'){
    const scrape=Math.min(moved,.2);
    if(k==='wax'){ const o=hit.object.userData.wax, w=o.w; o.loose=clamp(o.loose+scrape*(1.4/(.35+w.hard*1.6))*(1+o.soft));
      if(scrape>.004&&time-lastCrackle>.04){ lastCrackle=time; SND.crackle(w.brittle+.3); }
      if(Math.random()<scrape*w.brittle*9&&o.mass>o.mass0*.2){ const s=.018+Math.random()*.025; const m=waxMass(s,s*.7,s)*4; if(o.mass>m*2){ o.mass-=m; addCrumb(hit.point,s,w.color); crumbsDirty(); o.intact=o.intact&&w.brittle<.8; } }
      if(o.loose>=1&&!o.lifted){ o.lifted=true; o.mesh.position.addScaledVector(o.up,o.sy*.5); SND.pop(); hintOnce('loose','Bong chân rồi!','Lấy nhíp gắp ra'); }
      if(w.hard>.8&&o.soft<.4) hintOnce('hard','Cục này cứng quá','Nhỏ dầu ngâm cho mềm trước đã');
    } else if(k==='skin'){ addTick(Math.min(scrape,.06)*28,'Khách bắt đầu nhột'); if(scrape>.004&&time-lastRub>.08){lastRub=time; SND.rub();} }
    else if(k==='crumb'&&scrape>.002){ const c=crumbAt(hit.instanceId); if(c){ c.stuck=false; c.v.copy(hit.n).multiplyScalar(.3); setTimeout(()=>{c.stuck=true;c.v.set(0,0,0)},200); } }
  }
  else if(tool==='oil'){
    const os=nearWax(.25); for(const o of os){ o.soft=clamp(o.soft+dt*(.5/(.25+o.w.hard))); softenLook(o); }
    if(time-lastDrip>.3){ lastDrip=time; SND.drip(); const d=new THREE.Mesh(dropGeo,dropMat); const from=tip.clone().lerp(camera.position,.06); d.position.copy(from); scene.add(d); drops.push({m:d,from,to:hit.point.clone(),t:0}); }
    if(!os.length&&k==='skin') addTick(dt*3);
    if(os.length) hintOnce('oil','Ngấm dầu rồi','Ráy mềm sẽ bóng lên');
  }
  else if(tool==='suction'){
    let ate=0;
    for(const c of crumbs){ if(!c.alive) continue; const d=c.p.distanceTo(tip); if(d<.42){ c.stuck=false; c.v.copy(tip).sub(c.p).normalize().multiplyScalar(1.5+ (.42-d)*6); if(d<.06){ removeCrumb(c,false); ate++; } } }
    if(ate&&time-lastCrackle>.03){ lastCrackle=time; SND.crackle(.6); }
    for(const o of nearWax(.15)){ const w=o.w; const fac=w.wet*.9+o.soft*.35+(o.loose>=1?.6:0);
      if(fac<=.05) { hintOnce('dry','Khô quá hút không vô','Nhỏ dầu hoặc cạo lỏng trước'); continue; }
      const prev=o.mass, m=Math.min(o.mass,fac*o.mass0*.35*dt); o.mass-=m; removed+=m; o.intact=false;
      if(o.mass/o.mass0<.12){ removed+=o.mass; o.mass=0; o.state='gone'; scene.remove(o.mesh); tray.push({type:w.id,mm:0,intact:false});
        if(!save.found[w.id]){ save.found[w.id]=0.1; store(); toast('Hút sạch rồi!','Mới: '+w.name); } SND.squish(); }
      else shrinkVisual(o,Math.cbrt(o.mass/prev));
      if(Math.random()<dt*6) SND.squish(); }
    if(k==='skin') addTick(dt*5);
  }
  else if(tool==='feather'){
    if(k==='skin'||k==='wax'){ tick=Math.max(0,tick-dt*(10+tipSpeed*12)); if(tipSpeed>.3) hintOnce('fe','Khách khoái quá','Lông gà làm khách dịu lại'); }
  }
  if(grab) holdGrab(dt);
}
function shrinkVisual(o,s){ for(let i=0;i<o.base.length;i++) o.base[i]*=s; o.sx*=s; o.sy*=s; o.sz*=s; o.lenUnits*=s; resetShape(o); placeWax(o); if(o.lifted) o.mesh.position.addScaledVector(o.up,o.sy*.5); }
function holdGrab(dt){
  const o=grab.o, w=o.w;
  ray.setFromCamera(ndc,camera); const target=V(); if(!ray.ray.intersectPlane(plane,target)) return;
  const dW=target.sub(grab.world); const L=dW.length(); const sp=Math.abs(L-grab.lastL)/Math.max(dt,.001); grab.lastL=L; grab.speed=lerp(grab.speed,sp,.25); grab.L=L; o._L=L;
  const qi=o.mesh.quaternion.clone().invert(); const dl=dW.clone().applyQuaternion(qi);
  const vis=Math.min(1,(.08+w.stretch*.5*(.4+o.soft))/Math.max(L,.001)); dl.multiplyScalar(vis); grab.dLocal=dl; o.springAt=grab.local.clone();
  deform(o,dl,grab.local);
  const dd=detachDist(w,o.soft,o.loose), td=tearDist(w,o.soft,grab.speed);
  const ring=$('ring'); const sp2=tip.clone().project(camera); const r=cv.getBoundingClientRect();
  ring.style.left=((sp2.x+1)/2*r.width)+'px'; ring.style.top=((1-sp2.y)/2*r.height)+'px'; ring.classList.add('on');
  ring.style.setProperty('--p',clamp(L/dd).toFixed(3)); ring.style.setProperty('--rc',dd<td*.92?'var(--ok)':dd<td?'var(--warn)':'var(--bad)');
  addTick(L*dt*9*(1-o.soft*.5));
  if(L>=dd&&dd<td){ detach(o); return; }
  if(L>=td){ o.state='stuck'; o.spring=dl.clone(); grab=null; $('ring').classList.remove('on'); tear(o,dl); if(o.mass/o.mass0<.15||o.sx<.05){ removed+=o.mass; o.state='gone'; scene.remove(o.mesh); } }
}
function drawTool(dt){
  for(const k in TOOLS) TOOLS[k].visible=false;
  if(!playing||!inside) return;
  const g=TOOLS[tool]; g.visible=true;
  const pos=(grab&&grab.o.state==='grabbed')?(()=>{ ray.setFromCamera(ndc,camera); const t=V(); return ray.ray.intersectPlane(plane,t)?t:tip; })():tip;
  g.position.copy(pos);
  const hand=camera.localToWorld(V(.55,-.62,.25)); g.lookAt(hand);
  if(tool==='tweezers'){ const open=grab?.004:.035; for(const l of g.userData.legs){ l.rotation.y=lerp(l.rotation.y,-l.userData.s*open,.35); } }
  if(tool==='oil'){ const s=down?.82:1; g.userData.bulb.scale.set(1,s,1.8*(2-s)/1); }
  if(tool==='feather'){ g.userData.mesh.rotation.z=Math.sin(time*9)*(down?.25:.06); }
  if(tool==='hook'&&down){ g.rotation.z+=Math.sin(time*30)*.02; }
}

// ---------- HUD ----------
let lastHud='';
function hud(){
  const clean=total0?clamp(removed/total0)*100:0, form=waxTotal0?intactMass/waxTotal0*100:0;
  const longest=tray.reduce((m,x)=>Math.max(m,x.mm||0),0);
  const pieces=tray.filter(x=>x.type).length;
  let info='';
  if(hit&&hit.kind==='wax'&&playing){ const o=hit.object.userData.wax; info=`${o.w.name} · mềm ${Math.round(o.soft*100)}% · lỏng ${Math.round(o.loose*100)}%`; }
  else if(grab){ const o=grab.o; info=`${o.w.name} · đang kéo ${(grab.L*MM_PER_UNIT).toFixed(1)} mm`; }
  const mood=tick<25?'thoải mái':tick<55?'hơi nhột':tick<80?'nhột quá':'sắp giật mình';
  const s=[Math.floor(clean),Math.round(form),pieces,longest,info,mood,Math.round(tick)].join('|');
  if(s!==lastHud){ lastHud=s; $('clean').textContent=Math.floor(clean)+'%'; $('form').textContent=Math.round(form)+'%';
    $('hTray').textContent=`Khay: ${pieces} miếng${longest?` · dài nhất ${longest} mm`:''}`; $('hInfo').textContent=info; $('hInfo').classList.toggle('on',!!info);
    $('mood').textContent=mood; $('tick').style.width=tick+'%'; }
  if(playing&&!finished&&clean>=99.3){ finished=true; toast('Sạch bong!','Khách nghe rõ mồn một'); SND.ding(); setTimeout(()=>finish(false),1400); }
}

// ---------- kết quả ----------
let lastRes=null;
function finish(left){
  if(!playing) return; playing=false; finished=true; release(); inside=false; down=false;
  setLoop(suckLoop,0); setLoop(featherLoop,0); setLoop(creak,0);
  const clean=Math.floor(clamp(removed/total0)*100), form=Math.round(intactMass/waxTotal0*100), longest=tray.reduce((m,x)=>Math.max(m,x.mm||0),0);
  const g=grade(clean/100*(left?.6:1),form/100);
  const res={...g,clean,form,longest};
  const after=snapshot();
  const newly=[...new Set(tray.filter(x=>x.type).map(x=>x.type))].filter(id=>!(beforeFound[id]));
  save.served++; save.n=cust.n+1; save.bestClean=Math.max(save.bestClean,clean); save.bestLong=Math.max(save.bestLong,longest); save.bestScore=Math.max(save.bestScore,g.score); store();
  $('rStars').textContent='★'.repeat(g.stars)+'☆'.repeat(3-g.stars);
  $('rTitle').textContent=left?'Khách bỏ về':g.title;
  $('rWho').textContent=`Khách #${cust.n}: ${cust.name}. ${left?'Nhột quá nên đứng dậy đi luôn.':pieces()}`;
  $('rClean').textContent=clean+'%'; $('rForm').textContent=form+'%'; $('rLong').textContent=longest?longest+' mm':'chưa có';
  $('rBefore').src=beforeImg; $('rAfter').src=after;
  $('rNew').innerHTML=newly.length?`<div class="chips">${newly.map(id=>`<span class="chip">Mới vào sổ: ${waxById[id].name}</span>`).join('')}</div>`:'';
  lastRes={...res,left};
  $('result').classList.add('on');
}
const pieces=()=>{ const n=tray.filter(x=>x.type).length, nt=tray.filter(x=>x.intact).length; return `Gắp được ${n} miếng${nt?`, ${nt} miếng còn nguyên`:''}.`; };
let beforeFound={};
$('doneBtn').addEventListener('click',()=>{ audioOn(); if(playing) finish(false); });
$('nextBtn').addEventListener('click',()=>{ $('result').classList.remove('on'); setupCustomer(save.n); $('intro').classList.add('on'); });
$('copyBtn').addEventListener('click',async()=>{ const b=$('copyBtn'); try{ await navigator.clipboard.writeText(shareText(cust,lastRes)); b.textContent='Đã chép'; }catch(e){ b.textContent='Không chép được'; } setTimeout(()=>b.textContent='Chép kết quả',1800); });
$('startBtn').addEventListener('click',()=>{ audioOn(); $('intro').classList.remove('on'); beforeFound={...save.found}; playing=true; finished=false; hintOnce('start','Mời khách ngồi','Soi kỹ rồi bắt đầu nha'); });
$('bookBtn').addEventListener('click',()=>{ openBook(); });
$('bookClose').addEventListener('click',()=>$('bookOv').classList.remove('on'));
function openBook(){
  const got=WAX.filter(w=>save.found[w.id]).length;
  $('bookSum').textContent=`Đã gặp ${got}/${WAX.length} loại · đã ngoáy cho ${save.served} khách · sạch nhất ${save.bestClean}% · miếng dài nhất ${save.bestLong} mm`;
  $('bookGrid').innerHTML=WAX.map(w=>{ const f=save.found[w.id]; const c='#'+w.color.toString(16).padStart(6,'0');
    return f?`<div><i class="blob" style="display:block;background:${c}"></i><b>${w.name}</b>${w.note}${f>=1?`<br>Dài nhất: ${f} mm`:''}</div>`:`<div class="lock"><i class="blob" style="display:block"></i><b>Chưa gặp</b>${w.rare>=3?'Loại hiếm, khách quen mới có':w.rare===2?'Gặp từ khách thứ 2':'Sớm thôi'}</div>`; }).join('');
  $('bookOv').classList.add('on');
}

// ---------- khởi động ----------
function start(data){
  if(data&&data.n) save.n=data.n;
  resize(); setupCustomer(save.n); $('loading').remove();
  requestAnimationFrame(t=>{ last=t; frame(t); });
}
window.claude?.hot?.snapshot?.(()=>({n:cust?cust.n:save.n}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data??{});
window.__game={setDepth,get waxes(){return waxes}, get state(){return {removed,total0,tick,strikes,playing,camT,tool,hit:hit&&hit.kind,hitD:hit&&hit.distance}}, setTool, camera, scene, renderer, frameAt, finish};
}
