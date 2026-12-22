// Aus einer Übungsdatei werden Laufwege, Armbewegungen und Flugkurven berechnet.
import {UP,add,sub,mul,dot,len,nz,clamp,mv,ik,Rig,align,swing} from './rig.js';
const HAND_OBEN=1;

export const BR=.0235, TABLE_H=.76;
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const rad=d=>d*Math.PI/180;
const herm=(p0,p1,m0,m1,u)=>{const u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*p0+(u3-2*u2+u)*m0+(-2*u3+3*u2)*p1+(u3-u2)*m1};
// Zeit -> Stelle im Schlag (0 Ruhe, 1 Ausholpunkt, 2 Treffpunkt, 3 Ausschwung, 4 Ruhe); am Treffpunkt am schnellsten
function phase(T,h,sw,pre){
  const K=[[h-pre,0,0],[h-sw-.03,1,2.2],[h,2,10],[h+.27,3,1.4],[h+.74,4,0]];
  if(T<=K[0][0])return 0;
  for(let i=1;i<K.length;i++){const [t1,s1,m1]=K[i],[t0,s0,m0]=K[i-1];if(T<=t1){const d=t1-t0;return herm(s0,s1,m0*d,m1*d,(T-t0)/d)}}
  return 4;
}
// Bogen durch fünf Werte (Zahlen oder Vektoren), Geschwindigkeit bleibt stetig
function arc(K,s){
  const i=Math.min(3,Math.max(0,Math.floor(s))),u=s-i;
  const one=c=>{const v=K.map(k=>c<0?k:k[c]),m=[0,(v[2]-v[0])*.28,(v[3]-v[1])*.5,(v[4]-v[2])*.22,0];return herm(v[i],v[i+1],m[i],m[i+1],u)};
  return typeof K[0]==='number'?one(-1):[one(0),one(1),one(2)];
}
// weicher Buckel zwischen a und b, außen null
const bump=(T,a,b)=>T>a&&T<b?Math.sin(Math.PI*(T-a)/(b-a))**2:0;
// Verzögerung, die am Treffpunkt wieder null ist
const lag=(T,h,len,amp)=>T>h-len&&T<h?amp*Math.sin(Math.PI*(T-h+len)/len):0;
// Vorhand-Topspin aus dem Technikleitbild (60 Bilder/s, zwei Schläge gemittelt, alle 25 ms, Treffpunkt bei 0):
// Schulterdrehung (Grad), Oberarm und Unterarm rechts, Oberarm und Unterarm links, jeweils (rechts, oben, vorn) zur Schulter
const VH={"von":-0.5,"dt":0.025,"th":[26.4,30.8,35.6,39.9,42.7,44.0,45.3,47.6,50.9,54.6,57.1,57.6,57.2,57.1,57.2,57.1,56.8,56.0,53.7,48.4,41.2,34.1,26.8,17.5,7.0,-2.9,-10.7,-14.7,-16.6,-17.7,-18.7,-18.9,-18.4,-17.7,-17.7,-17.9,-17.6,-16.9,-16.2,-15.2,-13.7],"e":[[0.133,-0.944,0.303],[0.182,-0.939,0.292],[0.242,-0.929,0.281],[0.289,-0.921,0.263],[0.326,-0.914,0.241],[0.348,-0.911,0.221],[0.356,-0.911,0.209],[0.354,-0.912,0.206],[0.353,-0.909,0.22],[0.359,-0.898,0.254],[0.371,-0.884,0.284],[0.394,-0.878,0.271],[0.413,-0.881,0.231],[0.418,-0.886,0.2],[0.419,-0.887,0.196],[0.416,-0.885,0.21],[0.399,-0.888,0.227],[0.355,-0.9,0.254],[0.304,-0.906,0.295],[0.279,-0.89,0.361],[0.293,-0.853,0.431],[0.32,-0.813,0.487],[0.334,-0.775,0.536],[0.346,-0.716,0.607],[0.379,-0.606,0.699],[0.435,-0.462,0.773],[0.487,-0.341,0.804],[0.508,-0.286,0.812],[0.511,-0.273,0.815],[0.508,-0.279,0.815],[0.503,-0.286,0.816],[0.49,-0.296,0.82],[0.471,-0.315,0.824],[0.457,-0.341,0.821],[0.452,-0.368,0.812],[0.46,-0.391,0.797],[0.475,-0.415,0.776],[0.495,-0.456,0.74],[0.509,-0.516,0.689],[0.497,-0.596,0.63],[0.438,-0.697,0.567]],"f":[[-0.023,-0.344,0.939],[0.148,-0.38,0.913],[0.308,-0.443,0.842],[0.356,-0.523,0.774],[0.397,-0.616,0.681],[0.484,-0.688,0.541],[0.591,-0.695,0.409],[0.684,-0.653,0.326],[0.746,-0.595,0.299],[0.775,-0.541,0.328],[0.788,-0.498,0.362],[0.813,-0.471,0.343],[0.844,-0.451,0.291],[0.863,-0.435,0.259],[0.87,-0.422,0.254],[0.873,-0.417,0.255],[0.867,-0.411,0.281],[0.82,-0.389,0.42],[0.709,-0.33,0.624],[0.591,-0.231,0.773],[0.489,-0.084,0.868],[0.283,0.178,0.942],[-0.003,0.429,0.904],[-0.117,0.522,0.845],[-0.086,0.555,0.828],[0.002,0.595,0.804],[0.047,0.648,0.76],[0.022,0.694,0.719],[-0.023,0.722,0.691],[-0.052,0.734,0.677],[-0.068,0.741,0.668],[-0.085,0.738,0.669],[-0.113,0.727,0.677],[-0.148,0.707,0.692],[-0.175,0.684,0.708],[-0.168,0.666,0.727],[-0.12,0.653,0.748],[-0.037,0.631,0.775],[0.04,0.59,0.807],[0.049,0.539,0.841],[-0.048,0.5,0.865]],"le":[[-0.257,-0.957,0.131],[-0.297,-0.942,0.158],[-0.361,-0.922,0.14],[-0.432,-0.9,0.064],[-0.489,-0.872,-0.023],[-0.524,-0.849,-0.069],[-0.536,-0.84,-0.087],[-0.529,-0.844,-0.085],[-0.52,-0.851,-0.076],[-0.515,-0.854,-0.069],[-0.519,-0.852,-0.071],[-0.538,-0.837,-0.102],[-0.57,-0.806,-0.163],[-0.607,-0.759,-0.235],[-0.635,-0.715,-0.292],[-0.646,-0.689,-0.328],[-0.641,-0.68,-0.356],[-0.622,-0.681,-0.386],[-0.607,-0.687,-0.399],[-0.61,-0.705,-0.362],[-0.613,-0.738,-0.282],[-0.592,-0.788,-0.172],[-0.554,-0.829,-0.071],[-0.54,-0.842,-0.004],[-0.541,-0.839,0.06],[-0.536,-0.832,0.143],[-0.537,-0.818,0.208],[-0.582,-0.785,0.213],[-0.641,-0.744,0.19],[-0.676,-0.715,0.18],[-0.687,-0.701,0.191],[-0.689,-0.697,0.198],[-0.696,-0.693,0.188],[-0.705,-0.688,0.174],[-0.699,-0.693,0.179],[-0.658,-0.722,0.214],[-0.594,-0.763,0.255],[-0.541,-0.797,0.27],[-0.52,-0.816,0.253],[-0.49,-0.846,0.21],[-0.362,-0.914,0.184]],"lf":[[-0.148,-0.801,0.581],[-0.194,-0.828,0.526],[-0.25,-0.857,0.451],[-0.312,-0.885,0.345],[-0.371,-0.904,0.211],[-0.412,-0.907,0.091],[-0.419,-0.908,0.032],[-0.409,-0.912,0.027],[-0.41,-0.912,0.027],[-0.433,-0.901,0.014],[-0.461,-0.887,-0.008],[-0.478,-0.878,-0.031],[-0.481,-0.875,-0.054],[-0.475,-0.876,-0.084],[-0.468,-0.875,-0.127],[-0.467,-0.866,-0.179],[-0.478,-0.849,-0.223],[-0.51,-0.827,-0.236],[-0.557,-0.805,-0.206],[-0.615,-0.78,-0.118],[-0.661,-0.75,0.015],[-0.677,-0.713,0.182],[-0.669,-0.657,0.348],[-0.646,-0.586,0.489],[-0.581,-0.522,0.624],[-0.467,-0.477,0.745],[-0.378,-0.438,0.816],[-0.414,-0.41,0.813],[-0.506,-0.393,0.768],[-0.57,-0.387,0.724],[-0.595,-0.386,0.705],[-0.602,-0.391,0.696],[-0.618,-0.399,0.677],[-0.639,-0.407,0.653],[-0.63,-0.417,0.655],[-0.53,-0.434,0.728],[-0.347,-0.449,0.824],[-0.256,-0.463,0.848],[-0.277,-0.488,0.828],[-0.266,-0.498,0.825],[-0.132,-0.472,0.871]]};
const probe=(k,t)=>{const x=clamp((t-VH.von)/VH.dt,0,VH.th.length-1.001),i=Math.floor(x),q=x-i,a=VH[k][i],b=VH[k][i+1];
  return typeof a==='number'?a+(b-a)*q:nz(a.map((v,j)=>v+(b[j]-v)*q))};
// Fenster: aus der Grundstellung in die Kurve und wieder zurück
const fenster=t=>ease((t+.68)/.24)*ease((.74-t)/.28);
// am: Umfang [Drehung, Oberarm, Unterarm], tau: Treffpunkt etwas früher in der Kurve, lag: Schlägerkopf läuft dem Unterarm nach (s)
const kurve=(T,t)=>{const {am,tau,lag}=T.kurve,m=(k,q)=>nz(add(mul(probe(k,-tau),1-q),mul(probe(k,t-tau),q)));
  // gegen Unterschnitt tiefer ausholen
  const F=q=>{const f=nz(add(mul(probe('f',-tau),1-am[2]),mul(probe('f',q-tau),am[2])));if(T.us){const b=bump(q,-.42,.02)*.42;f[1]-=b;f[0]-=b*.35}return nz(f)};
  return {th:T.turn[1]+am[0]*(probe('th',t-tau)-probe('th',-tau)),e:m('e',am[1]),f:F(t),h:F(t-lag),le:m('le',am[0]),lf:nz(add(m('lf',am[0]),[.12,.30+.18*clamp(t/.15),0]))}};
// Ausholen und Ausschwung: Oberarm, Unterarm, Blattnormale
const FORM={"VH-Konter":{"back":{"e":[0.4,-0.9,0.14],"f":[0.812,-0.583,0.019],"n":[-0.417,-0.667,0.618]},"fol":{"e":[0.34,-0.74,0.58],"f":[-0.52,0.8,0.3],"n":[0.372,-0.493,0.786]}},"RH-Konter":{"back":{"e":[0.309,-0.618,0.723],"f":[-0.873,-0.397,-0.284],"n":[-0.41,0.68,-0.608]},"fol":{"e":[0.099,-0.565,0.819],"f":[-0.536,0.248,0.807],"n":[-0.287,0.691,-0.663]}},"VH-Topspin":{"back":{"e":[0.4,-0.9,0.12],"f":[0.62,-0.62,-0.48],"n":[-0.457,-0.522,0.72]},"fol":{"e":[0.4,-0.22,0.89],"f":[-0.45,0.8,0.4],"n":[0.2,-0.649,0.734]}},"VH-Topspin|US":{"back":{"e":[0.4,-0.9,0.12],"f":[0.56,-0.72,-0.4],"n":[-0.457,-0.522,0.72]},"fol":{"e":[0.4,-0.22,0.89],"f":[-0.46,0.83,0.3],"n":[0.385,-0.49,0.782]}}};
// Luftwiderstand: der Ball wird etwas langsamer
const BREMS={serve:.16,push:.18,block:.14,bblock:.14,drive:.12,bdrive:.12,flip:.12,loop:.05,bloop:.05};
const prog=(u,k)=>u+k*u*(1-u), unprog=(p,k)=>((1+k)-Math.sqrt((1+k)**2-4*k*p))/(2*k);
// Körperarbeit je Schlag: [Absenken beim Ausholen m, Aufrichten danach m, Gewicht zur Seite cm, Oberkörper Grad]
const KOERPER={loop:[.075,.075,8,8],bloop:[.05,.022,3,7],drive:[.032,.016,6.5,4],bdrive:[.026,.012,2,4],block:[.014,.006,2,2],bblock:[.014,.006,1,2],push:[.012,0,0,2],flip:[0,.02,0,3],serve:[.03,.012,2,4]};
export const w=(p,h=0)=>[(p[0]-76.25)/100,h,(p[1]-137)/100];
const dir=who=>who==='A'?1:-1;
export function frameOf(who,ang){const d=dir(who);return {r:[d*Math.cos(ang),0,d*Math.sin(ang)],f:[d*Math.sin(ang),0,-d*Math.cos(ang)]}}
export const loc=(r,f,a)=>add(mul(r,a[0]),mul(UP,a[1]),mul(f,a[2]));

// zc Treffhöhe über dem Tisch (m), n Schlagfläche, turn Schulterdrehung (Ausholen/Treffen/Ausschwung),
// L/R Füße (rechts, vorn) zum Körper, depth Treffpunkt hinter der Grundlinie (cm), dur Flugzeit
export const SCHLAG={
 'Aufschlag':{kind:'serve',side:1,zc:.20,n:[0,.88,.47],pole:[.75,-.6,-.15],want:[.02,-.30,.30],turn:[52,8,2],lean:4,L:[-.38,.16],R:[.38,-.10],depth:18,dur:1.25,sw:.2,bounce:106,
   hint:'Ball hochwerfen, tief treffen, kurz spielen.'},
 'RH-Schupf':{kind:'push',side:-1,zc:.14,n:[0.31,0.72,0.62],pole:[0.42,-0.90,0.16],want:[0.04,-0.33,0.29],turn:[-18,-10,-12],lean:9,L:[-.28,-.32],R:[.20,.45],tief:.12,nah:32,depth:-6,dur:1.0,sw:.2,bounce:30,
   hint:'Rechtes Bein unter den Tisch, aus dem Unterarm nach vorn, danach zurück.'},
 'VH-Schupf':{kind:'push',side:1,zc:.14,n:[-0.35,0.72,0.6],pole:[0.22,-0.96,0.12],want:[0.25,-0.33,0.30],turn:[20,-21,0],lean:9,L:[-.30,-.25],R:[.22,.44],tief:.12,nah:32,depth:-6,dur:1.0,sw:.2,bounce:30,
   hint:'Rechtes Bein unter den Tisch, Ellbogen und Unterarm nach vorn unter den Ball.'},
 'VH-Topspin':{kind:'loop',side:1,kn:.22,kurve:{am:[1,.86,1],tau:.012,lag:.012},zc:.15,n:[-.55,-.64,.53],pole:[.29,-.85,.43],want:[.25,-.25,.34],turn:[57,42,-18],lean:4,L:[-.40,.14],R:[.46,-.10],depth:18,dur:.80,sw:.17,bounce:40,
   hint:'Hüfte und Schulter zurück, aus dem Unterarm ziehen, Schläger endet vor dem Kopf.'},
 'RH-Topspin':{kind:'bloop',side:-1,zc:.16,n:[0.47,-0.62,0.64],pole:[0.7,-0.61,0.37],want:[-0.33,-0.27,0.28],turn:[-24,-6,8],lean:8,L:[-.36,-.02],R:[.36,.04],depth:10,dur:.80,sw:.32,bounce:40,
   hint:'Ellbogen bleibt vorn und ruhig, Unterarm und Handgelenk ziehen.'},
 'VH-Block':{kind:'block',side:1,zc:.19,n:[-0.42,-0.57,0.71],pole:[0.42,-0.89,0.16],want:[0.32,-0.24,0.16],turn:[18,10,0],lean:4,L:[-.42,-.01],R:[.40,-.19],depth:-6,dur:.76,sw:.2,bounce:42,
   hint:'Kurze Bewegung, Ball früh nehmen, Schläger vor dem Körper.'},
 'RH-Block':{kind:'bblock',side:-1,zc:.19,n:[0.42,-0.57,0.7],pole:[0.58,-0.66,0.48],want:[-0.38,-0.21,0.22],turn:[0,0,0],lean:4,L:[-.34,0],R:[.34,.02],depth:-6,dur:.76,sw:.2,bounce:42,
   hint:'Ellbogen ruhig, Schläger vor dem Körper, nur kurz nach vorn.'},
 'VH-Konter':{kind:'drive',side:1,kn:.32,kurve:{am:[.5,.55,.78],tau:.04,lag:.006},zc:.19,n:[-.42,-.42,.80],pole:[.30,-.88,.34],want:[.28,-.26,.27],turn:[34,27,-4],lean:4,L:[-.38,.10],R:[.42,-.09],depth:6,dur:.74,sw:.17,bounce:40,
   hint:'Oberarm ruhig, langer Schwung aus dem Unterarm, Schlägerspitze nach vorn, Ende vor dem Kopf.'},
 'RH-Konter':{kind:'bdrive',side:-1,zc:.19,n:[0.46,-0.47,0.75],pole:[0.74,-0.47,0.47],want:[-0.37,-0.24,0.24],turn:[-10,-2,4],lean:5,L:[-.34,0],R:[.34,0],depth:4,dur:.74,sw:.17,bounce:40,
   hint:'Ellbogen ruhig vor dem Körper, Unterarm weit nach vorn.'},
 'RH-Flip':{kind:'flip',side:-1,zc:.18,n:[0.56,-0.31,0.77],pole:[0.44,-0.81,0.38],want:[-0.24,-0.28,0.40],turn:[-14,7,-4],lean:14,L:[-.28,-.30],R:[.18,.40],tief:.14,nah:22,depth:-50,dur:.85,sw:.18,bounce:34,
   hint:'Rechtes Bein unter den Tisch, Handgelenk zurücknehmen, kurz nach vorn.'}
,
 'VH-Flip':{kind:'flip',side:1,zc:.18,n:[-0.56,-0.31,0.77],pole:[0.03,-0.79,0.62],want:[0.27,-0.31,0.34],turn:[16,-8,0],lean:14,L:[-.28,-.30],R:[.18,.40],tief:.14,nah:22,depth:-50,dur:.85,sw:.18,bounce:34,
   hint:'Rechtes Bein unter den Tisch, Ellbogen nach vorn, kurz aus Unterarm und Handgelenk.'}
};
// Abstand des Körpers hinter der Grundlinie (cm), damit nichts in den Tisch gerät
export const NAH={kurz:18,lang:22,bend:44};
export const LAT={A:{VH:130,Mitte:82,RH:30},B:{VH:22,Mitte:70,RH:120}};
// Aufsprung (cm von links) bei langen Bällen: wirklich in der Ecke, 18 cm von der Seitenlinie
const ECKE={A:{VH:134,Mitte:80,RH:18},B:{VH:18,Mitte:72,RH:134}};
const tief_=s=>s.laenge==='kurz'?106:s.T.kind==='serve'?26:s.T.kind==='flip'?30:24;
const READY={A:{body:[62,318],lean:0},B:{body:[90,-34],lean:0}};
const READY_ST={L:[-.32,.06],R:[.32,-.02]};
const other=w=>w==='A'?'B':'A';
const endY=(who,back)=>who==='A'?274+back:-back;

// ein passender Ball danach, damit man sieht, dass der Ballwechsel weitergeht
export function weiter(l){
  const wer=l.wer==='A'?'B':'A',vh=l.ziel==='VH'?'VH':'RH';
  const art=l.laenge==='kurz'?'Schupf':/Schupf/.test(l.schlag)?'Topspin':l.schlag==='Aufschlag'?'Konter':'Block';
  return {wer,schlag:vh+'-'+art,ziel:'Mitte',ref:-1,frei:true,text:'Danach freier Ballwechsel.'};
}
export function expand(ex,rng=Math.random,min=16){
  const list=[],cyc=[];
  const flat=it=>{ if(it.folge)it.folge.forEach(flat); else if(it.eins_von)it.eins_von.forEach(v=>v.forEach(flat)); else cyc.push(it) };
  if(ex.anspiel)cyc.push(ex.anspiel);
  ex.schlaege.forEach(flat);
  const ref=it=>cyc.indexOf(it);
  // jede Übung beginnt mit einem Aufschlag
  let erst=ex.anspiel||ex.schlaege[0],auf=null;while(erst.folge||erst.eins_von)erst=erst.folge?erst.folge[0]:erst.eins_von[0][0];
  if(erst.schlag!=='Aufschlag'){const g=erst.wer==='B'?'A':'B';const kurz=/Schupf|Flip/.test(erst.schlag),seite=erst.schlag.startsWith('VH')?'VH':'RH';
    auf={wer:g,schlag:'Aufschlag',einspielen:true,laenge:kurz?'kurz':'lang',schnitt:kurz?'US':'OS',ziel:seite,text:g+': '+(kurz?'kurzer Aufschlag mit Unterschnitt':'langer Aufschlag mit Oberschnitt')+' in die '+seite+' von '+(g==='A'?'B':'A')};cyc.unshift(auf)}
  const push=it=>list.push({...it,ref:ref(it)});
  const run=it=>{ if(it.folge){const [a,b]=it.mal||[1,1],n=a+Math.floor(rng()*(b-a+1));for(let i=0;i<n;i++)it.folge.forEach(run)}
    else if(it.eins_von){it.eins_von[Math.floor(rng()*it.eins_von.length)].forEach(push)} else push(it) };
  if(auf)push(auf);
  if(ex.anspiel)push(ex.anspiel);
  if(ex.danach==='wiederholen'){let guard=0;while(list.length<min&&guard++<60)ex.schlaege.forEach(run)}
  else {ex.schlaege.forEach(run);if(ex.danach==='frei')list.push(weiter(list[list.length-1]))}
  return {list,cyc};
}

// Einzelner Schlag zum Ansehen, mit passendem Aufschlag davor
export function einzel(k){
  const s=SCHLAG[k],seite=s.side>0?'VH':'RH';
  const auf=(wer,laenge,ziel,text)=>({wer,schlag:'Aufschlag',laenge,schnitt:laenge==='kurz'?'US':'OS',ziel,text});
  const davor=s.kind==='push'||s.kind==='flip'?[auf('B','kurz',seite,'B: kurzer Aufschlag mit Unterschnitt')]
    :s.kind==='loop'||s.kind==='bloop'?[auf('A','lang','RH','A: langer Aufschlag mit Oberschnitt'),{wer:'B',schlag:'RH-Konter',ziel:seite,text:'B: kontert mit Oberschnitt'}]
    :[auf('A','lang','RH','A: langer Aufschlag mit Oberschnitt'),{wer:'B',schlag:s.kind==='drive'||s.kind==='bdrive'?'RH-Konter':'RH-Topspin',ziel:seite,text:s.kind==='drive'||s.kind==='bdrive'?'B: kontert':'B: zieht Topspin'}];
  return {nr:'',name:k,gruppe:[],art:'einzelner Schlag',danach:'ende',schlaege:[...davor,{wer:'A',schlag:k,ziel:'RH',text:'A: '+k}]};
}

export class Match{
  constructor(figs,ex,rng){
    this.rig={A:new Rig(figs.A,figs.drivers),B:new Rig(figs.B,figs.drivers)};
    this.ex=ex;const {list,cyc}=expand(ex,rng);this.cyc=cyc;
    const S=this.S=list.map((s,i)=>({...s,T:SCHLAG[s.schlag],i}));
    // Treffpunkte: wo der Ball hinkommt, bestimmt der Schlag davor
    S.forEach((s,i)=>{
      const T=s.T;
      if(i===0){const side=T.side>0?'VH':'RH';
        s.c=T.kind==='serve'?[(s.ecke=s.aus?s.aus:s.einspielen&&S[1]&&S[1].ziel==='VH'&&S[2]?'VH':'RH')==='VH'?(s.wer==='A'?122:30):s.wer==='A'?18:134,endY(s.wer,T.depth)]:[LAT[s.wer][side],endY(s.wer,T.depth)];}
      else {const prev=S[i-1],short=prev.laenge==='kurz';
        s.short=short;s.c=[short&&prev.ziel==='RH'?(s.wer==='B'?112:40):LAT[s.wer][prev.ziel],endY(s.wer,short?(T.kind==='push'&&T.side>0?-61:-56):T.kind==='push'?(T.side>0?4:8):T.depth)];
        if(short&&prev.zielx!==undefined)s.c[0]=76.25+(prev.zielx-76.25)*.72;
        if(!short){ // Treffpunkt liegt auf der verlängerten Linie durch den Aufsprung
          const by=endY(s.wer,-tief_(prev)),bx=prev.zielx??ECKE[s.wer][prev.ziel];s.c[0]=Math.max(-10,Math.min(162,prev.c[0]+(bx-prev.c[0])*(s.c[1]-prev.c[1])/(by-prev.c[1])))}
        s.ankunft=prev.ziel;s.umlaufen=T.side>0&&prev.ziel==='RH';
        // Blattwinkel beim Topspin: gegen Unterschnitt nur leicht geschlossen, gegen Oberschnitt schräger
        if(T.kind==='loop'||T.kind==='bloop'){
          const us=S[i-1].T.kind==='push'||(S[i-1].T.kind==='serve'&&prev.laenge==='kurz');
          const y=us?-.30:-.72,h=Math.hypot(T.n[0],T.n[2]),f=Math.sqrt(1-y*y)/h;
          s.T={...T,...(us&&T.kurve?{kn:.4,kurve:{...T.kurve,lag:.034}}:{}),n:[T.n[0]*f,y,T.n[2]*f],us,hint:T.hint+(us?' Gegen Unterschnitt Blatt nur leicht geschlossen.':' Gegen Oberschnitt Blatt deutlich geschlossen.')}}
        if(T.kind==='push'&&!short)s.T={...T,L:[-.34,0],R:[.34,.07],tief:.03,lean:7,turn:T.side>0?[22,8,-4]:T.turn,
          hint:(T.side>0?'VH':'RH')+'-Schupf: Beine bleiben hinter dem Tisch, aus dem Unterarm nach vorn unter den Ball.'}}
      // Oberschnitt-Aufschlag: Blatt steiler als beim Unterschnitt
      if(T.kind==='serve'){const os=s.schnitt==='OS';
        s.T={...T,...(os?{kn:.22,kurve:{am:[1,.86,1],tau:.012,lag:.015},turn:[57,42,-18],pole:[.29,-.85,.43],want:[.25,-.25,.34]}:{}),n:os?[-.55,-.62,.55]:T.n,hint:os?'Ball hochwerfen, Blatt geschlossen, oben treffen und nach vorn ziehen: Oberschnitt.':'Ball hochwerfen, Blatt offen, unter dem Ball durchziehen: Unterschnitt.'}}
      // Blattwinkel von Hand: + offener, - geschlossener (Grad)
      if(s.blatt){const [x,y,z]=nz(s.T.n),el=Math.asin(y)+s.blatt*Math.PI/180,h=Math.hypot(x,z)||1,c=Math.cos(el);s.T={...s.T,n:[x/h*c,Math.sin(el),z/h*c]}}
      s.zc=T.zc;
    });
    let t=S[0].T.kind==='serve'?1.3:1.1;
    S.forEach(s=>{s.hit=t;s.dur=s.T.dur/(s.tempo||1);t+=s.dur});
    this.end=t;this.total=t+1.6;
    this.paths();
    this.footwork();
    this.con=new Array(S.length);
  }
  paths(){
    const S=this.S;
    S.forEach((s,i)=>{
      const nx=S[i+1];
      const me=s.wer,opp=other(me);
      const ey=endY(opp,6),eb=endY(opp,-tief_(s)),end=nx?nx.c:[s.laenge==='kurz'?(s.zielx??LAT[opp][s.ziel]):s.c[0]+((s.zielx??ECKE[opp][s.ziel])-s.c[0])*(ey-s.c[1])/(eb-s.c[1]),ey], z1=(nx?nx.zc:.16)*100;
      const onLine=y=>[s.c[0]+(end[0]-s.c[0])*(y-s.c[1])/(end[1]-s.c[1]),y];
      const lang=s.T.kind==='serve'&&s.laenge==='lang',bounceIn=tief_(s);
      const b=[];
      if(s.T.kind==='serve')b.push(onLine(endY(me,lang?-34:-66)));
      b.push(onLine(endY(opp,-bounceIn)));
      const pts=[s.c,...b,end];
      const a0=s.laenge==='kurz'&&s.T.kind!=='serve'?27:{serve:4,push:14,loop:16,bloop:16,block:11,bblock:11,drive:11,bdrive:11,flip:15}[s.T.kind];
      const a1={serve:3,push:9,loop:14,bloop:14,block:10,bblock:10,drive:10,bdrive:10,flip:10}[s.T.kind];
      const hoch=s.bogen||1;
      const L=pts.slice(1).map((p,k)=>Math.hypot(p[0]-pts[k][0],p[1]-pts[k][1]));
      s.path={pts,L,tot:L.reduce((a,b)=>a+b,0),z0:s.zc*100,z1,a0:a0*hoch,a1,am:(s.laenge==='kurz'?22:lang?20:14)*hoch};
    });
  }
  // Höhe (cm über Tisch) und Lage entlang des Flugs
  ballAt(s,u){
    const P=s.path;let d=prog(clamp(u),BREMS[s.T.kind])*P.tot,k=0;
    while(k<P.L.length-1&&d>P.L[k]){d-=P.L[k];k++}
    const p=clamp(d/P.L[k]),a=P.pts[k],b=P.pts[k+1],pos=[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p];
    const z=k===0?P.z0*(1-p)+4*P.a0*p*(1-p):k<P.L.length-1?4*P.am*p*(1-p):P.z1*p+2*P.a1*p*(1-p);
    return {pos,z};
  }
  bounces(s){let acc=0;const out=[];for(let k=0;k<s.path.pts.length-2;k++){acc+=s.path.L[k];out.push({t:s.hit+s.dur*unprog(acc/s.path.tot,BREMS[s.T.kind]),p:s.path.pts[k+1]})}return out}
  current(T){let i=-1;for(const s of this.S)if(T>=s.hit)i=s.i;return i}
  ball(T){
    const s0=this.S[0];
    if(T<s0.hit){
      const hold=w(s0.c,TABLE_H+s0.zc+BR+.1),con=w(s0.c,TABLE_H+s0.zc+BR),q=clamp((T-(s0.hit-.6))/.6),h=s0.T.kind==='serve'?.30:.10;
      if(s0.halt===undefined){ // so weit, wie der freie Arm reicht
        const sk=this.skeleton(s0.wer,this.pose(s0.wer,s0.hit-.6)),L=this.rig[s0.wer].L,v=sub(hold,sk.shL),weit=(L.ua+L.fa)*.93+.05,hor=Math.hypot(v[0],v[2]),max=Math.sqrt(Math.max(.01,weit*weit-v[1]*v[1]));
        s0.halt=s0.T.kind==='serve'&&hor>max?[-v[0]*(1-max/hor),0,-v[2]*(1-max/hor)]:[0,0,0]}
      const H=add(hold,s0.halt);
      if(q<=0)return H;
      return [H[0]+(con[0]-H[0])*q,H[1]+(con[1]-H[1])*q+4*h*q*(1-q),H[2]+(con[2]-H[2])*q];
    }
    const i=this.current(T),s=this.S[i],u=(T-s.hit)/s.dur;
    if(u<=1||i<this.S.length-1){const {pos,z}=this.ballAt(s,u);return w(pos,TABLE_H+Math.max(z,0)/100+BR)}
    // letzter Ball: läuft aus und fällt auf den Boden
    const e=this.ballAt(s,1),p=this.ballAt(s,.99),dt=T-this.end,k=dt/(s.dur*.01);
    const q=[e.pos[0]+(e.pos[0]-p.pos[0])*k*.6,e.pos[1]+(e.pos[1]-p.pos[1])*k*.6];
    const y=TABLE_H+e.z/100+BR+.8*dt-4.9*dt*dt;
    return w(q,Math.max(BR,y));
  }
  stance(who,body,T){const d=dir(who),k=/push|flip|serve/.test(T.kind)?1:1.1,f=a=>[body[0]+d*a[0]*k*100,body[1]-d*a[1]*100];return {lf:f(T.L),rf:f(T.R)}}
  nf(sk,T){return nz(loc(sk.rs,sk.fs,T.n))}
  contactBall(s){return w(s.c,TABLE_H+s.zc+BR)}
  footwork(){
    this.track={};
    for(const who of 'AB'){
      const own=this.S.filter(s=>s.wer===who);
      // Körper so stellen, dass der Treffpunkt bequem erreichbar ist
      own.forEach(s=>{
        const T=s.T;let body=who==='A'?[s.c[0]-30*T.side,s.c[1]+28]:[s.c[0]+30*T.side,s.c[1]-28];
        for(let k=0;k<4;k++){
          const st=this.stance(who,body,T);
          const sk=this.skeleton(who,{body,...st,th:T.turn[1],lean:T.lean,tief:T.tief||0});
          const rig=this.rig[who],nf=this.nf(sk,T);
          const want=add(sk.shR,loc(sk.rs,sk.fs,T.want));
          const Rh=rig.handRot(loc(sk.rs,sk.fs,[.3*T.side,.1,.95]),mul(nf,T.side));
          const Wt=sub(sub(this.contactBall(s),mul(nf,BR+.008)),rig.bladeOffset(Rh));
          const m=sub(Wt,want);body=[body[0]+m[0]*100,body[1]+m[2]*100];
          const short=s.short||s.c[1]>0&&s.c[1]<274&&T.depth<-20;
          const zurueck=short?(T.nah||NAH.kurz):NAH.lang;if(who==='A')body[1]=Math.max(body[1],274+zurueck);else body[1]=Math.min(body[1],-zurueck);
        }
        s.body=body;s.stanceAt={body,...this.stance(who,body,T),lean:T.lean,tief:T.tief||0};
      });
      const first=own[0],serve=first&&first.i===0;
      const ready={body:READY[who].body,...this.stance(who,READY[who].body,READY_ST),lean:0};
      const K=[{t:0,...(serve?first.stanceAt:ready)}];
      own.forEach((s,j)=>{
        const prevEnd=K[K.length-1].t;
        const arrive=Math.max(prevEnd+.05,s.hit-.34);
        if(!(j===0&&serve))K.push({t:arrive,...s.stanceAt});
        else K.push({t:s.hit+.02,...s.stanceAt});
        K.push({t:s.hit+.22,...s.stanceAt});
        const nx=own[j+1];
        if(!nx)K.push({t:s.hit+1.0,...ready});
        else if(nx.hit-s.hit>2.6){K.push({t:s.hit+1.1,...ready});K.push({t:nx.hit-1.2,...ready})}
      });
      this.track[who]=K;
    }
  }
  pose(who,T){
    const K=this.track[who];let p=K[0],q=null;
    for(let k=1;k<K.length;k++){if(K[k].t>T){q=K[k];break}p=K[k]}
    let body=p.body,lf=p.lf,rf=p.rf,lean=p.lean,tief=p.tief||0,lift=[0,0],roll=0;
    const mixp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    if(q&&T>p.t){
      const dt=q.t-p.t,mx=(q.body[0]-p.body[0])*dir(who),dist=Math.hypot(q.body[0]-p.body[0],q.body[1]-p.body[1]);
      // erst abdrücken, dann schnell gehen, früh stehen
      const geh=Math.min(dt*.9,.26+dist*.0042),u=dt>.5?clamp((T-(q.t-.06-geh))/geh):(T-p.t)/dt,e=ease(u);
      body=mixp(p.body,q.body,e);lean=p.lean+(q.lean-p.lean)*e;tief=(p.tief||0)+((q.tief||0)-(p.tief||0))*e;
      // Nachstellschritt: der Fuß in Laufrichtung zuerst, der andere folgt; weite Wege in zwei Schritten
      const n=dist>55?2:1,v=Math.min(n-1e-6,u*n),i0=Math.floor(v),f=v-i0,step=dist>7;
      const lead=step?(i0+ease(f/.62))/n:e,trail=step?(i0+ease((f-.38)/.62))/n:e;
      const tl=mx<0?lead:trail,tr_=mx<0?trail:lead;
      lf=mixp(p.lf,q.lf,tl);rf=mixp(p.rf,q.rf,tr_);
      const up=(a,b,t)=>Math.min(.07,.012+Math.hypot(b[0]-a[0],b[1]-a[1])*.0016)*Math.abs(Math.sin(Math.PI*n*clamp(t)));
      lift=[up(p.lf,q.lf,tl),up(p.rf,q.rf,tr_)];
      tief+=.032*Math.min(1,dist/40)*Math.sin(Math.PI*u);
    }
    const d=dir(who);let ruhe=1,dx=0,dy=0;
    for(const s of this.S){
      const h=s.hit;
      if(s.wer===who){
        ruhe=Math.min(ruhe,clamp((Math.abs(T-h)-.35)/.3));
        const [tb,auf,seit,ob]=KOERPER[s.T.kind],laden=bump(T,h-.46,h),raus=bump(T,h,h+.44);
        tief+=tb*laden-auf*raus;lean+=ob*laden-.6*ob*raus;
        dx+=d*s.T.side*seit*(laden-1.15*raus);if(s.T.side>0)roll+=seit*(laden-.9*raus);dy+=d*(1.6*laden-2.2*raus)*(seit?1:0);
      }else if(s.i>0){
        // Sprung in die Grundstellung, wenn der Gegner trifft
        const hop=bump(T,h-.2,h+.04),land=bump(T,h,h+.3);
        lift=[lift[0]+.03*hop,lift[1]+.03*hop];tief+=.042*land-.01*hop;
      }
    }
    // federn, solange nicht geschlagen wird
    if(T<this.end+.6)tief+=.013*ruhe*(.5-.5*Math.cos(2*Math.PI*2.1*T+(who==='A'?0:2.1)));
    return {body:[body[0]+dx,body[1]+dy],lf,rf,lean,tief,lift,roll,th:this.turn(who,T)};
  }
  turn(who,T){
    const s0=this.S[0];let base=0;
    if(s0.wer===who&&s0.T.kind==='serve'&&T<s0.hit+.3)base=40*(1-ease((T-s0.hit)/.3));
    for(const s of this.S){
      if(s.wer!==who)continue;const h=s.hit,[a,b,c]=s.T.turn,sw=s.T.sw,pre=s.T.kind==='serve'?.9:.68;
      if(s.T.kurve){if(T<h-.68||T>=h+.74)continue;const q=fenster(T-h);return base*(1-q)+kurve(s.T,T-h).th*q}
      if(T<h-pre-.04||T>=h+.72)continue;
      // Hüfte und Schulter gehen dem Arm etwas voraus
      return arc([base,a,b,c,base],phase(T+lag(T,h,sw+.08,.045),h,sw,pre));
    }
    return base;
  }
  skeleton(who,p,lookAt){
    const rig=this.rig[who],L=rig.L,d=dir(who),th=rad(p.th);
    const phi=clamp(Math.atan2(d*(p.rf[1]-p.lf[1]),d*(p.rf[0]-p.lf[0])),rad(-28),rad(60));
    const hip=phi+.45*Math.atan2(Math.sin(th-phi),Math.cos(th-phi));
    const H=frameOf(who,hip),S=frameOf(who,th),F=frameOf(who,phi);
    const lift=p.lift||[0,0];
    const feet=[w(p.lf,L.ankle+lift[0]),w(p.rf,L.ankle+lift[1])];
    const base=w(p.body);
    const far=Math.max(...feet.map(f=>Math.hypot(f[0]-base[0],f[2]-base[2])));
    const reach=(L.th+L.sh)*.955;
    const ph=-(p.tief||0)-.028+Math.min(.86,Math.max(.66,Math.sqrt(Math.max(.04,reach*reach-(far*.93)**2))+L.ankle));
    const pel=add(base,mul(UP,ph));
    const bend=rad(Math.min(NAH.bend,Math.max(17,24+p.lean*1.1)));
    const chestUp=nz(add(mul(UP,Math.cos(bend)),mul(S.f,Math.sin(bend)),mul(S.r,rad(p.roll||0))));
    const pelUp=add(mul(UP,Math.cos(bend*.45)),mul(H.f,Math.sin(bend*.45)));
    let fwd=S.f;
    if(lookAt){const d2=sub(lookAt,add(pel,mul(UP,.68)));d2[1]=0;const n=nz(d2);if(dot(n,S.f)>.2)fwd=nz(add(mul(S.f,.45),mul(n,.55)))}
    const headUp=nz(add(UP,mul(fwd,.14)));
    const t=rig.torso(pel,pelUp,H.f,chestUp,S.f,headUp,nz(sub(fwd,mul(UP,.10))));
    return {rh:H.r,fh:H.f,rs:S.r,fs:S.f,ff:F.f,rf:F.r,feet,pel,shR:t.sh['.R'],shL:t.sh['.L'],hips:t.hips,head:t.head};
  }
  solve(who,sk,centre,nW,pole,elbow,ball,side,kn,lag){
    const rig=this.rig[who],L=rig.L,S=sk.shR;
    let fore=nz(sub(centre,elbow||add(S,mul(UP,-.2)))),E,Wt;
    for(let k=0;k<12;k++){
      const griff=lag?loc(sk.rs,sk.fs,mv(lag,[dot(fore,sk.rs),fore[1],dot(fore,sk.fs)])):fore;
      const Rh=rig.handRot(griff,nW,kn);
      if(ball)centre=sub(ball,mul(mv(Rh,rig.racket.n),side*(BR+.0075)));
      Wt=sub(centre,rig.bladeOffset(Rh));
      E=elbow||ik(S,Wt,L.ua,L.fa,pole);
      fore=nz(add(mul(fore,.4),mul(nz(sub(Wt,E)),.6)));
    }
    return {E,W:add(E,mul(fore,L.fa)),Wt};
  }
  key(who,e,fore,n){const L=this.rig[who].L,E=mul(nz(e),L.ua);return {e:E,w:add(E,mul(nz(fore),L.fa)),n:nz(n)}}
  keys(i){
    if(this.con[i])return this.con[i];
    const s=this.S[i],T=s.T,who=s.wer,rig=this.rig[who],L=rig.L;
    const p={...s.stanceAt,th:T.turn[1]},sk=this.skeleton(who,p);
    const tl=(k,v)=>[dot(v,k.rs),v[1],dot(v,k.fs)];
    const nf=this.nf(sk,T),ball=this.contactBall(s),side=T.side;
    const c=this.solve(who,sk,sub(ball,mul(nf,BR+.008)),mul(nf,side),loc(sk.rs,sk.fs,T.pole),null,ball,side,T.kn,T.kurve&&(k0=>swing(k0.f,k0.h))(kurve(T,0)));
    const con={e:tl(sk,sub(c.E,sk.shR)),w:tl(sk,sub(c.W,sk.shR)),n:tl(sk,mul(nf,side))};
    const e=con.e,fore=nz(sub(con.w,con.e)),n=con.n,K=this.key.bind(this,who);
    const x=(a,b)=>add(a,b);
    if(T.kurve)return this.con[i]={con};
    let back,fol;
    switch(T.kind){
      case 'serve':
        // Beide Aufschläge aus derselben Vorhandbewegung, Oberschnitt mit geschlossenem Blatt wie beim VH-Topspin
        if(s.schnitt==='OS'){
          // wie der VH-Topspin: neben der Hüfte ausholen, in einer Ebene nach vorn oben vor den Kopf, Blattwinkel bleibt
          back=K(x(e,[.04,-.02,-.08]),[.40,-.84,-.36],n);
          const s2=this.skeleton(who,{...p,th:T.turn[2]});
          const E2=add(s2.shR,mul(nz(add(nz(loc(sk.rs,sk.fs,con.e)),loc(s2.rs,s2.fs,[0,.22,.14]))),L.ua));
          const aim=add(s2.head,mul(s2.fs,.27),mul(s2.rs,.08),mul(UP,.02));
          const n2=nz(loc(s2.rs,s2.fs,n));
          const r=this.solve(who,s2,aim,n2,null,E2);
          fol={e:tl(s2,sub(E2,s2.shR)),w:tl(s2,sub(r.W,s2.shR)),n:tl(s2,n2)}}
        else{back=K(x(e,[0,.02,-.02]),[.55,.50,-.55],[-.2,.7,.68]);fol=K(e,[-.85,-.10,.50],[.1,.95,.25])}
        break;
      case 'loop':{
        // Oberarm bleibt fast ruhig, der Unterarm macht den Schlag
        back=K(x(e,[.02,0,-.04]),[.38,-.86,-.34],[.15,-.40,.90]);
        const s2=this.skeleton(who,{...p,th:T.turn[2]});
        const E2=add(s2.shR,mul(nz(add(nz(loc(sk.rs,sk.fs,con.e)),loc(s2.rs,s2.fs,[0,.22,.14]))),L.ua));
        const aim=add(s2.head,mul(s2.fs,.25),mul(s2.rs,s.ziel==='RH'?.08:.03),mul(UP,.03));
        const n2=nz(loc(s2.rs,s2.fs,[-.45,-.70,.55]));
        const r=this.solve(who,s2,aim,n2,null,E2);
        fol={e:tl(s2,sub(E2,s2.shR)),w:tl(s2,sub(r.W,s2.shR)),n:tl(s2,n2)};break}
      case 'bloop':
        back=K([.46,-.82,.25],[-.95,.16,.04],[0,.55,-.83]);fol=K(x(e,[0,.02,.03]),[.08,.50,.86],[-.15,.55,-.82]);break;
      case 'push':
        if(side<0){back=K(x(e,[0,0,-.03]),[-.72,.30,.42],[.05,-.80,-.60]);fol=K(x(e,[0,.01,.06]),x(fore,[.22,-.08,.40]),[0,-.92,-.40])}
        else{back=K(x(e,[0,0,-.04]),x(fore,[.12,.60,-.34]),[0,.8,.6]);fol=K(x(e,[0,.01,.07]),x(fore,[-.12,-.16,.32]),[0,.92,.40])}break;
      case 'block':
        back=K(e,x(fore,[.10,0,-.22]),n);fol=K(x(e,[0,.04,.05]),x(fore,[-.08,.34,.18]),n);break;
      case 'bblock':
        back=K(x(e,[0,0,.04]),x(fore,[-.14,-.03,-.36]),n);fol=K(e,x(fore,[.06,.16,.12]),n);break;
      case 'drive':
        back=K(x(e,[.02,-.02,-.06]),x(fore,[.35,-.18,-.45]),n);fol=K(x(e,[-.04,.14,.10]),x(fore,[-.50,.82,.06]),n);break;
      case 'bdrive':
        back=K(x(e,[0,0,.05]),x(fore,[-.46,-.16,-.46]),n);fol=K(x(e,[0,.14,.10]),x(fore,[.30,.78,.16]),n);break;
      case 'flip':
        if(side<0){back=K(x(e,[0,0,.04]),[-.97,-.08,.12],[0,-.2,-.98]);fol=K(x(e,[0,.03,.04]),[.2,.35,.9],[-.2,.45,-.87])}
        else{back=K(e,x(fore,[.2,-.02,-.22]),n);fol=K(x(e,[0,.04,.05]),x(fore,[-.3,.3,.3]),n)}break;
      default:
        back=K(x(e,[0,.02,-.02]),[.55,.50,-.55],[-.2,.7,.68]);fol=K(e,[-.85,-.10,.50],[.1,.95,.25]);
    }
    const fix=FORM[s.schlag+(T.us?'|US':'')]||FORM[s.schlag];
    if(fix){const k=v=>this.key(who,v.e,v.f,v.n);back=k(fix.back);fol=k(fix.fol)}
    return this.con[i]={back,con,fol};
  }
  armKey(who,T){
    const rest=this.key(who,[.28,-.90,.30],[-.36,.26,.90],[-.93,-.02,-.36]),L=this.rig[who].L;
    for(const s of this.S){
      if(s.wer!==who)continue;const h=s.hit,sw=s.T.sw,pre=s.T.kind==='serve'?.9:.68;
      if(T<h-(s.T.kurve?.68:pre)||T>=h+.74)continue;
      if(s.T.kurve){
        // gemessene Bewegung, am Treffpunkt auf den Ball gezogen; das Blatt wandert ohne eigene Verdrehung mit
        const t=T-h,k=this.keys(s.i).con,K=kurve(s.T,t),K0=kurve(s.T,0),g=Math.exp(-((t/.14)**2)),q=fenster(t);
        const f0=nz(sub(k.w,k.e)),e=nz(add(K.e,mul(sub(nz(k.e),K0.e),g))),f=nz(add(K.f,mul(sub(f0,K0.f),g)));
        const hd=mv(swing(K.f,K.h),f),h0=mv(swing(K0.f,K0.h),f0),n=mv(swing(h0,hd),k.n);
        const m=(a,b)=>nz(add(mul(nz(a),1-q),mul(b,q))),fr=nz(sub(rest.w,rest.e)),E=mul(m(rest.e,e),L.ua),F=m(fr,f);
        return {e:E,w:add(E,mul(F,L.fa)),n:m(rest.n,n),h:m(fr,hd),kn:.10+(s.T.kn-.10)*Math.exp(-((t/.12)**2))};
      }
      const k=this.keys(s.i),K=[rest,k.back,k.con,k.fol,rest];
      // Unterarm peitscht dem Oberarm nach
      const so=phase(T,h,sw,pre),su=phase(T-lag(T,h,sw+.03,.028),h,sw,pre);
      const e=mul(nz(arc(K.map(x=>nz(x.e)),so)),L.ua),f=nz(arc(K.map(x=>nz(sub(x.w,x.e))),su));
      // festes Handgelenk: während des Schlags kaum abknicken
      const kn=s.T.kn===undefined?undefined:.75+(s.T.kn-.75)*clamp(Math.min(so,4-so));
      // Topspin und Konter: das Blatt bleibt in einer Ebene, der Winkel ändert sich nur wenig
      let wn,q=0;
      if(/loop|drive/.test(s.T.kind)){
        const sk=this.skeleton(who,{...s.stanceAt,th:s.T.turn[1]});wn=loc(sk.rs,sk.fs,k.con.n);
        q=.8*clamp(Math.min((T-(h-.45))/.2,((h+.6)-T)/.25));
      }
      return {e,w:add(e,mul(f,L.fa)),n:nz(arc(K.map(x=>x.n),su)),kn,wn,q};
    }
    return rest;
  }
  // freier Arm: hält mit und gegen
  leftArm(who,T){
    const rest=[[-.42,-.86,.26],[.22,.10,.96]].map(nz);
    for(const s of this.S){
      if(s.wer!==who)continue;const h=s.hit,sw=s.T.sw,pre=.68,k=s.T.kind;
      if(k==='serve'||T<h-pre||T>=h+.72)continue;
      if(s.T.kurve){const K=kurve(s.T,T-h),q=fenster(T-h);return [nz(add(mul(rest[0],1-q),mul(K.le,q))),nz(add(mul(rest[1],1-q),mul(K.lf,q)))]}
      // bei der Rückhand bleibt die freie Hand links neben dem Schläger, sonst verdeckt sie ihn
      const [back,fol]=s.T.side<0?[[[-.66,-.72,.20],[-.34,.14,.93]],[[-.70,-.70,.10],[-.42,.14,.90]]]:k==='push'||k==='flip'||k==='block'||k==='bblock'?[[[-.45,-.84,.30],[.20,.16,.97]],[[-.52,-.83,-.05],[.02,.16,.98]]]
        :[[[-.30,-.68,.66],[.42,.18,.89]],[[-.66,-.72,-.20],[.00,.28,.96]]];
      const so=phase(T,h,sw,pre);
      return [0,1].map(j=>nz(arc([rest[j],nz(back[j]),nz(add(back[j],fol[j])),nz(fol[j]),rest[j]],so)));
    }
    return rest;
  }
  posePlayer(who,T,ball){
    const rig=this.rig[who],L=rig.L,k=this.armKey(who,T),p=this.pose(who,T),sk=this.skeleton(who,p,ball);
    const {rs,fs}=sk;
    [['.L',-1,0],['.R',1,1]].forEach(([s,sd,j])=>{
      const hip=sk.hips[s],ft=sk.feet[j],fdir=nz(add(sk.ff,mul(sk.rf,sd*.14)));
      rig.leg(s,ik(hip,ft,L.th,L.sh,add(fdir,mul(sk.rf,sd*.10))),ft,fdir);
    });
    let S=sk.shR;
    const E=add(S,loc(rs,fs,mul(nz(k.e),L.ua))),W=add(E,mul(nz(loc(rs,fs,sub(k.w,k.e))),L.fa));
    let n=loc(rs,fs,k.n);if(k.q>0)n=nz(add(mul(nz(n),1-k.q),mul(nz(k.wn),k.q)));
    rig.arm('.R',E,W,rig.handRot(k.h?loc(rs,fs,k.h):sub(W,E),n,k.kn));
    S=sk.shL;
    const [le,lf_]=this.leftArm(who,T);
    let El=add(S,loc(rs,fs,mul(le,L.ua))),Wl=add(El,mul(nz(loc(rs,fs,lf_)),L.fa));
    // linke Hand weicht dem Schläger aus
    {const R=rig.R['wrist.R'],C=add(rig.p['wrist.R'],rig.bladeOffset(R));
      for(let n=0;n<3;n++){const ab=sub(Wl,El),t=clamp(dot(sub(C,El),ab)/dot(ab,ab)),P=add(El,mul(ab,t)),d=Math.hypot(...sub(P,C));
        if(d>=.14)break;const weg=nz(add(sub(P,C),mul(rs,-.02)));Wl=add(Wl,mul(weg,(.14-d)*1.3));El=ik(S,Wl,L.ua,L.fa,loc(rs,fs,[-.8,-.55,0]))}}
    let handL;const s0=this.S[0];
    if(s0.wer===who&&T<s0.hit+.1){
      const q=ease((T-s0.hit+.35)/.45),hold=add(w(s0.c,TABLE_H+s0.zc+BR+.07),s0.halt||[0,0,0],mul(rs,-.02),mul(fs,-.07));
      // Ball liegt auf der flachen, offenen Hand; beim Hochwerfen geht die Hand kurz mit nach oben
      const mit=Math.sin(Math.PI*clamp((T-s0.hit+.72)/.24))*.07;
      Wl=add(mul(add(hold,mul(UP,mit)),1-q),mul(Wl,q));El=ik(S,Wl,L.ua,L.fa,loc(rs,fs,[-.8,-.55,0]));
      if(q<1){const finger=nz(add(mul(fs,1-q),mul(nz(sub(Wl,El)),q))),flaeche=nz(add(mul(UP,(1-q)*HAND_OBEN),mul(rs,q)));
        handL=align(rig.axes['.L'][1],rig.axes['.L'][3],finger,flaeche)}
    }
    rig.arm('.L',El,Wl,handL);
    return {sk,W};
  }
}
