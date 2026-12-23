// Übungsblatt und Trainingsplan als A4-Seiten: Beschreibung für A und B und Tischbilder von oben.
// Dieselben Seiten werden angezeigt und als PDF gespeichert.
import {spieler,satz,pruefe} from './regeln.js';
import {wege,zeichneTisch} from './tisch2d.js';
import {t} from './sprache.js';
export const B=1654,H=2339; // A4 bei 200 dpi
const R=130,BR=B-2*R,TINTE='#17211c',LEISE='#5d6a63';
const schrift=(px,fett,schmal)=>`${fett?600:400} ${px}px '${schmal?'Barlow Semi Condensed':'Barlow'}',sans-serif`;
export const gueltigerTeil=liste=>{const n=pruefe(liste).findIndex(Boolean);return n<0?liste:liste.slice(0,n)};
export function beschreibe(liste,start='A'){
  const o={A:[],B:[]};
  liste.forEach((s,i)=>{const wer=spieler(i,start),x=satz(s,liste[i-1]||{ziel:'RH'},wer).replace(/^[AB]: /,'');o[wer].push({nr:i+1,text:x[0].toUpperCase()+x.slice(1)})});
  return o;
}
function umbruch(g,text,breit){
  const out=[];for(const absatz of String(text).split('\n')){let z='';for(const w of absatz.split(/\s+/)){const v=z?z+' '+w:w;if(!z||g.measureText(v).width<=breit)z=v;else{out.push(z);z=w}}out.push(z)}return out;
}
// Bausteine untereinander: {h, mit (bleibt beim nächsten), mal(g,y)}
function bausteine(mess,doc){
  const A=[],luecke=(h,mit)=>A.push({h,mit,leer:true,mal(){}});
  const text=(inhalt,px,farbe=TINTE)=>{mess.font=schrift(px);for(const z of umbruch(mess,inhalt,BR))A.push({h:px*1.4,mal(g,y){g.font=schrift(px);g.fillStyle=farbe;g.fillText(z,R,y+px,BR)}})};
  mess.font=schrift(76,true,true);
  for(const z of umbruch(mess,doc.titel,BR))A.push({h:92,mit:true,mal(g,y){g.font=schrift(76,true,true);g.fillStyle=TINTE;g.fillText(z,R,y+70,BR)}});
  const minuten=doc.teile.reduce((a,x)=>a+(+x.minuten||0),0);
  if(minuten&&!doc.einzeln)text(t('Dauer: ','Duration: ')+minuten+t(' Minuten',' minutes'),34,LEISE);
  doc.teile.forEach((teil,nr)=>{
    luecke(34);
    if(!doc.einzeln){
      const kopf=`${nr+1}. ${teil.titel||(teil.typ==='uebung'?t('Übung','Drill'):t('Freier Teil','Free part'))}`,min=+teil.minuten?teil.minuten+' min':'';
      A.push({h:88,mit:true,mal(g,y){g.fillStyle=TINTE;g.font=schrift(34);const mb=min?g.measureText(min).width+30:0;g.textAlign='right';g.fillText(min,B-R,y+50);g.textAlign='left';g.font=schrift(50,true,true);g.fillText(kopf,R,y+50,BR-mb);g.fillRect(R,y+66,BR,3)}});
    }
    if(teil.typ==='frei'){if(teil.text)text(teil.text,34);return}
    if(teil.notiz){text(teil.notiz,34);luecke(20)}
    const L=gueltigerTeil(teil.liste);if(!L.length)return;
    const d=beschreibe(L,teil.start),sb=(BR-60)/2;mess.font=schrift(32);
    const spalten=['A','B'].map(w=>d[w].map(x=>({nr:x.nr,z:umbruch(mess,x.text,sb-60)})));
    A.push({h:66,mit:true,mal(g,y){['A','B'].forEach((w,k)=>{const x=R+k*(sb+60);
      g.fillStyle='#2b7257';g.fillRect(x,y+12,36,36);g.fillStyle=w==='A'?'#ffc72c':'#fff';g.fillRect(x+6,y+27,24,7);
      g.fillStyle=TINTE;g.font=schrift(38,true,true);g.fillText(t('Spieler ','Player ')+w,x+52,y+44)})}});
    const n=Math.max(spalten[0].length,spalten[1].length);
    for(let i=0;i<n;i++){
      const zeilen=Math.max(...spalten.map(s=>s[i]?s[i].z.length:0));
      A.push({h:zeilen*44+6,mit:true,mal(g,y){spalten.forEach((s,k)=>{const x=s[i];if(!x)return;const px=R+k*(sb+60);g.fillStyle=TINTE;g.font=schrift(32,true);g.fillText(x.nr,px,y+32);g.font=schrift(32);x.z.forEach((z,j)=>g.fillText(z,px+52,y+32+j*44,sb-52))})}});
    }
    luecke(26,true); // Beschreibung und erste Tischreihe bleiben zusammen
    const W=wege(L,teil.start),jeReihe=4,abstand=40,tb=(BR-(jeReihe-1)*abstand)/jeReihe,th=tb*310/184.5,paare=[];
    for(let i=0;i<L.length;i+=2)paare.push(i+1<L.length?[i,i+1]:[i]);
    for(let i=0;i<paare.length;i+=jeReihe){
      const reihe=paare.slice(i,i+jeReihe);
      A.push({h:th+74,mal(g,y){reihe.forEach((p,k)=>{const x=R+k*(tb+abstand);zeichneTisch(g,x,y,th,W,p.map(j=>[j,1,1]));
        g.fillStyle=LEISE;g.font=schrift(28);g.textAlign='center';g.textBaseline='alphabetic';g.fillText(p.length>1?t(`Schlag ${p[0]+1} und ${p[1]+1}`,`Strokes ${p[0]+1} and ${p[1]+1}`):t('Schlag ','Stroke ')+(p[0]+1),x+tb/2,y+th+38);g.textAlign='left'})}});
    }
  });
  return A;
}
function verteile(A){
  const S=[[]];let y=R;
  for(let i=0;i<A.length;){
    let j=i,h=A[i].h;while(A[j].mit&&j+1<A.length){j++;h+=A[j].h}
    if(y+h>H-R&&y>R){S.push([]);y=R}
    for(;i<=j;i++){const a=A[i];if(a.leer&&y===R)continue;if(y+a.h>H-R&&y>R){S.push([]);y=R}S.at(-1).push([a,y]);y+=a.h}
  }
  return S;
}
// Liefert je Seite ein Canvas. mass < 1 für die Vorschau.
export function seiten(doc,mass=1){
  const mess=document.createElement('canvas').getContext('2d');
  return verteile(bausteine(mess,doc)).map(inhalt=>{
    const c=document.createElement('canvas');c.width=Math.round(B*mass);c.height=Math.round(H*mass);const g=c.getContext('2d');
    g.scale(mass,mass);g.fillStyle='#fff';g.fillRect(0,0,B,H);
    for(const [a,y] of inhalt){g.textAlign='left';g.textBaseline='alphabetic';a.mal(g,y)}
    return c;
  });
}
// PDF aus JPEG-Seiten, ohne fremde Bibliothek
export function pdfAus(bilder){ // [{daten:Uint8Array (JPEG), breite, hoehe}]
  const enc=new TextEncoder(),teile=[],orte=[];let lang=0;
  const dazu=x=>{const b=typeof x==='string'?enc.encode(x):x;teile.push(b);lang+=b.length};
  const objekt=(nr,kopf,strom)=>{orte[nr]=lang;dazu(`${nr} 0 obj\n${kopf}\n`);if(strom){dazu('stream\n');dazu(strom);dazu('\nendstream\n')}dazu('endobj\n')};
  dazu('%PDF-1.4\n');
  objekt(1,'<< /Type /Catalog /Pages 2 0 R >>');
  objekt(2,`<< /Type /Pages /Count ${bilder.length} /Kids [${bilder.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`);
  bilder.forEach((b,i)=>{const n=3+i*3,inhalt=enc.encode('q 595.28 0 0 841.89 0 0 cm /S Do Q');
    objekt(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents ${n+1} 0 R /Resources << /XObject << /S ${n+2} 0 R >> >> >>`);
    objekt(n+1,`<< /Length ${inhalt.length} >>`,inhalt);
    objekt(n+2,`<< /Type /XObject /Subtype /Image /Width ${b.breite} /Height ${b.hoehe} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.daten.length} >>`,b.daten)});
  const xref=lang,anzahl=3+bilder.length*3;
  dazu(`xref\n0 ${anzahl}\n0000000000 65535 f \n`);for(let i=1;i<anzahl;i++)dazu(String(orte[i]).padStart(10,'0')+' 00000 n \n');
  dazu(`trailer\n<< /Size ${anzahl} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(teile,{type:'application/pdf'});
}
export async function pdf(doc){
  const bilder=[];
  for(const c of seiten(doc)){const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.92));bilder.push({daten:new Uint8Array(await blob.arrayBuffer()),breite:c.width,hoehe:c.height});c.width=c.height=0}
  return pdfAus(bilder);
}
