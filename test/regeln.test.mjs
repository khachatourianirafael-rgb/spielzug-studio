import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {lies,schreibe,grund,erlaubt,pruefe,repariere,neuer,fuerMatch,zoneVon,platz,ZONEN,ARTEN,vollstaendig} from '../src/regeln.js';
import {pdfAus,beschreibe} from '../src/blatt.js';
import {Match} from '../src/play.js';import {Zeit,ZEITLUPE} from '../src/zeit.js';import {kamera,FAHRTEN} from '../src/kamera.js';import {wege} from '../src/tisch2d.js';
const FIG=JSON.parse(fs.readFileSync(new URL('../assets/figuren.json',import.meta.url)));
const TXT='A: Aufschlag kurz US in RH\nB: Schupf lang in VH\nA: VH-Topspin diagonal\nB: Block parallel\nA: Topspin in Mitte';
test('Schnelleingabe',()=>{const r=lies(TXT);assert.deepEqual(r.fehler,[]);assert.equal(r.liste.length,5);assert.equal(r.liste[2].ziel,'VH');assert.equal(r.liste[3].ziel,'RH');
  const z=lies(schreibe(r.liste,r.start));assert.deepEqual(z.fehler,[]);assert.deepEqual(z.liste.map(s=>s.art+s.ziel+(s.laenge||'')),r.liste.map(s=>s.art+s.ziel+(s.laenge||'')))});
test('Ohne Angabe ist alles lang',()=>assert.deepEqual(lies('A: Aufschlag in VH\nB: Topspin').liste[0].laenge,'lang'));
test('B beginnt',()=>assert.equal(lies('B: Aufschlag lang OS in VH').start,'B'));
test('unbekanntes Wort und falscher Schlag werden gemeldet',()=>{assert.equal(lies('Aufschlag kurz\nTopspin').fehler.length,1);assert.equal(lies('Aufschlag quatsch').fehler.length,1)});
test('Regeln',()=>{const k={art:'Aufschlag',laenge:'kurz',schnitt:'US'},u={art:'Schupf',laenge:'lang'},o={art:'Topspin'};
  assert.deepEqual(erlaubt(k),['Schupf','Flip']);assert.deepEqual(erlaubt(u),['Topspin','Schupf']);assert.deepEqual(erlaubt(o),['Topspin','Konter','Block']);assert.deepEqual(erlaubt(null),['Aufschlag'])});
test('Reparieren ergibt immer einen gültigen Ballwechsel',()=>{let r=1;const z=n=>(r=(r*16807)%2147483647)%n;
  for(let k=0;k<300;k++){const l=Array.from({length:2+z(8)},()=>({art:ARTEN[z(6)],ziel:ZONEN[z(3)],laenge:z(2)?'kurz':'lang'}));assert.ok(repariere(l).every((s,i,a)=>!grund(a[i-1],s.art)))}});
test('Zonen',()=>{for(const w of 'AB')for(const z of ZONEN)assert.equal(zoneVon(w,platz(w,z)),z)});
test('Zufällige Ballwechsel lassen sich animieren, der Schläger trifft den Ball',()=>{let r=7;const z=n=>(r=(r*16807)%2147483647)%n;
  for(let k=0;k<60;k++){const l=[];for(let i=0;i<3+z(7);i++){const d=l[i-1],e=erlaubt(d);l.push(vollstaendig({art:e[z(e.length)],ziel:ZONEN[z(3)],laenge:z(2)?'kurz':'lang',tempo:.8+z(5)/10,bogen:.8+z(5)/10,blatt:z(21)-10},d))}
    const m=new Match(FIG,fuerMatch(l,z(2)?'A':'B'));assert.equal(m.S.length,l.length);
    for(const s of m.S){m.posePlayer(s.wer,s.hit,m.ball(s.hit));const W=m.rig[s.wer].p['wrist.R'],b=m.contactBall(s),d=Math.hypot(W[0]-b[0],W[1]-b[1],W[2]-b[2]);assert.ok(d<.3,`${s.schlag}: Hand ${d.toFixed(2)} m vom Ball`)}
    for(let T=0;T<m.total;T+=.05)assert.ok(m.ball(T).every(Number.isFinite))}});
test('Ball landet dort, wo er soll',()=>{for(const zielx of [12,40,76,110,140]){const l=[vollstaendig({art:'Aufschlag',laenge:'lang',ziel:zoneVon('B',zielx),zielx})];const m=new Match(FIG,fuerMatch(l)),b=m.bounces(m.S[0]).at(-1).p;assert.ok(Math.abs(b[0]-zielx)<1.5,`${b[0]} statt ${zielx}`)}});
test('Zeitlupe: läuft vorwärts, trifft jeden Schlag',()=>{const m=new Match(FIG,fuerMatch(lies(TXT).liste));for(const a in ZEITLUPE){const Z=new Zeit(m,a);let p=-1;for(let v=0;v<Z.dauer;v+=1/60){const T=Z.zuT(v);assert.ok(T>p);p=T}
  for(const s of m.S)assert.ok(Math.abs(Z.zuT(Z.zuV(s.hit))-s.hit)<.004)}
  assert.ok(new Zeit(m,'stark').dauer>new Zeit(m,'aus').dauer*2)});
test('Kamera: ruhig, nie im Tisch, nie unter dem Boden',()=>{const m=new Match(FIG,fuerMatch(lies(TXT).liste));
  for(const f in FAHRTEN)for(const format of [16/9,9/16,1])for(const a of ['aus','leicht','stark','stand']){const zeit=new Zeit(m,a);let p=null;
    for(let v=0;v<zeit.dauer;v+=1/60){const k=kamera(f,{v,T:zeit.zuT(v),zeit,match:m,format});if(!k)continue;const [x,y,z]=k.pos;assert.ok(k.pos.every(Number.isFinite));assert.ok(y>.3);assert.ok(!(Math.abs(x)<.85&&Math.abs(z)<1.45&&y<1));
      if(p&&a!=='aus'){const d=Math.hypot(x-p[0],y-p[1],z-p[2])*60;assert.ok(d<(format<1?14:12),`${f}/${a}/${format.toFixed(2)}: ${d.toFixed(1)} m/s`)}p=k.pos}}});
test('2D-Wege',()=>{const W=wege(lies(TXT).liste);assert.equal(W.length,5);assert.ok(W[0].P.length>20);assert.equal(W[2].P.length,2)});

test('Nur wohin: der Schlag kommt automatisch',()=>{const r=lies('rh rh vh rh mitte');assert.deepEqual(r.fehler,[]);assert.deepEqual(r.liste.map(s=>s.art),['Aufschlag','Block','Topspin','Block','Topspin']);assert.deepEqual(r.liste.map(s=>s.ziel),['RH','RH','VH','RH','Mitte'])});
test('Englische Eingabe',()=>{const r=lies('A: serve short backspin to BH\nB: BH push long to FH\nA: FH topspin cross-court');assert.deepEqual(r.fehler,[]);assert.deepEqual(r.liste.map(s=>s.art),['Aufschlag','Schupf','Topspin']);assert.equal(r.liste[0].schnitt,'US')});
test('PDF hat eine Seite je Bild',async()=>{const b={daten:new Uint8Array([255,216,255,217]),breite:1,hoehe:1};const x=await pdfAus([b,b]).text();assert.ok(x.startsWith('%PDF-')&&x.includes('/Count 2'))});
test('Text unter dem Tisch: wer, was, wohin',()=>{const d=beschreibe(lies('A: Aufschlag kurz US in RH\nB: Schupf lang in VH\nA: VH-Topspin in RH').liste);assert.deepEqual(d.map(e=>e.wer+': '+e.text),['A: Kurzer Aufschlag mit Unterschnitt in die RH','B: RH-Schupf lang in die VH','A: VH-Topspin in die RH'])});
