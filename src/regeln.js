// Tischtennis-Regeln ohne Zufall und ohne KI: Was geht auf welchen Ball? Dazu die Schnelleingabe als Text.
// Ein Schlag: {art, hand?, laenge?, schnitt?, ziel, zielx?, tempo?, bogen?, blatt?, aus?}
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
export function ballText(s){const b=ball(s);return b?(b.kurz?'kurz':'lang')+', '+(b.us?'Unterschnitt':'Oberschnitt'):''}

// null = geht, sonst der Grund, warum nicht
export function grund(davor,art){
  if(!davor)return art==='Aufschlag'?null:'Der Ballwechsel beginnt mit einem Aufschlag.';
  if(art==='Aufschlag')return 'Aufschlag geht nur als erster Schlag.';
  const b=ball(davor);
  if(b.kurz)return art==='Schupf'||art==='Flip'?null:'Auf einen kurzen Ball geht nur Schupf oder Flip.';
  if(art==='Flip')return 'Flip geht nur auf einen kurzen Ball.';
  if(b.us)return art==='Topspin'||art==='Schupf'?null:'Auf Unterschnitt geht nur Topspin oder Schupf.';
  return art==='Schupf'?'Oberschnitt lässt sich nicht schupfen.':null;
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
  const b=ball(davor),art=b.kurz?'Schupf':b.us?'Topspin':davor.art==='Topspin'?'Block':'Konter';
  return vollstaendig({art,ziel:davor.ziel==='VH'?'VH':'RH'},davor);
}
// Prüft den ganzen Ballwechsel: je Schlag null oder ein Grund
export const pruefe=liste=>liste.map((s,i)=>grund(liste[i-1],s.art));
export const repariere=liste=>{const out=[];liste.forEach((s,i)=>{const d=out[i-1];out.push(grund(d,s.art)?vollstaendig({...neuer(d),ziel:s.ziel,zielx:s.zielx},d):vollstaendig(s,d))});return out};

export function satz(s,davor,wer){
  const g=gegner(wer);
  if(s.art==='Aufschlag')return `${wer}: ${s.laenge==='kurz'?'kurzer':'langer'} Aufschlag mit ${s.schnitt==='OS'?'Oberschnitt':'Unterschnitt'} ${s.ziel==='Mitte'?'in die Mitte':'in die '+s.ziel}`;
  const h=handVon(s,davor),um=h==='VH'&&davor&&davor.ziel==='RH';
  const wohin=s.ziel==='Mitte'?'in die Mitte':davor.ziel==='Mitte'?'in die '+s.ziel:davor.ziel===s.ziel?'diagonal':'parallel';
  return `${wer}: ${um?'umläuft, ':''}${h}-${s.art}${s.art==='Schupf'?' '+s.laenge:''} ${wohin}`;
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

// ---- Schnelleingabe: eine Zeile je Schlag ----
const WORT={aufschlag:'Aufschlag',topspin:'Topspin',ts:'Topspin',konter:'Konter',block:'Block',schupf:'Schupf',flip:'Flip'};
export function lies(text){
  const liste=[],fehler=[];let start='A';
  const zeilen=text.split(/\n|;/).map(z=>z.trim()).filter(z=>z&&!z.startsWith('#'));
  zeilen.forEach((zeile,nr)=>{
    let z=zeile.replace(/^\d+[.)]?\s*/,'');const m=z.match(/^([AB])\s*[:\s]\s*/i);if(m){if(nr===0)start=m[1].toUpperCase();z=z.slice(m[0].length)}
    const w=z.toLowerCase().replace(/[,.:]/g,' ').replace(/(vh|rh|vorhand|rückhand|vor|rück)-/g,'$1 ').split(/\s+/).filter(Boolean);
    const s={};let hand=null,ziel=null,richtung=null;
    for(const t of w){
      const seite={vh:'VH',vorhand:'VH',rh:'RH',rückhand:'RH',mitte:'Mitte',m:'Mitte'}[t];
      if(WORT[t])s.art=WORT[t];
      else if(seite){if(!s.art&&seite!=='Mitte')hand=seite;else ziel=seite}
      else if(/^kurz/.test(t))s.laenge='kurz';else if(/^lang/.test(t))s.laenge='lang';
      else if(/^(us|unterschnitt)$/.test(t))s.schnitt='US';else if(/^(os|oberschnitt)$/.test(t))s.schnitt='OS';
      else if(/^diag/.test(t))richtung='diagonal';else if(/^para/.test(t))richtung='parallel';
      else if(/^(umläuft|umlaufen)$/.test(t))hand='VH';
      else if(!/^(in|auf|die|der|den|mit|nach|von|a|b|->|→|zu|zur)$/.test(t))fehler.push(`Zeile ${nr+1}: „${t}“ kenne ich nicht.`);
    }
    if(!s.art){fehler.push(`Zeile ${nr+1}: Schlagart fehlt.`);return}
    const d=liste[liste.length-1];
    if(hand&&s.art!=='Aufschlag')s.hand=hand;
    if(!ziel&&richtung&&d){const von=d.ziel==='Mitte'?handVon(s,d):d.ziel;ziel=richtung==='diagonal'?von:von==='VH'?'RH':'VH'}
    if(ziel)s.ziel=ziel;
    const v=vollstaendig(s,d),g=grund(d,v.art);if(g)fehler.push(`Zeile ${nr+1}: ${g}`);
    liste.push(v);
  });
  return {liste,start,fehler};
}
export const schreibe=(liste,start='A')=>liste.map((s,i)=>{const d=liste[i-1];
  return `${spieler(i,start)}: ${s.art==='Aufschlag'?'Aufschlag '+s.laenge+' '+s.schnitt:handVon(s,d)+'-'+s.art+(s.art==='Schupf'?' '+s.laenge:'')} in ${s.ziel}`}).join('\n');
