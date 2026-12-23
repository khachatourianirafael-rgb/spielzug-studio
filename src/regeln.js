// Tischtennis-Regeln ohne Zufall und ohne KI: Was geht auf welchen Ball? Dazu die Schnelleingabe als Text.
// Ein Schlag: {art, hand?, laenge?, schnitt?, ziel, zielx?, tempo?, bogen?, blatt?, aus?}
import {t,artName,seitenName} from './sprache.js';
export const ARTEN=['Aufschlag','Topspin','Konter','Block','Schupf','Flip'];
export const ZONEN=['RH','Mitte','VH'];
const gegner=w=>w==='A'?'B':'A';
export const spieler=(i,start='A')=>i%2?gegner(start):start;

// Mitte der Zonen in cm von links, von A aus gesehen
const PLATZ={A:{VH:134,Mitte:80,RH:18},B:{VH:18,Mitte:72,RH:134}};
export const platz=(empfaenger,ziel)=>PLATZ[empfaenger][ziel];
export const zoneVon=(empfaenger,x)=>{const y=empfaenger==='A'?x:152.5-x;return y<56?'RH':y>97?'VH':'Mitte'};

// Welcher Ball kommt an?
export function ball(s){
  if(!s)return null;
  if(s.art==='Aufschlag')return {kurz:s.laenge==='kurz',us:s.schnitt==='US'};
  if(s.art==='Schupf')return {kurz:s.laenge==='kurz',us:true};
  return {kurz:false,us:false};
}
export function ballText(s){const b=ball(s);return b?(b.kurz?t('kurz','short'):t('lang','long'))+', '+(b.us?t('Unterschnitt','backspin'):t('Oberschnitt','topspin')):''}

// null = geht, sonst der Grund, warum nicht
export function grund(davor,art){
  if(!davor)return art==='Aufschlag'?null:t('Der Ballwechsel beginnt mit einem Aufschlag.','A rally starts with a serve.');
  if(art==='Aufschlag')return t('Aufschlag geht nur als erster Schlag.','A serve can only be the first stroke.');
  const b=ball(davor);
  if(b.kurz)return art==='Schupf'||art==='Flip'?null:t('Auf einen kurzen Ball geht nur Schupf oder Flip.','A short ball can only be pushed or flicked.');
  if(art==='Flip')return t('Flip geht nur auf einen kurzen Ball.','A flick only works on a short ball.');
  if(b.us)return art==='Topspin'||art==='Schupf'?null:t('Auf Unterschnitt geht nur Topspin oder Schupf.','Against backspin only topspin or push work.');
  return art==='Schupf'?t('Oberschnitt lässt sich nicht schupfen.','Topspin cannot be pushed.'):null;
}
export const erlaubt=davor=>ARTEN.filter(a=>!grund(davor,a));
export const handVon=(s,davor)=>s.hand||(!davor?'VH':davor.ziel==='RH'?'RH':'VH');

// Fehlende Angaben sinnvoll füllen
export function vollstaendig(s,davor){
  const r={...s};
  if(r.art==='Aufschlag'){r.laenge=r.laenge||'lang';r.schnitt=r.schnitt||(r.laenge==='kurz'?'US':'OS');delete r.hand}
  else if(r.art==='Schupf'){r.laenge=r.laenge||'lang';delete r.schnitt}
  else{delete r.laenge;delete r.schnitt}
  if(r.art==='Flip'&&r.hand===undefined)r.hand=handVon(r,davor);
  r.ziel=r.ziel||'RH';return r;
}
export function neuer(davor){
  if(!davor)return vollstaendig({art:'Aufschlag',ziel:'RH'});
  const b=ball(davor),art=b.kurz?'Schupf':b.us||davor.art==='Block'?'Topspin':davor.art==='Konter'?'Konter':'Block';
  return vollstaendig({art,ziel:davor.ziel==='VH'?'VH':'RH'},davor);
}
// Prüft den ganzen Ballwechsel: je Schlag null oder ein Grund
export const pruefe=liste=>liste.map((s,i)=>grund(liste[i-1],s.art));
export const repariere=liste=>{const out=[];liste.forEach((s,i)=>{const d=out[i-1];out.push(grund(d,s.art)?vollstaendig({...neuer(d),ziel:s.ziel,zielx:s.zielx},d):vollstaendig(s,d))});return out};

const nach=z=>z==='Mitte'?t('in die Mitte','to the middle'):t('in die '+z,'to the '+seitenName(z));
export const wohin=(s,davor)=>s.art==='Aufschlag'||s.ziel==='Mitte'||davor.ziel==='Mitte'?nach(s.ziel):davor.ziel===s.ziel?t('diagonal','cross-court'):t('parallel','down the line');
export const schlagName=(s,davor)=>s.art==='Aufschlag'?artName(s.art):t(handVon(s,davor)+'-'+s.art,seitenName(handVon(s,davor))+' '+artName(s.art).toLowerCase());
export function satz(s,davor,wer){
  if(s.art==='Aufschlag'){const kurz=s.laenge==='kurz',os=s.schnitt==='OS';
    return `${wer}: `+t(`${kurz?'kurzer':'langer'} Aufschlag mit ${os?'Oberschnitt':'Unterschnitt'}`,`${kurz?'short':'long'} serve with ${os?'topspin':'backspin'}`)+' '+nach(s.ziel)}
  const um=handVon(s,davor)==='VH'&&davor&&davor.ziel==='RH',laenge=s.art==='Schupf'?' '+t(s.laenge,s.laenge==='kurz'?'short':'long'):'';
  return `${wer}: ${um?t('umläuft, ','steps around, '):''}${schlagName(s,davor)}${laenge} ${wohin(s,davor)}`;
}

// ---- Übergabe an die Animation ----
export function fuerMatch(liste,start='A'){
  return {name:'',danach:'ende',schlaege:liste.map((s,i)=>{const wer=spieler(i,start),d=liste[i-1];
    const o={wer,schlag:s.art==='Aufschlag'?'Aufschlag':handVon(s,d)+'-'+s.art,ziel:s.ziel,text:satz(s,d,wer)};
    for(const k of ['zielx','tempo','bogen','blatt','aus'])if(s[k]!==undefined)o[k]=s[k];
    if(s.art==='Aufschlag'){o.laenge=s.laenge;o.schnitt=s.schnitt}
    if(s.art==='Schupf'&&s.laenge==='kurz')o.laenge='kurz';
    return o})};
}

// ---- Schnelleingabe: deutsch oder englisch. Es reicht, wohin gespielt wird ----
const WORT={aufschlag:'Aufschlag',serve:'Aufschlag',service:'Aufschlag',topspin:'Topspin',ts:'Topspin',loop:'Topspin',konter:'Konter',drive:'Konter',counter:'Konter',block:'Block',schupf:'Schupf',push:'Schupf',flip:'Flip',flick:'Flip'};
const SEITE={vh:'VH',vorhand:'VH',fh:'VH',forehand:'VH',v:'VH',rh:'RH',rückhand:'RH',bh:'RH',backhand:'RH',r:'RH',mitte:'Mitte',m:'Mitte',middle:'Mitte'};
const FUELL=/^(in|auf|die|der|den|mit|nach|von|a|b|->|→|zu|zur|to|the|with|court|down|side|of|step|steps)$/;
const woerter=z=>z.toLowerCase().replace(/[,.:]/g,' ').replace(/(vh|rh|fh|bh|vorhand|rückhand|forehand|backhand|vor|rück)-/g,'$1 ').split(/\s+/).filter(Boolean);
export function lies(text){
  const liste=[],fehler=[];let start='A',nr=0,erste=true;
  for(const zeile of text.split(/\n|;/).map(z=>z.trim()).filter(z=>z&&!z.startsWith('#'))){
    nr++;let z=zeile.replace(/^\d+[.)]?\s*/,'');const m=z.match(/^([AB])(\s*:\s*|\s+)/i);if(m){if(erste)start=m[1].toUpperCase();z=z.slice(m[0].length)}
    erste=false;
    const w=woerter(z);
    // "rh vh mitte" in einer Zeile: jedes Wort ist ein Schlag
    const seiten=w.filter(x=>SEITE[x]);
    const teile=seiten.length>1&&w.every(x=>SEITE[x]||FUELL.test(x))?seiten.map(x=>[x]):[w];
    for(const wort of teile){
      const s={};let hand=null,ziel=null,richtung=null;
      for(const x of wort){
        const seite=SEITE[x];
        if(x==='topspin'&&s.art==='Aufschlag')s.schnitt='OS';
        else if(WORT[x])s.art=WORT[x];
        else if(seite){if(!s.art&&seite!=='Mitte'&&wort.some(y=>WORT[y]))hand=seite;else ziel=seite}
        else if(/^(kurz|short)/.test(x))s.laenge='kurz';else if(/^(lang|long)/.test(x))s.laenge='lang';
        else if(/^(us|unterschnitt|backspin)$/.test(x))s.schnitt='US';else if(/^(os|oberschnitt)$/.test(x))s.schnitt='OS';
        else if(/^(diag|cross)/.test(x))richtung='diagonal';else if(/^(para|line$)/.test(x))richtung='parallel';
        else if(/^(umläuft|umlaufen|around)$/.test(x))hand='VH';
        else if(!FUELL.test(x))fehler.push(t(`Zeile ${nr}: „${x}“ kenne ich nicht.`,`Line ${nr}: unknown word “${x}”.`));
      }
      if(!s.art&&!ziel&&!richtung)continue;
      const d=liste[liste.length-1];
      if(!s.art){s.art=neuer(d).art}
      if(hand&&s.art!=='Aufschlag')s.hand=hand;
      if(!ziel&&richtung&&d){const von=d.ziel==='Mitte'?handVon(s,d):d.ziel;ziel=richtung==='diagonal'?von:von==='VH'?'RH':'VH'}
      if(ziel)s.ziel=ziel;
      const v=vollstaendig(s,d),g=grund(d,v.art);if(g)fehler.push(t('Zeile ','Line ')+nr+': '+g);
      liste.push(v);
    }
  }
  return {liste,start,fehler};
}
export const schreibe=(liste,start='A')=>liste.map((s,i)=>{const d=liste[i-1],wer=spieler(i,start),lang=l=>t(l,l==='kurz'?'short':'long'),ziel=t('in '+s.ziel,'to '+seitenName(s.ziel));
  if(s.art==='Aufschlag')return `${wer}: ${artName(s.art)} ${lang(s.laenge)} ${t(s.schnitt,s.schnitt==='US'?'backspin':'topspin')} ${ziel}`;
  return `${wer}: ${schlagName(s,d)}${s.art==='Schupf'?' '+lang(s.laenge):''} ${ziel}`}).join('\n');
