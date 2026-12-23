// Übungsblatt und Trainingsplan als A4-Seiten: Tischbilder von oben, darunter je Tisch Spieler A und B.
// Dieselben Seiten werden angezeigt und als PDF gespeichert.
import {spieler,schlagName,pruefe} from './regeln.js';
import {wege,zeichneTisch} from './tisch2d.js';
import {t,seitenName} from './sprache.js';
export const B=1654,H=2339; // A4 bei 200 dpi
const R=130,BR=B-2*R,TINTE='#17211c',LEISE='#5d6a63';
const schrift=(px,fett,schmal)=>`${fett?600:400} ${px}px '${schmal?'Barlow Semi Condensed':'Barlow'}',sans-serif`;
export const gueltigerTeil=liste=>{const n=pruefe(liste).findIndex(Boolean);return n<0?liste:liste.slice(0,n)};
// Je Schlag: wer, was und wohin, z. B. „RH-Schupf in die VH“
export function beschreibe(liste,start='A'){
  return liste.map((x,i)=>{
    const davor=liste[i-1]||{ziel:'RH'},nach=x.ziel==='Mitte'?t('in die Mitte','to the middle'):t('in die '+x.ziel,'to '+seitenName(x.ziel));
    const kurz=x.laenge==='kurz';let was;
    if(x.art==='Aufschlag')was=t(`${kurz?'Kurzer':'Langer'} Aufschlag mit ${x.schnitt==='OS'?'Oberschnitt':'Unterschnitt'}`,`${kurz?'Short':'Long'} ${x.schnitt==='OS'?'topspin':'backspin'} serve`);
    else{const name=schlagName(x,davor),um=davor.ziel==='RH'&&name.startsWith(t('VH-','FH '));
      was=(um?t('umläuft, ','steps around, '):'')+name+(x.art==='Schupf'?' '+t(x.laenge,kurz?'short':'long'):'')}
    was=`${was} ${nach}`;
    return {nr:i+1,wer:spieler(i,start),text:was[0].toUpperCase()+was.slice(1)};
  });
}
function umbruch(g,text,breit){
  const out=[];for(const absatz of String(text).split('\n')){let z='';for(const w of absatz.split(/\s+/)){const v=z?z+' '+w:w;if(!z||g.measureText(v).width<=breit)z=v;else{out.push(z);z=w}}out.push(z)}return out;
}
// Bausteine untereinander: {h, mit (bleibt beim nächsten), mal(g,y)}
function bausteine(mess,doc){
  const A=[],luecke=(h,mit)=>A.push({h,mit,leer:true,mal(){}});
  const text=(inhalt,px,farbe=TINTE,mit)=>{mess.font=schrift(px);for(const z of umbruch(mess,inhalt,BR))A.push({h:px*1.4,mit,mal(g,y){g.font=schrift(px);g.fillStyle=farbe;g.fillText(z,R,y+px,BR)}})};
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
    if(teil.notiz){text(teil.notiz,34,TINTE,true);luecke(20,true)}
    const L=gueltigerTeil(teil.liste);if(!L.length)return;
    const W=wege(L,teil.start),d=beschreibe(L,teil.start),jeReihe=4,abstand=40,tb=(BR-(jeReihe-1)*abstand)/jeReihe,th=tb*310/184.5,paare=[];
    for(let i=0;i<L.length;i+=2)paare.push(i+1<L.length?[i,i+1]:[i]);
    mess.font=schrift(30);
    const unter=paare.map(p=>p.map(j=>({...d[j],z:umbruch(mess,d[j].text,tb-40)}))); // Text unter jedem Tisch
    const hoch=e=>44+e.z.length*40+18;
    for(let i=0;i<paare.length;i+=jeReihe){
      const reihe=paare.slice(i,i+jeReihe),texte=unter.slice(i,i+jeReihe),unten=Math.max(...texte.map(x=>x.reduce((a,e)=>a+hoch(e),0)));
      A.push({h:th+24+unten+30,mal(g,y){reihe.forEach((p,k)=>{const x=R+k*(tb+abstand);zeichneTisch(g,x,y,th,W,p.map(j=>[j,1,1]));
        let u=y+th+24;
        for(const e of texte[k]){
          g.fillStyle='#2b7257';g.fillRect(x,u+4,28,28);g.fillStyle=e.wer==='A'?'#ffc72c':'#fff';g.fillRect(x+5,u+15,18,6);
          g.fillStyle=TINTE;g.font=schrift(34,true,true);g.fillText(t('Spieler ','Player ')+e.wer,x+40,u+30);
          g.font=schrift(30,true);g.fillText(e.nr,x,u+74);g.font=schrift(30);e.z.forEach((z,j)=>g.fillText(z,x+40,u+74+j*40,tb-40));
          u+=hoch(e)}
      })}});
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
