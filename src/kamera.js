// Automatische Kameraführung. Jede Fahrt liefert zu einer Videozeit v Standort, Blickpunkt und Blickwinkel.
export const FAHRTEN={
  regie:'Regie: fährt am Tisch mit',dreh:'Drehen am Treffpunkt',rund:'Rundflug',seite:'Seite',schraeg:'Schräg',hinten:'Hinter A',oben:'Oben',frei:'Frei (mit der Maus)'};
const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const misch=(a,b,q)=>a.map((x,i)=>x+(b[i]-x)*q),rad=g=>g*Math.PI/180;
const um=(t,az,el,d)=>[t[0]+d*Math.sin(rad(az))*Math.cos(rad(el)),t[1]+d*Math.sin(rad(el)),t[2]+d*Math.cos(rad(az))*Math.cos(rad(el))];
const MITTE=[0,.82,0];

function roh(art,{v,zeit,match,format}){
  const hoch=format<1,fov=hoch?48:34,tv=Math.tan(rad(fov/2)),th=tv*format;
  // Abstand, bei dem Tisch und beide Spieler ins Bild passen
  const passt=az=>{const s=Math.abs(Math.sin(rad(az))),c=Math.abs(Math.cos(rad(az)));return Math.max((s*2.75+c*1.25)/th,1.35/tv)+(s*.75+c*1.3)};
  const weit=(az,el)=>({pos:um(MITTE,az,el,passt(az)),ziel:MITTE,fov});
  const nah=(s,az,el)=>{const b=match.pose(s.wer,s.hit).body,t=[(b[0]-76.25)/100,.94,(b[1]-137)/100+(s.wer==='A'?-.12:.12)];
    return {pos:um(t,az,el,Math.max(1.02/tv,.95/th)*1.13),ziel:t,fov}};
  if(art==='rund')return weit(54+v*22,22+5*Math.sin(v*.5));
  if(art==='seite')return weit(hoch?62:90,hoch?26:16);
  if(art==='schraeg')return weit(hoch?30:52,27);
  if(art==='hinten')return weit(hoch?8:16,26);
  if(art==='oben')return {pos:[0,Math.max(1.6/th,2.45/tv)+.8,.01],ziel:[0,.7,0],fov,oben:true};
  if(art==='frei')return null;
  // Regie und Drehen: weite Grundeinstellung, zu jedem Treffpunkt heran und wieder weg
  const dreh=art==='dreh',W=weit(dreh?72+16*Math.sin(v*.3-.8):78+8*Math.sin(v*.35),dreh?22:18),k0=hoch?.72:.9,G={...W,pos:MITTE.map((m,i)=>m+(W.pos[i]-m)*k0)}; // zwischen den Schlägen nicht ganz so weit weg
  const n=match.S.length,Z=zeit.treffer;let a=null,b=null,q=0,gew=0;
  for(let i=0;i<n;i++){if(v>=Z[i].v)a=i;else{b=i;break}}
  const einst=i=>{const s=match.S[i],z=Z[i],u=sm((v-(z.von-.25))/Math.max(.5,z.bis-z.von+.5)),A=s.wer==='A',r=i%2?-1:1;
    // Kamera bleibt auf der gleichen Tischseite, damit die Richtungen verständlich bleiben
    const mitte=A?98:82,weite=dreh?105:34;let az=mitte+(u-.5)*weite*(A?-1:1);
    return nah(s,az,dreh?16-6*Math.sin(Math.PI*u):13)};
  // Nähe: 1 im Zeitlupenfenster, dazwischen weich zurück zur Übersicht
  const naehe=i=>{const z=Z[i],ein=.9,aus=1.1;return sm((v-(z.von-ein))/ein)*(1-sm((v-z.bis)/aus))};
  const teile=[[a,a===null?0:naehe(a)],[b,b===null?0:naehe(b)]].filter(([i,g])=>i!==null&&g>0);
  const summe=teile.reduce((s,[,g])=>s+g,0);gew=Math.min(1,summe);
  if(!teile.length)return G;
  let N=einst(teile[0][0]);if(teile.length>1)N={...N,...(()=>{const M=einst(teile[1][0]),k=teile[1][1]/summe;return {pos:misch(N.pos,M.pos,k),ziel:misch(N.ziel,M.ziel,k)}})()};
  // letzter Schlag: am Ende wieder weit
  return {pos:misch(G.pos,N.pos,gew),ziel:misch(G.ziel,N.ziel,gew),fov};
}

// Fahrt glätten: Mittel über gut eine halbe Sekunde Videozeit, dadurch keine Sprünge
export function kamera(art,o){
  if(art!=='regie'&&art!=='dreh')return roh(art,o);
  const N=10,B=.6;let sum=0,pos=[0,0,0],ziel=[0,0,0],fov=0;
  for(let i=-N;i<=N;i++){const g=Math.cos(i/(N+1)*Math.PI/2)**2,k=roh(art,{...o,v:Math.min(o.zeit.dauer,Math.max(0,o.v+i/N*B))});
    sum+=g;fov=k.fov;for(let j=0;j<3;j++){pos[j]+=g*k.pos[j];ziel[j]+=g*k.ziel[j]}}
  return {pos:pos.map(x=>x/sum),ziel:ziel.map(x=>x/sum),fov};
}
