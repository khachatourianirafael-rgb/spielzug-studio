// Tisch von oben, gezeichnet auf ein Canvas. Lange Bälle gerade, nur der Aufschlag kurvig.
import {spieler} from './regeln.js';
export const FARBE={A:'#ffc72c',B:'#ffffff'};
const M=76.25;
const mitteX=(wer,s)=>s.zielx!==undefined?s.zielx:s.ziel==='Mitte'?M:M+((s.ziel==='VH')===(wer==='A')?52:-52);
// Wege in Tisch-cm: x 0..152.5, y 0 (B) bis 274 (A)
export function wege(liste,start='A'){
  const W=liste.map((s,i)=>{const wer=spieler(i,start),g=wer==='A'?'B':'A',d=liste[i-1],auf=s.art==='Aufschlag';
    const kv=d&&d.laenge==='kurz'&&(d.art==='Schupf'||d.art==='Aufschlag'),kurz=s.laenge==='kurz'&&(auf||s.art==='Schupf');
    const y=(w,ab)=>w==='A'?274+ab:-ab,innen=x=>M+(x-M)*.75;
    const von=d?mitteX(wer,d):mitteX(wer,{ziel:s.aus||'RH'}),nach=mitteX(g,s);
    return {i,wer,auf,a:[kv?innen(von):von,y(wer,kv?-62:6)],z:[kurz?innen(nach):nach,y(g,kurz?-62:4)],eigen:auf?y(wer,kurz?-62:-36):null,ka:Math.sign(von-M)||1}});
  // gleicher Weg hin und zurück: mit Abstand nebeneinander
  for(let i=1;i<W.length;i++){const p=W[i-1],q=W[i],d=q.z[0]-p.a[0];if(p.schub)continue;
    if(Math.abs(d)<20){const v=Math.sign((p.wer==='A'?p.a:p.z)[0]-M)||1,o=(p.wer==='B'?1:-1)*v*10;for(const e of ['a','z']){p[e][0]+=o;q[e][0]-=o}p.ka=Math.sign(o);q.schub=true}
    else{const o=Math.sign(d)*6;p.z[0]-=o;q.a[0]+=o}}
  return W.map(w=>{const P=[w.a],kurve=(Q,h,n=24)=>{const A=P[P.length-1];for(let m=1;m<=n;m++){const u=m/n;P.push([A[0]+(Q[0]-A[0])*u+h*Math.sin(Math.PI*u),A[1]+(Q[1]-A[1])*u])}};
    if(w.auf){const e=[w.a[0]+(w.z[0]-w.a[0])*(w.eigen-w.a[1])/(w.z[1]-w.a[1]),w.eigen];kurve(e,w.ka*9,12);
      const m=(e[0]+w.z[0])/2;kurve(w.z,w.ka*Math.max(8,Math.min(20,w.ka<0?m-12:140-m)))}
    else P.push(w.z);
    return {...w,P}});
}
function teil(P,q){ // Anfangsstück der Linie bis zum Anteil q
  const L=P.slice(1).map((p,i)=>Math.hypot(p[0]-P[i][0],p[1]-P[i][1]));let r=L.reduce((a,b)=>a+b,0)*q;const o=[P[0]];
  for(let i=0;i<L.length;i++){if(r>=L[i]){o.push(P[i+1]);r-=L[i]}else{const u=r/L[i];o.push([P[i][0]+(P[i+1][0]-P[i][0])*u,P[i][1]+(P[i+1][1]-P[i][1])*u]);break}}
  return o}
export function zeichneTisch(g,x,y,h,W,zeige,{nummern=true}={}){
  // zeige: [[index, anteil, deckkraft], …]
  const k=h/310,X=a=>x+(a+16)*k,Y=b=>y+(b+18)*k;
  g.save();g.lineCap=g.lineJoin='round';
  g.fillStyle='#143c2e';g.fillRect(X(-16),Y(-18),184.5*k,310*k);g.fillStyle='#2b7257';g.fillRect(X(0),Y(0),152.5*k,274*k);
  g.strokeStyle='#fff';g.lineWidth=3*k;g.strokeRect(X(0),Y(0),152.5*k,274*k);g.lineWidth=1.1*k;g.beginPath();g.moveTo(X(M),Y(0));g.lineTo(X(M),Y(274));g.stroke();
  g.strokeStyle='#e8efe9';g.lineWidth=4*k;g.beginPath();g.moveTo(X(-9),Y(137));g.lineTo(X(161.5),Y(137));g.stroke();
  for(const [i,q,al] of zeige){const w=W[i];if(!w||q<=0||al<=0)continue;g.globalAlpha=al;const P=teil(w.P,Math.min(1,q)),f=FARBE[w.wer];
    g.strokeStyle=f;g.fillStyle=f;g.lineWidth=3.6*k;
    const e=P[P.length-1],v=P[Math.max(0,P.length-3)],a=Math.atan2(e[1]-v[1],e[0]-v[0]);
    g.beginPath();P.forEach((p,j)=>{const last=j===P.length-1,px=last?p[0]-8*Math.cos(a):p[0],py=last?p[1]-8*Math.sin(a):p[1];j?g.lineTo(X(px),Y(py)):g.moveTo(X(px),Y(py))});g.stroke();
    g.beginPath();for(const [n,d] of [[0,0],[14,-.45],[14,.45]])g.lineTo(X(e[0]-n*Math.cos(a+d)),Y(e[1]-n*Math.sin(a+d)));g.fill();
    if(nummern){const N=teil(w.P,w.auf?.5:.36),c=N[N.length-1];if(q>=(w.auf?.5:.36)){g.beginPath();g.arc(X(c[0]),Y(c[1]),12.5*k,0,7);g.fill();g.lineWidth=2*k;g.strokeStyle='#143c2e';g.stroke();g.fillStyle='#143c2e';g.font=`600 ${17*k}px Barlow,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,X(c[0]),Y(c[1])+1*k)}}
  }
  g.restore();return {X,Y,k};
}
// Was ist zur Spielzeit T zu sehen: aktueller Ball wächst schnell, der davor verblasst
export function stand(match,T){
  const o=[];let i=match.current(T);if(i<0)return o;
  const s=match.S[i],q=Math.min(1,(T-s.hit)/Math.min(.34,s.dur*.55));
  if(i>0)o.push([i-1,1,.42*(1-Math.min(1,(T-s.hit)/(s.dur*.95)))+.0]);
  o.push([i,1-(1-q)**2,1]);return o;
}
