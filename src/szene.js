// Halle, Tisch, Figuren und Ball. Alles, was nur gezeichnet wird.
import * as THREE from 'three';
import {BR,TABLE_H,w} from './play.js';
import {baueHalle} from './halle.js';

export async function baueSzene(FIG,{trikots,banden}){
await document.fonts.ready;
const zustand={match:null,T:0};
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.95;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x6f7688);
scene.environmentIntensity=.62;
const cam=new THREE.PerspectiveCamera(32,4/5,.05,60);
scene.add(new THREE.HemisphereLight(0xf2f5ff,0x7a5a55,.95));
const sun=new THREE.DirectionalLight(0xffffff,1.75);sun.position.set(1.3,5.4,1.0);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3.5,bottom:-3.5,near:1,far:10});sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;sun.shadow.radius=5;scene.add(sun);
const rim=new THREE.DirectionalLight(0xcfe0ff,.8);rim.position.set(-3,3,-3);scene.add(rim);

function tex(wd,ht,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=wd;c.height=ht;draw(c.getContext('2d'),wd,ht);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const mat=(o)=>new THREE.MeshStandardMaterial(o);
function mesh(geo,m,x,y,z,shadow=true){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o}
const speck=(base,n,a)=>(g,W,H)=>{g.fillStyle=base;g.fillRect(0,0,W,H);for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${Math.random()*a})`;g.fillRect(Math.random()*W,Math.random()*H,2,2)}};
// grüne Banden
const aussen=[];
const fussM=mat({color:0x9aa1ad,roughness:.4,metalness:.6});
const bandenBilder=[];
function bande(x,z,ry,text_){const mal=(g,W,H)=>{const text=typeof text_==='function'?text_():text_;g.fillStyle='#0d3f28';g.fillRect(0,0,W,H);
    for(let i=0;i<14;i++){const a=Math.random()*W,b=30+Math.random()*70,v=g.createLinearGradient(a-b,0,a+b,0);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.5,i%2?'rgba(0,20,8,.16)':'rgba(190,255,215,.07)');v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;g.fillRect(a-b,0,2*b,H)}
    const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(255,255,255,.08)');v.addColorStop(.6,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,12,5,.4)');g.fillStyle=v;g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(220,255,230,.35)';g.lineWidth=2;g.setLineDash([9,6]);g.strokeRect(12,16,W-24,H-34);g.setLineDash([]);
    g.fillStyle='#7fd89a';g.font=`600 112px 'Barlow Semi Condensed'`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2-6,W-110)};
  const bt=tex(1024,512,mal),m=mat({map:bt,roughness:.82});bandenBilder.push(()=>{mal(bt.image.getContext('2d'),1024,512);bt.needsUpdate=true});
  const o=new THREE.Group();o.position.set(x,0,z);o.rotation.y=ry;scene.add(o);
  const teil=(b,h,t,px,py,pz,mm)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(b,h,t),mm);q.position.set(px,py,pz);q.castShadow=q.receiveShadow=true;o.add(q)};
  teil(1.4,.68,.016,0,.37,0,[0,0,0,0,m,m].map(a=>a||mat({color:0x0a3020})));
  const rohr=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1.41,10),mat({color:0x0a3020,roughness:.6}));rohr.rotation.z=Math.PI/2;rohr.position.set(0,.712,0);rohr.castShadow=true;o.add(rohr);
  for(const px of [-.69,.69]){teil(.02,.70,.02,px,.36,0,fussM);teil(.022,.018,.34,px,.012,0,fussM)}
  aussen.push({o,x,z})}
for(let i=-2;i<=2;i++){bande(i*1.42,-4.0,0,()=>banden);bande(i*1.42,4.3,Math.PI,()=>banden)}
for(let i=-2;i<=3;i++){bande(-3.55,i*1.42-.7,Math.PI/2,()=>banden);bande(3.55,i*1.42-.7,-Math.PI/2,()=>banden)}
// Tisch
function tisch(x,z,netz=true){
  const top=tex(610,1096,(g,W,H)=>{speck('#25604a',5000,.035)(g,W,H);g.fillStyle='#f4f6fb';g.fillRect(0,0,W,8);g.fillRect(0,H-8,W,8);g.fillRect(0,0,8,H);g.fillRect(W-8,0,8,H);g.fillRect(W/2-1.5,0,3,H)});
  const side=mat({color:0x15201c,roughness:.5});
  mesh(new THREE.BoxGeometry(1.525,.025,2.74),[side,side,mat({map:top,roughness:.38}),side,side,side],x,TABLE_H-.0135,z);
  const leg=mat({color:0x7f8590,roughness:.45,metalness:.55}),stab=[],q=(b,h,t,dx,y,dz,r=0)=>stab.push([x+dx,y,z+dz,b,h,t,r]);
  // Rahmen unter der Platte, Beine, Fahrgestell mit Rollen
  for(const dx of [-.72,.72])q(.03,.055,2.66,dx,TABLE_H-.052,0);
  for(const dz of [-1.33,-.03,.03,1.33])q(1.44,.055,.03,0,TABLE_H-.052,dz);
  for(const dx of [-.6,.6]){for(const dz of [-1.08,1.08]){q(.05,.70,.05,dx,.36,dz);const f=mesh(new THREE.CylinderGeometry(.03,.034,.02,14),leg,x+dx,.01,z+dz)}
    for(const s of [-1,1]){q(.035,.62,.045,dx,.42,s*.26,s*.28);q(.03,.035,.86,dx,.47,s*.66,s*-.42)}
    q(.05,.05,.86,dx,.13,0);
    for(const dz of [-.36,.36]){const o=mesh(new THREE.CylinderGeometry(.055,.055,.032,18),mat({color:0x15171c,roughness:.6}),x+dx,.056,z+dz);o.rotation.z=Math.PI/2}}
  for(const dz of [-1.08,1.08])q(1.2,.045,.035,0,.60,dz);
  for(const dz of [-.36,.36])q(1.2,.05,.05,0,.13,dz);
  const alle=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),leg,stab.length),mt=new THREE.Matrix4(),qt=new THREE.Quaternion(),eu=new THREE.Euler();
  stab.forEach(([px,py,pz,b,h,t,r],i)=>{qt.setFromEuler(eu.set(r,0,0));alle.setMatrixAt(i,mt.compose(new THREE.Vector3(px,py,pz),qt,new THREE.Vector3(b,h,t)))});
  alle.castShadow=alle.receiveShadow=true;alle.frustumCulled=false;scene.add(alle);
  if(netz){const net=tex(64,64,(g,W,H)=>{g.strokeStyle='rgba(20,22,28,.95)';g.lineWidth=7;g.strokeRect(0,0,W,H)},92,8);
    mesh(new THREE.PlaneGeometry(1.83,.1525),mat({map:net,transparent:true,side:THREE.DoubleSide,depthWrite:false}),x,TABLE_H+.076,z,false);
    mesh(new THREE.BoxGeometry(1.83,.014,.008),mat({color:0xf4f6fb,roughness:.6}),x,TABLE_H+.1525,z);
    for(const dx of [-.915,.915])mesh(new THREE.CylinderGeometry(.01,.01,.17,10),leg,x+dx,TABLE_H+.078,z)}
}
tisch(0,0);
for(const [x,z] of [[-5.6,-2.6],[5.6,-2.2],[8.9,-2.2],[5.6,3.6],[8.9,3.6]]){const n=scene.children.length;tisch(x,z);for(const o of scene.children.slice(n))aussen.push({o,x,z})}
const ball=mesh(new THREE.SphereGeometry(BR,24,18),mat({color:0xfdfbf2,roughness:.35,emissive:0x3a382c}),0,1,0);

// weicher Schatten dort, wo Schuhe und Tischbeine den Boden berühren
const fleckM=new THREE.MeshBasicMaterial({map:tex(128,128,g=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(.55,'rgba(0,0,0,.25)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false});
function fleck(b,l,x=0,z=0){const o=new THREE.Mesh(new THREE.PlaneGeometry(b,l),fleckM);o.rotation.x=-Math.PI/2;o.position.set(x,.003,z);scene.add(o);return o}
for(const dx of [-.6,.6])for(const dz of [-1.08,1.08])fleck(.2,.2,dx,dz);
for(const [x,z] of [[-5.6,-2.6],[5.6,-2.2],[8.9,-2.2],[5.6,3.6],[8.9,3.6]])fleck(2.3,3.6,x,z).position.y=.001;
const halle=baueHalle({THREE,R,scene,tex,mat,TABLE_H});

// ---------- Spieler ----------
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const lin=v=>Math.pow(v/255,2.2);
const ROH={0:[.56,0],1:[.86,0],2:[.62,0],3:[.5,0],4:[.5,0],5:[.22,0],6:[.45,0],7:[.3,.4]};
// Haut, Haare und Augen mit Texturen (frei nutzbar, MakeHuman CC0)
const lader=new THREE.TextureLoader(),bilder={};
const bild=n=>bilder[n]||(bilder[n]=new Promise((ok,nein)=>lader.load('assets/tex/'+n,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ok(t)},undefined,nein)));
const TEX={};
await Promise.all(['haut_A.jpg','haut_B.jpg','eyebrow001.png','eyebrow010.png','eyelashes01.png','brown_eye.png','grey_eye.png'].map(async n=>TEX[n]=await bild(n)));
function stoff(m,who,F){
  const fein={vertexColors:true,side:THREE.DoubleSide,roughness:.8,metalness:0};
  if(m===10)return new THREE.MeshPhysicalMaterial({vertexColors:true,map:TEX[`haut_${who}.jpg`],roughness:.95,metalness:0,envMapIntensity:.8,specularIntensity:who==='A'?.12:.5});
  if(m===12)return mat({...fein,map:TEX[who==='A'?'eyebrow001.png':'eyebrow010.png'],transparent:true,alphaTest:.05,depthWrite:false});
  if(m===13)return mat({...fein,map:TEX['eyelashes01.png'],transparent:true,alphaTest:.1,depthWrite:false});
  if(m===14)return mat({vertexColors:true,color:who==='A'?0xffffff:0xc4c4c4,map:TEX[who==='A'?'brown_eye.png':'grey_eye.png'],roughness:.2,transparent:true,alphaTest:.1});
  if(m===18)return mat({vertexColors:true,side:THREE.DoubleSide,roughness:.92,metalness:0,envMapIntensity:.45});
  const x=mat({vertexColors:true,roughness:ROH[m][0],metalness:ROH[m][1]});if(m===1)trikot(x,who);
  if(m===2){x.onBeforeCompile=sh=>falten(sh,'.005');x.customProgramCacheKey=()=>'hose'}return x;
}
// Trikot mit scharfen Kanten: je Punkt ein Abstand zur Naht und zum Kragen, erst im Bild wird geschnitten
const TRIKOT={A:trikots.A,B:trikots.B},farben={};
function falten(sh,hoehe){
  sh.vertexShader='varying vec3 vRuhe;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRuhe=position;');
  sh.fragmentShader=`varying vec3 vRuhe;
float rau(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float n=dot(i,vec3(1.,57.,113.));
  vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5453),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5453);
  vec4 m=mix(a,b,f.z);vec2 q=mix(m.xz,m.yw,f.x);return mix(q.x,q.y,f.y);}
`+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float h=${hoehe}*(rau(vRuhe*vec3(13.,30.,13.))+.5*rau(vRuhe*vec3(34.,60.,34.)));
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
 normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2));}`);
}
function trikot(m,who){
  const [grund,aermel,naht]=farben[who]=TRIKOT[who].map(c=>new THREE.Color(c));
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{grund:{value:grund},aermel:{value:aermel},naht:{value:naht}});
    falten(sh,'.006');
    sh.vertexShader='attribute vec2 feld;varying vec2 vFeld;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFeld=feld;');
    sh.fragmentShader='uniform vec3 grund,aermel,naht;varying vec2 vFeld;\n'+sh.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
vec2 fw=max(fwidth(vFeld),vec2(1e-5));
if(vFeld.x>-.9){
  diffuseColor.rgb=mix(grund,aermel,smoothstep(-fw.x,fw.x,vFeld.x));
  diffuseColor.rgb=mix(diffuseColor.rgb,naht,1.-smoothstep(.0055-fw.x,.0055+fw.x,abs(vFeld.x)));
  diffuseColor.rgb=mix(diffuseColor.rgb,naht,smoothstep(-fw.y,fw.y,vFeld.y));
}`)};
  m.customProgramCacheKey=()=>'trikot'+who;
}
function figur(F,who){
  const q=dec(F.pos,Uint16Array),pos=new Float32Array(F.n*3);for(let i=0;i<pos.length;i++)pos[i]=F.min[i%3]+q[i]*F.scale[i%3];
  const c=dec(F.col,Uint8Array),col=new Float32Array(c.length);for(let i=0;i<c.length;i++)col[i]=lin(c[i])*4;
  const u=dec(F.uv,Uint16Array),uv=new Float32Array(u.length);for(let i=0;i<u.length;i++)uv[i]=u[i]/65535;
  const n8=dec(F.nrm,Int8Array),nrm=new Float32Array(n8.length);for(let i=0;i<n8.length;i++)nrm[i]=n8[i]/127;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(dec(F.wi,Uint8Array)),4));
  g.setAttribute('skinWeight',new THREE.BufferAttribute(dec(F.ww,Uint8Array),4,true));
  g.setIndex(new THREE.BufferAttribute(dec(F.idx,F.wide?Uint32Array:Uint16Array),1));
  g.setAttribute('feld',new THREE.BufferAttribute(dec(F.feld,Float32Array),2));
  const mats=F.groups.map(([m,start,count],k)=>{g.addGroup(start,count,k);const s=stoff(m,who,F);if(m===7)s.visible=false;return s});
  const o=new THREE.SkinnedMesh(g,mats);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
  const bones=FIG.drivers.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
  const skel=new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4()));
  o.bind(skel,new THREE.Matrix4());scene.add(o);
  const M=new Float32Array(FIG.drivers.length*16),schatten=[fleck(.3,.42),fleck(.3,.42)];
  return {set(rig){rig.matrices(M);bones.forEach((b,i)=>b.matrixWorld.fromArray(M,i*16));
    ['foot.R','foot.L'].forEach((n,k)=>{const q=rig.p[n];if(q){schatten[k].position.set(q[0],.004,q[2]);schatten[k].scale.setScalar(Math.max(.4,1-(q[1]-.09)*5))}})}};
}
const figs={A:figur(FIG.A,'A'),B:figur(FIG.B,'B')};

// Buchstaben über den Köpfen
function marke(t,bg,fg){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(96,96,(g)=>{g.fillStyle=bg;g.beginPath();g.arc(48,48,44,0,7);g.fill();g.fillStyle=fg;g.font='600 54px Barlow';g.textAlign='center';g.textBaseline='middle';g.fillText(t,48,51)}),depthTest:false}));s.scale.set(.13,.13,1);scene.add(s);return s}
const marken={A:marke('A','#ffce1b','#071f4e'),B:marke('B','#ffffff','#071f4e')};
// Flugbahn: genau die Punkte, durch die der Ball fliegt. Dick am Ball, dünn nach hinten,
// schnelle Bälle ziehen eine kräftigere Linie als langsame.
const spurM=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false});
const ringM={A:new THREE.MeshBasicMaterial({color:0xffce1b,toneMapped:false,transparent:true,opacity:.95}),B:new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,opacity:.95})};
const FARBE={A:new THREE.Color(0xffce1b),B:new THREE.Color(0xffffff)};
let spur=[];
function band(t0,t1,who){
  const n=Math.max(2,Math.ceil((t1-t0)*90)),E=8,P=[];
  for(let k=0;k<=n;k++)P.push(new THREE.Vector3(...zustand.match.ball(t0+(t1-t0)*k/n)));
  const pos=[],col=[],idx=[],c=FARBE[who],tg=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),hoch=new THREE.Vector3(0,1,0);
  for(let k=0;k<=n;k++){
    const t=t0+(t1-t0)*k/n,alter=Math.max(0,zustand.T-t);
    tg.subVectors(P[Math.min(n,k+1)],P[Math.max(0,k-1)]);
    const tempoB=tg.length()/((t1-t0)/n*(k===0||k===n?1:2)),kraft=Math.min(1.35,Math.max(.7,Math.sqrt(tempoB/3)));
    tg.normalize();u.crossVectors(tg,hoch);if(u.lengthSq()<1e-6)u.set(1,0,0);u.normalize();v.crossVectors(u,tg);
    const r=(.0022+.0175*Math.exp(-alter/.18))*kraft,al=.22+.73*Math.exp(-alter/.38);
    for(let e=0;e<E;e++){const w_=e/E*Math.PI*2,x=Math.cos(w_)*r,y=Math.sin(w_)*r;pos.push(P[k].x+u.x*x+v.x*y,P[k].y+u.y*x+v.y*y,P[k].z+u.z*x+v.z*y);col.push(c.r,c.g,c.b,al)}
    if(k<n)for(let e=0;e<E;e++){const a_=k*E+e,b_=k*E+(e+1)%E;idx.push(a_,b_,b_+E,a_,b_+E,a_+E)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setIndex(idx);
  return new THREE.Mesh(g,spurM);
}
function zeigeSpur(i){
  spur.forEach(o=>{scene.remove(o);o.geometry.dispose()});spur=[];if(i<0)return;
  const lege=o=>{scene.add(o);spur.push(o);return o};
  // aktueller Ball komplett, vom vorherigen nur noch das auslaufende Ende
  for(const j of [i-1,i]){if(j<0)continue;const s=zustand.match.S[j];
    const von=j===i?s.hit:Math.max(s.hit,zustand.T-.45),bis=Math.min(zustand.T,s.hit+s.dur);if(bis-von<.008)continue;
    const stuetz=[von,...zustand.match.bounces(s).map(b=>b.t).filter(t=>t>von&&t<bis),bis];
    for(let k=0;k+1<stuetz.length;k++)if(stuetz[k+1]-stuetz[k]>.005)lege(band(stuetz[k],stuetz[k+1],s.wer));
    if(j===i)for(const b of zustand.match.bounces(s))if(zustand.T>=b.t){const o=lege(new THREE.Mesh(new THREE.RingGeometry(.03,.048,28),ringM[s.wer]));o.rotation.x=-Math.PI/2;o.position.set(...w(b.p,TABLE_H+.002))}
  }
}


const halleAus=c=>{for(const {o,x,z} of aussen)o.visible=!((Math.abs(x)>3&&c.x*x>0&&Math.abs(c.x)>3.2)||(Math.abs(x)<3&&c.z*z>0&&Math.abs(c.z)>Math.abs(z)-.3));halle(c)};
return {THREE,R,scene,cam,zustand,
  // Bild zum Zeitpunkt T aufbauen
  stelle(match,T,{spur=true,buchstaben=true}={}){zustand.match=match;zustand.T=T;match.clock=T;
    const p=match.ball(T);ball.position.set(...p);
    for(const k of 'AB'){const {sk}=match.posePlayer(k,T,p);figs[k].set(match.rig[k]);marken[k].visible=buchstaben;marken[k].position.set(sk.head[0],sk.head[1]+.32,sk.head[2])}
    zeigeSpur(spur?match.current(T):-1)},
  zeichne(){halleAus(cam.position);R.render(scene,cam)},
  trikot(k,i,farbe){farben[k][i].set(farbe)},
  bande(t){banden=t;bandenBilder.forEach(f=>f())}};
}
