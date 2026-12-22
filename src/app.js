import {OrbitControls} from '../vendor/OrbitControls.js';
import {Match} from './play.js';
import {baueSzene} from './szene.js';
import {ARTEN,ZONEN,spieler,platz,zoneVon,ball,ballText,grund,handVon,vollstaendig,neuer,pruefe,repariere,satz,fuerMatch,lies,schreibe} from './regeln.js';
import {Zeit} from './zeit.js';
import {kamera,FAHRTEN} from './kamera.js';
import {wege,zeichneTisch,stand} from './tisch2d.js';
import {exportiere} from './export.js';

const $=id=>document.getElementById(id);
const BEISPIELE={
 'Eröffnung auf Unterschnitt':'A: Aufschlag kurz US in RH\nB: Schupf lang in VH\nA: VH-Topspin diagonal\nB: VH-Block diagonal\nA: VH-Topspin parallel',
 'Falkenberg':'A: Aufschlag lang OS in RH\nB: RH-Block diagonal\nA: RH-Topspin diagonal\nB: RH-Block diagonal\nA: umlaufen VH-Topspin in RH\nB: RH-Block parallel\nA: VH-Topspin diagonal',
 'Kurz, kurz, Flip':'A: Aufschlag kurz US in RH\nB: Schupf kurz in RH\nA: RH-Flip diagonal\nB: RH-Block parallel\nA: VH-Topspin diagonal',
 'Konter auf der Diagonalen':'B: Aufschlag lang OS in VH\nA: VH-Konter diagonal\nB: VH-Konter diagonal\nA: VH-Konter diagonal\nB: VH-Konter diagonal'};
const STANDARD={kamera:'dreh',lupe:'stark',ansicht:'3d',format:'16:9',untertitel:true,spur:true,banden:'TISCHTENNIS',farben:{A:['#1a4fb4','#0c2a6b','#ffce1b'],B:['#2a2e38','#15171e','#eef1f7']}};
let Z={start:'A',liste:lies(Object.values(BEISPIELE)[0]).liste,...structuredClone(STANDARD)};
const pack=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),auspack=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
// Nur bekannte Felder mit passenden Werten übernehmen (Datei, Link, Browserspeicher)
function pruefeStand(o){
  if(!o||!Array.isArray(o.liste)||!o.liste.length)throw new Error('Das ist keine Spielzug-Datei.');
  const zahl=(x,a,b)=>typeof x==='number'&&isFinite(x)?Math.min(b,Math.max(a,x)):undefined,eins=(x,l)=>l.includes(x)?x:undefined;
  const liste=o.liste.slice(0,40).map(s=>{const r={art:eins(s.art,ARTEN)||'Topspin',ziel:eins(s.ziel,ZONEN)||'RH',hand:eins(s.hand,['VH','RH']),laenge:eins(s.laenge,['kurz','lang']),schnitt:eins(s.schnitt,['US','OS']),aus:eins(s.aus,['VH','RH']),zielx:zahl(s.zielx,8,144),tempo:zahl(s.tempo,.7,1.4),bogen:zahl(s.bogen,.7,1.8),blatt:zahl(s.blatt,-20,20)};for(const k in r)if(r[k]===undefined)delete r[k];return r});
  const f=x=>/^#[0-9a-f]{6}$/i.test(x);
  return {...structuredClone(STANDARD),start:eins(o.start,['A','B'])||'A',liste,kamera:eins(o.kamera,Object.keys(FAHRTEN))||'dreh',lupe:eins(o.lupe,['aus','leicht','stark','stand'])||'stark',ansicht:eins(o.ansicht,['3d','2d','beide'])||'3d',format:eins(o.format,['16:9','9:16','1:1'])||'16:9',untertitel:o.untertitel!==false,spur:o.spur!==false,banden:String(o.banden??'TISCHTENNIS').slice(0,26),
    farben:{A:STANDARD.farben.A.map((d,i)=>f(o.farben?.A?.[i])?o.farben.A[i]:d),B:STANDARD.farben.B.map((d,i)=>f(o.farben?.B?.[i])?o.farben.B[i]:d)}};
}
try{const h=location.hash.match(/z=([\w-]+)/),s=h?auspack(h[1]):JSON.parse(localStorage.getItem('spielzug')||'null');if(s)Z=pruefeStand(s)}catch(e){console.warn(e)}

const FIG=await fetch('assets/figuren.json').then(r=>r.json());
const zahlen=f=>f.map(c=>parseInt(c.slice(1),16));
const S=await baueSzene(FIG,{trikots:{A:zahlen(Z.farben.A),B:zahlen(Z.farben.B)},banden:Z.banden});
$('laden').remove();
const flaeche=document.createElement('canvas'),g2=flaeche.getContext('2d');$('rahmen').append(S.R.domElement,flaeche);flaeche.style.pointerEvents='none';
const orbit=new OrbitControls(S.cam,S.R.domElement);orbit.enablePan=false;orbit.minDistance=1.4;orbit.maxDistance=11;orbit.maxPolarAngle=1.5;orbit.enabled=false;S.cam.position.set(3.6,2.4,3.6);orbit.target.set(0,.8,0);
orbit.addEventListener('change',()=>{if(Z.kamera==='frei'&&!laeuft)male()});

let match,zeit,W,v=0,laeuft=false,wahl=0,rechnet=false;
// Eingabe: 'schlag' = nächsten Schlag wählen, 'ziel' = Platzierung fehlt noch, 'aendern' = vorhandener Schlag ausgewählt
let modus='schlag',kurz=false,meldung=''; // kurz bleibt stehen, bis umgeschaltet wird
const seiten=()=>Z.format.split(':').map(Number);
const gueltig=()=>pruefe(Z.liste).every(x=>!x);

// ---------- Rechnen ----------
function baue(behalte=true){
  // ab dem ersten unmöglichen Schlag wird nicht gespielt
  const p=pruefe(Z.liste),n=p.findIndex(Boolean),L=n<0?Z.liste:Z.liste.slice(0,n),anteil=match&&behalte?zeit.zuT(v):null;
  if(!L.length)return;
  match=new Match(FIG,fuerMatch(L,Z.start));zeit=new Zeit(match,Z.lupe);W=wege(L,Z.start);
  v=anteil===null?0:Math.min(zeit.dauer,zeit.zuV(anteil));leiste();
}
function bildAuf(g,w,h,vz){
  const T=zeit.zuT(vz),zwei=Z.ansicht==='2d',i=match.current(T);
  if(!zwei){
    const k=kamera(Z.kamera,{v:vz,zeit,match,format:w/h});
    if(k){S.cam.fov=k.fov;S.cam.up.set(0,1,0);S.cam.position.set(...k.pos);if(k.oben)S.cam.up.set(0,0,-1);S.cam.lookAt(...k.ziel)}else{S.cam.up.set(0,1,0);S.cam.fov=w<h?48:34}
    S.cam.aspect=w/h;S.cam.updateProjectionMatrix();S.stelle(match,T,{spur:Z.spur});S.zeichne();
  }
  g.clearRect(0,0,w,h);
  const e=Math.min(w,h)/100;
  if(zwei){g.fillStyle='#0f1512';g.fillRect(0,0,w,h);const hh=Math.min(h*(Z.untertitel?.82:.92),w*1.45),bb=hh*184.5/310;zeichneTisch(g,(w-bb)/2,h*.03,hh,W,stand(match,T))}
  if(Z.ansicht==='beide'){const hh=Math.min(h*.40,w*.62),bb=hh*184.5/310;g.globalAlpha=.96;zeichneTisch(g,w-bb-3*e,3*e,hh,W,stand(match,T));g.globalAlpha=1}
  if(Z.untertitel&&i>=0){const t=satz(Z.liste[i],Z.liste[i-1],spieler(i,Z.start));let gr=5.4*e;g.font=`600 ${gr}px 'Barlow Semi Condensed',sans-serif`;const m=g.measureText(t).width;if(m>w-12*e){gr*=(w-12*e)/m;g.font=`600 ${gr}px 'Barlow Semi Condensed',sans-serif`}
    g.textBaseline='alphabetic';g.textAlign='left';const y=h-6*e,b=g.measureText(t).width;g.fillStyle='rgba(12,28,21,.82)';g.fillRect(4*e,y-gr*1.02,b+4*e,gr*1.42);g.fillStyle=spieler(i,Z.start)==='A'?'#ffc72c':'#fff';g.fillRect(4*e,y-gr*1.02,.9*e,gr*1.42);g.fillStyle='#fff';g.fillText(t,6.6*e,y)}
}
function male(){
  document.documentElement.style.setProperty('--hoch',seiten()[1]/seiten()[0]);
  if(rechnet||!match)return;const r=$('rahmen').getBoundingClientRect(),[a,b]=seiten(),k=Math.min(r.width/a,r.height/b),w=Math.floor(a*k),h=Math.floor(b*k),d=Math.min(2,devicePixelRatio);if(w<10)return;
  S.R.setPixelRatio(d);S.R.setSize(w,h);if(flaeche.width!==Math.round(w*d)||flaeche.height!==Math.round(h*d)){flaeche.width=Math.round(w*d);flaeche.height=Math.round(h*d)}flaeche.style.width=w+'px';flaeche.style.height=h+'px';
  S.R.domElement.style.visibility=Z.ansicht==='2d'?'hidden':'';bildAuf(g2,flaeche.width,flaeche.height,v);
  $('leiste').lastChild.style.left=v/zeit.dauer*100+'%';$('leiste').setAttribute('aria-valuenow',v.toFixed(1));$('uhr').textContent=`${v.toFixed(1).replace('.',',')} / ${zeit.dauer.toFixed(1).replace('.',',')} s`;
  const i=match.current(zeit.zuT(v));document.querySelectorAll('.knoten').forEach((x,j)=>x.classList.toggle('jetzt',j===i));
  if(laeuft&&i>=0){const n=document.querySelectorAll('.knoten')[i],B=$('bahn');if(n&&(n.offsetLeft<B.scrollLeft||n.offsetLeft+150>B.scrollLeft+B.clientWidth))B.scrollTo({left:n.offsetLeft-60,behavior:'smooth'})}
}
// ---------- Abspielen ----------
let letzte=0;
function lauf(t){if(!laeuft)return;const dt=Math.min(.1,(t-letzte)/1000);letzte=t;v+=dt;if(v>=zeit.dauer)v=0;male();requestAnimationFrame(lauf)}
function spiele(ja){laeuft=ja;$('play').textContent=ja?'Pause':'Abspielen';if(ja){letzte=performance.now();requestAnimationFrame(lauf)}}
$('play').onclick=()=>spiele(!laeuft);
function leiste(){const L=$('leiste');L.textContent='';zeit.treffer.forEach((t,i)=>{const e=document.createElement('i');e.className=spieler(i,Z.start);e.textContent=i+1;e.style.left=t.v/zeit.dauer*100+'%';L.append(e)});L.append(document.createElement('b'));L.setAttribute('aria-valuemax',zeit.dauer.toFixed(1))}
const zieh=e=>{const r=$('leiste').getBoundingClientRect();v=Math.min(.999,Math.max(0,(e.clientX-r.left)/r.width))*zeit.dauer;male()};
$('leiste').onpointerdown=e=>{spiele(false);$('leiste').setPointerCapture(e.pointerId);zieh(e);$('leiste').onpointermove=zieh};$('leiste').onpointerup=$('leiste').onpointercancel=()=>$('leiste').onpointermove=null;
$('leiste').onkeydown=e=>{const d={ArrowRight:.1,ArrowLeft:-.1}[e.key];if(d){e.preventDefault();spiele(false);v=Math.min(zeit.dauer-.01,Math.max(0,v+d));male()}};
addEventListener('keydown',e=>{if(e.key===' '&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)){e.preventDefault();spiele(!laeuft)}});

// ---------- Knoten ----------
const DX=178,ort=i=>[14+i*DX,spieler(i,Z.start)==='A'?14:122];
function knoten(){
  const B=$('bahn'),x=B.scrollLeft;B.textContent='';const p=pruefe(Z.liste),n=Z.liste.length,ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('width',ort(n)[0]+170);svg.setAttribute('height',212);B.append(svg);
  let d='';for(let i=1;i<=n;i++){const [a,b]=ort(i-1),[c,e]=ort(i),x0=a+148,y0=b+38,y1=e+38;d+=`<path d="M${x0} ${y0}C${x0+42} ${y0} ${c-42} ${y1} ${c-3} ${y1}" fill="none" stroke="${i===n?'#9aa69f':'#2b7257'}" stroke-width="2.5"/>`}svg.innerHTML=d;
  Z.liste.forEach((s,i)=>{const b=document.createElement('button'),[l,t]=ort(i),w=spieler(i,Z.start),dv=Z.liste[i-1],T=document.createElement('b'),k=document.createElement('small'),k2=document.createElement('small');
    b.className='knoten '+w+(p[i]?' falsch':'');b.style.left=l+'px';b.style.top=t+'px';b.setAttribute('aria-pressed',i===wahl&&modus!=='schlag');const offen=modus==='ziel'&&i===Z.liste.length-1;b.classList.toggle('offen',offen);
    T.textContent=`${i+1}  ${s.art==='Aufschlag'?'Aufschlag':handVon(s,dv)+'-'+s.art}`;k.textContent=satz(s,dv||{ziel:'RH'},w).replace(/^[AB]: (umläuft, )?/,'$1').replace(/^.*?(diagonal|parallel|in die .*)$/,'$1');if(offen)k.textContent='wohin?';k2.textContent=p[i]?'geht hier nicht':ballText(s);
    b.append(T,k,k2);b.onclick=()=>waehle(i);B.append(b)});
  const q=document.createElement('button'),[l,t]=ort(n);q.id='plus';q.textContent=`+ Schlag ${spieler(n,Z.start)}`;q.style.left=l+'px';q.style.top=t+'px';q.disabled=!gueltig()||n>=40;q.classList.toggle('dran',modus==='schlag'&&!q.disabled);q.onclick=()=>weiter();B.append(q);B.scrollLeft=x;
  const N=$('namen');N.textContent='';for(const w of 'AB'){const b=document.createElement('button');b.className=w;b.textContent=w;b.title=`${w} schlägt auf`;b.onclick=()=>{Z.start=w;geaendert()};N.append(b)}
}
// ---------- Eingabe in zwei Schritten: Schlag, dann Platzierung ----------
const TASTE={a:'Aufschlag',t:'Topspin',k:'Konter',b:'Block',s:'Schupf',f:'Flip'},ZTASTE={r:'RH',m:'Mitte',v:'VH',1:'RH',2:'Mitte',3:'VH'};
const hatLaenge=s=>s.art==='Aufschlag'||s.art==='Schupf';
function zumTreffer(i){if(zeit.treffer[i]&&!grund(Z.liste[i-1],Z.liste[i].art)){spiele(false);v=zeit.treffer[i].v}}
function waehle(i){wahl=i;modus='aendern';meldung='';zumTreffer(i);alles(false)}
const wieZuletzt=()=>{for(let i=Z.liste.length-1;i>=0;i--)if(hatLaenge(Z.liste[i]))return Z.liste[i].laenge==='kurz';return false};
function weiter(){modus='schlag';kurz=wieZuletzt();meldung='';wahl=Z.liste.length-1;knoten();seite();$('bahn').scrollLeft=1e6}
function schlagTaste(art){
  const am=modus==='schlag'?Z.liste.length:wahl,d=Z.liste[am-1],g=grund(d,art);meldung='';
  if(am>=40)meldung='Mehr als 40 Schläge gehen nicht.';else if(modus==='schlag'&&!gueltig())meldung='Erst die rot markierten Schläge in Ordnung bringen.';else if(g)meldung=g;
  if(meldung)return eingabe();
  if(modus==='schlag'){Z.liste.push(vollstaendig({art,ziel:neuer(d).ziel,...(art==='Aufschlag'||art==='Schupf'?{laenge:kurz?'kurz':'lang'}:{})},d));wahl=am;modus='ziel'}
  else{const s=Z.liste[am];if(s.art===art)return eingabe();delete s.laenge;delete s.schnitt;s.art=art;if(hatLaenge(s))s.laenge=kurz?'kurz':'lang';Z.liste[am]=vollstaendig(s,d)}
  geaendert();zumTreffer(wahl);male();if(modus==='ziel')$('bahn').scrollLeft=1e6;
}
function zielTaste(z){
  if(modus==='schlag'){meldung='Erst den Schlag wählen, dann die Platzierung.';return eingabe()}
  const s=Z.liste[wahl];delete s.zielx;s.ziel=z;const fertig=modus==='ziel';if(fertig)modus='schlag';meldung='';geaendert();if(fertig)$('bahn').scrollLeft=1e6;
}
function laengeTaste(l){
  const s=Z.liste[wahl];meldung='';
  if(modus==='schlag'){kurz=l?l==='kurz':!kurz;return eingabe()}
  if(!hatLaenge(s)){meldung=`${s.art} ist immer lang.`;return eingabe()}
  s.laenge=l||(s.laenge==='kurz'?'lang':'kurz');kurz=s.laenge==='kurz';
  if(s.art==='Aufschlag')s.schnitt=s.laenge==='kurz'?'US':'OS'; // das Übliche, mit U änderbar
  geaendert();
}
function schnittTaste(x){const s=Z.liste[wahl];if(modus==='schlag'&&Z.liste.length>1||s.art!=='Aufschlag'){meldung='Den Schnitt wählt man nur beim Aufschlag.';return eingabe()}meldung='';s.schnitt=x||(s.schnitt==='US'?'OS':'US');geaendert()}
function loesche(){if(Z.liste.length<2){Z.liste=[neuer(null)];wahl=0;modus='ziel'}else{const am=modus==='schlag'?Z.liste.length-1:wahl;if(!am)return;Z.liste.splice(am,1);wahl=Math.min(am,Z.liste.length-1);if(modus!=='aendern')modus='schlag';kurz=wieZuletzt()}meldung='';geaendert()}
function eingabe(){
  const neu=modus==='schlag',s=neu?null:Z.liste[wahl],nr=neu?Z.liste.length:wahl,d=Z.liste[nr-1],taste=(id,t)=>[...$(id).children].forEach((b,i)=>{const k=document.createElement('kbd');k.textContent=t[i];b.append(k)});
  $('etitel').textContent=`${modus==='aendern'?'Ändern: ':''}Schlag ${nr+1}, ${spieler(nr,Z.start)}`;
  const A=nr?ARTEN.slice(1):['Aufschlag'];wahlfeld('eart',A.map(a=>[a,a]),s&&s.art,schlagTaste,a=>neu&&!gueltig()?'Erst die roten Schläge in Ordnung bringen.':grund(d,a));taste('eart',A.map(a=>a[0]));
  const l=neu?(kurz?'kurz':'lang'):s.laenge||'lang';wahlfeld('elaenge',[['lang','lang'],['kurz','kurz']],l,laengeTaste,x=>s&&!hatLaenge(s)&&x==='kurz'?'Nur Aufschlag und Schupf gehen kurz.':null);taste('elaenge',['','L']);
  $('s4').hidden=!s||s.art!=='Aufschlag';if(!$('s4').hidden){wahlfeld('eschnitt',[['US','US'],['OS','OS']],s.schnitt,schnittTaste);taste('eschnitt',['','U'])}
  wahlfeld('eziel',ZONEN.map(z=>[z,z]),modus==='aendern'&&s.zielx===undefined?s.ziel:null,zielTaste,()=>neu?'Erst den Schlag wählen.':null);taste('eziel',['R','M','V']);
  $('s1').classList.toggle('dran',neu);$('s2').classList.toggle('dran',modus==='ziel');$('emeldung').textContent=meldung;
}
// Nach einem Mausklick den Knopf loslassen, sonst löst Enter oder Leertaste ihn noch einmal aus
addEventListener('click',e=>{if(e.detail>0){const b=e.target.closest('button');if(b&&!b.closest('dialog'))b.blur()}});
$('hilfe').onclick=()=>$('tasten').showModal();
// Rückgängig
const frueher=[];let zuletzt='';
function merke(){const j=JSON.stringify({start:Z.start,liste:Z.liste});if(j===zuletzt)return;if(zuletzt)frueher.push(zuletzt);if(frueher.length>100)frueher.shift();zuletzt=j}
function zurueck(){const j=frueher.pop();if(!j)return;zuletzt=j;Object.assign(Z,JSON.parse(j));modus='schlag';kurz=wieZuletzt();meldung='';wahl=Z.liste.length-1;geaendert()}
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||/TEXTAREA|SELECT/.test(e.target.tagName)||e.target.type==='text')return;
  const k=e.key.toLowerCase(),regler=e.target.type==='range'||e.target.id==='leiste';
  if((e.ctrlKey||e.metaKey)&&k==='z'&&!e.shiftKey){e.preventDefault();return zurueck()}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  let f=null;
  if(TASTE[k])f=()=>schlagTaste(TASTE[k]);else if(ZTASTE[k])f=()=>zielTaste(ZTASTE[k]);
  else if(k==='l')f=()=>laengeTaste();else if(k==='u')f=()=>schnittTaste();
  else if(k==='h')f=()=>{const s=Z.liste[wahl];if(s.art==='Aufschlag'||modus==='schlag')return;s.hand=handVon(s,Z.liste[wahl-1])==='VH'?'RH':'VH';geaendert()};
  else if(k==='delete'||k==='backspace')f=loesche;
  else if(k==='escape'||(k==='enter'&&!/BUTTON|INPUT|SUMMARY/.test(e.target.tagName)))f=()=>modus==='aendern'&&weiter();
  else if(!regler&&k==='arrowleft')f=()=>waehle(modus==='schlag'?Z.liste.length-1:Math.max(0,wahl-1));
  else if(!regler&&k==='arrowright')f=()=>{if(modus==='aendern')wahl<Z.liste.length-1?waehle(wahl+1):weiter()};
  if(f&&!(e.repeat&&!k.startsWith('arrow'))){e.preventDefault();f()}
});
// ---------- Einstellungen des Schlags ----------
function wahlfeld(id,werte,jetzt,setze,aus=()=>null){const el=$(id);el.textContent='';for(const [w,t] of werte){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',w===jetzt);const g=aus(w);if(g){b.disabled=true;b.title=g}b.onclick=()=>setze(w);el.append(b)}}
function seite(){
  eingabe();
  const s=Z.liste[wahl],d=Z.liste[wahl-1],w=spieler(wahl,Z.start),g=grund(d,s.art),emp=w==='A'?'B':'A',auf=s.art==='Aufschlag';
  $('stitel').textContent=`Schlag ${wahl+1}, Spieler ${w}`;$('warum').hidden=!g;$('warum').textContent=g||'';
  if(g){const b=document.createElement('button');b.textContent='Alles passend machen';b.style.marginLeft='8px';b.onclick=()=>{Z.liste=repariere(Z.liste);geaendert()};$('warum').append(b)}
  const neu=o=>{Object.assign(s,o);for(const k in s)if(s[k]===undefined)delete s[k];Z.liste[wahl]=vollstaendig(s,d);geaendert()};
  wahlfeld('art',(wahl?ARTEN.slice(1):['Aufschlag']).map(a=>[a,a]),s.art,a=>{delete s.laenge;delete s.schnitt;neu({art:a})},a=>grund(d,a));
  $('fhand').hidden=auf;wahlfeld('hand',[[undefined,'automatisch'],['VH','VH'],['RH','RH']],s.hand,h=>neu({hand:h}));
  $('faus').hidden=!auf;wahlfeld('aus',[['RH','RH-Ecke'],['VH','VH-Ecke']],s.aus||'RH',h=>neu({aus:h}));
  $('flaenge').hidden=!auf&&s.art!=='Schupf';wahlfeld('laenge',[['kurz','kurz'],['lang','lang']],s.laenge,l=>{wahl===Z.liste.length-1&&modus==='schlag'&&(modus='aendern');laengeTaste(l)});
  $('fschnitt').hidden=!auf;wahlfeld('schnitt',[['US','Unterschnitt'],['OS','Oberschnitt']],s.schnitt,l=>neu({schnitt:l}));
  wahlfeld('zone',ZONEN.map(z=>[z,z]),s.zielx===undefined?s.ziel:null,z=>neu({ziel:z,zielx:undefined}));
  $('satz').textContent=satz(s,d||{ziel:'RH'},w);
  const text={tempo:x=>Math.round(x*100)+' %',bogen:x=>Math.round(x*100)+' %',blatt:x=>x==0?'normal':Math.abs(x)+'° '+(x<0?'zu':'offen')};
  for(const k of ['tempo','bogen','blatt']){const e=$(k),o=e.nextElementSibling,x=s[k]??(k==='blatt'?0:1);e.value=x;o.textContent=text[k](x);e.oninput=()=>{const y=+e.value;o.textContent=text[k](y);if(y===(k==='blatt'?0:1))delete s[k];else s[k]=y;geaendert(false)}}
  // kleiner Tisch zum Zielen: Empfänger immer oben
  const c=$('ziel').firstChild,G=c.getContext('2d');G.clearRect(0,0,c.width,c.height);const Wz=wege(Z.liste.slice(0,wahl+1),Z.start),m=zeichneTisch(G,0,0,c.height,Wz,[[wahl,1,1]],{nummern:false});
  const px=s.zielx??platz(emp,s.ziel),kurz=s.laenge==='kurz'&&(auf||s.art==='Schupf'),py=emp==='B'?(kurz?62:24):(kurz?212:250);G.fillStyle='#17211c';G.strokeStyle='#fff';G.lineWidth=5;G.beginPath();G.arc(m.X(px),m.Y(py),12,0,7);G.fill();G.stroke();
  const zeig=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*c.width/m.k-16,cm=Math.round(Math.min(144,Math.max(8,x)));neu({zielx:cm,ziel:zoneVon(emp,cm)})};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);zeig(e);c.onpointermove=zeig};c.onpointerup=c.onpointercancel=()=>c.onpointermove=null;
  $('weg').disabled=wahl===0;
}
$('davor').onclick=()=>{Z.liste.splice(wahl+1,0,neuer(Z.liste[wahl]));wahl++;modus='aendern';geaendert()};
$('weg').onclick=loesche;
$('zurueck').onclick=()=>{for(const k of ['tempo','bogen','blatt','zielx','hand','aus'])delete Z.liste[wahl][k];Z.liste[wahl]=vollstaendig(Z.liste[wahl],Z.liste[wahl-1]);geaendert()};
// ---------- Text ----------
let vonText=false;
$('text').oninput=()=>{const r=lies($('text').value),i=$('textinfo');i.className=r.fehler.length?'schlecht':'';i.textContent=r.fehler[0]||'';if(r.liste.length&&r.liste[0].art==='Aufschlag'){vonText=true;const alt=Z.liste;Z.start=r.start;
  Z.liste=r.liste.map((s,k)=>{const a=alt[k];return a&&a.art===s.art&&a.ziel===s.ziel?{...s,...Object.fromEntries(['tempo','bogen','blatt','zielx','aus'].filter(x=>a[x]!==undefined).map(x=>[x,a[x]]))}:s});wahl=Z.liste.length-1;modus='schlag';kurz=wieZuletzt();geaendert();vonText=false}};
$('text').onblur=()=>{if(!$('textinfo').className)$('text').value=schreibe(Z.liste,Z.start)};
// ---------- Bild ----------
for(const k in FAHRTEN)$('kamera').add(new Option(FAHRTEN[k],k));
for(const k of ['kamera','lupe','ansicht','format'])$(k).onchange=()=>{Z[k]=$(k).value;if(k==='kamera'&&Z.kamera==='frei'){S.cam.up.set(0,1,0);S.cam.position.set(...kamera('schraeg',{v:0,zeit,match,format:seiten()[0]/seiten()[1]}).pos)}orbit.enabled=Z.kamera==='frei';if(Z.kamera==='frei')orbit.update();sichern();baue();male()};
for(const k of ['untertitel','spur'])$(k).onchange=()=>{Z[k]=$(k).checked;sichern();male()};
$('banden').oninput=()=>{Z.banden=$('banden').value;S.bande(Z.banden);sichern();male()};
for(const w of 'AB')['Trikot','Ärmel','Nähte'].forEach((n,i)=>{const f=document.createElement('input');f.type='color';f.title=n;f.setAttribute('aria-label',`${n} von ${w}`);f.oninput=()=>{Z.farben[w][i]=f.value;S.trikot(w,i,f.value);sichern();male()};$('farben'+w).append(f)});
function einstellungen(){for(const k of ['kamera','lupe','ansicht','format','banden'])$(k).value=Z[k];$('untertitel').checked=Z.untertitel;$('spur').checked=Z.spur;for(const w of 'AB')[...$('farben'+w).children].forEach((f,i)=>{f.value=Z.farben[w][i];S.trikot(w,i,Z.farben[w][i])});S.bande(Z.banden);orbit.enabled=Z.kamera==='frei'}
// ---------- Speichern, Laden ----------
function sichern(){try{localStorage.setItem('spielzug',JSON.stringify(Z))}catch{}}
function lade(o){Z=o;wahl=Z.liste.length-1;modus='schlag';kurz=wieZuletzt();meldung='';v=0;match=null;einstellungen();geaendert()}
$('beispiel').add(new Option('Beispiele',''));for(const n in BEISPIELE)$('beispiel').add(new Option(n,n));
$('beispiel').onchange=()=>{const n=$('beispiel').value;if(n){const r=lies(BEISPIELE[n]);lade({...Z,start:r.start,liste:r.liste})}$('beispiel').value=''};
$('neu').onclick=()=>{lade({...Z,start:'A',liste:[neuer(null)]});modus='ziel';knoten();seite()};
const ladeRunter=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)};
$('speichern').onclick=()=>ladeRunter(new Blob([JSON.stringify(Z,null,1)],{type:'application/json'}),'spielzug.json');
$('oeffnen').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{lade(pruefeStand(JSON.parse(await f.text())))}catch(x){$('textinfo').className='schlecht';$('textinfo').textContent='Datei nicht lesbar: '+x.message}};
$('link').onclick=async()=>{const u=location.href.split('#')[0]+'#z='+pack(Z);try{await navigator.clipboard.writeText(u);$('link').textContent='Kopiert'}catch{location.hash='z='+pack(Z);$('link').textContent='Link steht oben in der Adresse'}setTimeout(()=>$('link').textContent='Link kopieren',2500)};
// ---------- Video ----------
const masse=()=>{const [a,b]=seiten(),k=+$('groesse').value;return a>=b?[Math.round(k*a/b/2)*2,k]:[k,Math.round(k*b/a/2)*2]};
const info=()=>{const [w,h]=masse();$('exportinfo').textContent=`${w} × ${h}, ${zeit.dauer.toFixed(1).replace('.',',')} Sekunden, ${Math.round(zeit.dauer*+$('fps').value)} Bilder.`};
let stopp=false;
$('export').onclick=()=>{spiele(false);info();$('los').disabled=!gueltig();if(!gueltig())$('exportinfo').textContent='Erst die rot markierten Schläge in Ordnung bringen.';$('exportfenster').showModal()};$('groesse').onchange=$('fps').onchange=info;
async function rechne(w,h,fps,melde){
  rechnet=true;const c=document.createElement('canvas'),o=document.createElement('canvas');c.width=o.width=w;c.height=o.height=h;const g=c.getContext('2d'),og=o.getContext('2d');S.R.setPixelRatio(1);S.R.setSize(w,h,false);
  try{return await exportiere({breite:w,hoehe:h,fps,dauer:zeit.dauer,abbruch:()=>stopp,fortschritt:melde,bild:t=>{bildAuf(og,w,h,Math.min(t,zeit.dauer-1e-4));if(Z.ansicht!=='2d')g.drawImage(S.R.domElement,0,0,w,h);g.drawImage(o,0,0);return c}})}
  finally{rechnet=false;male()}
}
$('los').onclick=async()=>{const [w,h]=masse(),fps=+$('fps').value,p=$('fort');stopp=false;$('los').disabled=true;p.hidden=false;p.value=0;const t0=performance.now();
  try{const r=await rechne(w,h,fps,q=>{p.value=q;const rest=(performance.now()-t0)/1000*(1-q)/q;$('exportinfo').textContent=`${Math.round(q*100)} %, noch etwa ${Math.max(1,Math.round(rest))} s. Das Fenster bitte offen lassen.`});
    if(r){ladeRunter(r.blob,'spielzug.mp4');$('exportinfo').textContent=`Fertig: spielzug.mp4, ${(r.blob.size/1e6).toFixed(1).replace('.',',')} MB.`}}
  catch(e){$('exportinfo').textContent=e.message}p.hidden=true;$('los').disabled=false};
$('zu').onclick=()=>$('exportfenster').close();$('exportfenster').onclose=()=>stopp=true;

// ---------- Alles auffrischen ----------
function alles(neuRechnen=true){if(neuRechnen)baue();knoten();seite();male()}
function geaendert(ganz=true){merke();sichern();baue();if(!vonText){$('text').value=schreibe(Z.liste,Z.start);$('textinfo').textContent='';$('textinfo').className=''}knoten();if(ganz)seite();male()}
new ResizeObserver(male).observe($('rahmen'));
wahl=Z.liste.length-1;kurz=wieZuletzt();einstellungen();geaendert();
window.studio={get Z(){return Z},get zeit(){return zeit},get match(){return match},rechne,zu(x){spiele(false);v=x;male()},lade:o=>lade(pruefeStand(o))};
spiele(!matchMedia('(prefers-reduced-motion:reduce)').matches);
