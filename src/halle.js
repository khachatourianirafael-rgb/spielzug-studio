// Sporthalle um den Tisch: Prallwand aus Holz, Fensterband, Stahlträger mit LED-Bändern, Hallenboden mit Linien
export function baueHalle({THREE,R,scene,tex,mat,TABLE_H}){
  let saat=7;const zufall=()=>(saat=(saat*16807)%2147483647)/2147483647;
  const teile=[],GEO=new THREE.BoxGeometry(1,1,1);
  // viele gleiche Balken in einem Rutsch zeichnen
  function balken(liste,m,ziel,schatten=false){const o=new THREE.InstancedMesh(GEO,m,liste.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
    liste.forEach(([x,y,z,b,h,t,rx=0,ry=0,rz=0],i)=>{q.setFromEuler(e.set(rx,ry,rz));M.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(b,h,t));o.setMatrixAt(i,M)});
    o.castShadow=schatten;o.receiveShadow=schatten;o.frustumCulled=false;ziel.add(o);return o}
  const flaeche=(b,h,m,x,y,z,ziel)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(b,h),m);o.position.set(x,y,z);ziel.add(o);return o};
  const X0=-7.6,X1=13.4,Z0=-9.6,Z1=12.4,HOCH=6.6,HOLZ=3.0;

  // ---- Boden: blauer Hallenboden mit Spielfeldlinien ----
  const bm=(X1-X0),lm=(Z1-Z0);
  const boden=tex(1344,1408,(g,W,H)=>{const s=W/bm;g.fillStyle='#4b5899';g.fillRect(0,0,W,H);
    for(let i=0;i<26000;i++){g.fillStyle=`rgba(${zufall()<.5?'20,24,70':'190,200,255'},${zufall()*.05})`;g.fillRect(zufall()*W,zufall()*H,2,2)}
    // Schlieren vom Wischen
    for(let i=0;i<60;i++){g.strokeStyle=`rgba(255,255,255,${zufall()*.025})`;g.lineWidth=8+zufall()*30;g.beginPath();const x=zufall()*W,y=zufall()*H;g.moveTo(x,y);g.quadraticCurveTo(x+zufall()*200-100,y+120,x+zufall()*300-150,y+300);g.stroke()}
    const L=(c,b,...p)=>{g.strokeStyle=c;g.lineWidth=b*s;g.beginPath();p.forEach(([x,z],i)=>g[i?'lineTo':'moveTo']((x-X0)*s,(z-Z0)*s));g.stroke()};
    const rahmen=(c,b,x0,z0,x1,z1)=>L(c,b,[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0-b/2]);
    rahmen('#f3f5ff',.05,-6.4,-8.4,12.2,11.2);L('#f3f5ff',.05,[-6.4,1.4],[12.2,1.4]);
    L('#565c70',.05,[-6.4,-3.9],[12.2,-3.9]);rahmen('#57b46a',.04,-5.9,-8,-2.2,8.6);rahmen('#d9603f',.05,-5.4,-7.4,3.4,6.0);L('#d9603f',.05,[-5.4,-.7],[3.4,-.7]);
    rahmen('#57b46a',.04,4.4,-6.7,10.5,6.7);L('#57b46a',.04,[4.4,-2],[10.5,-2]);L('#57b46a',.04,[4.4,2],[10.5,2]);L('#57b46a',.04,[7.45,-6.7],[7.45,-2]);L('#57b46a',.04,[7.45,2],[7.45,6.7]);
    g.strokeStyle='#d9603f';g.lineWidth=.05*s;g.setLineDash([.3*s,.22*s]);g.beginPath();g.arc((2.9-X0)*s,(-8.4-Z0)*s,6*s,0,Math.PI);g.stroke();g.setLineDash([]);
    g.strokeStyle='#f3f5ff';g.beginPath();g.arc((2.9-X0)*s,(1.4-Z0)*s,1.8*s,0,7);g.stroke();
    // Wandnähe etwas dunkler
    for(const [x,y,a,b] of [[0,0,0,60],[0,0,60,0],[W,0,W-60,0],[0,H,0,H-60]]){const v=g.createLinearGradient(x,y,a,b);v.addColorStop(0,'rgba(5,8,35,.5)');v.addColorStop(1,'rgba(5,8,35,0)');g.fillStyle=v;g.fillRect(0,0,W,H)}
  });
  const b0=new THREE.Mesh(new THREE.PlaneGeometry(bm,lm),mat({map:boden,roughness:.38,envMapIntensity:.6}));b0.rotation.x=-Math.PI/2;b0.position.set((X0+X1)/2,-.006,(Z0+Z1)/2);b0.receiveShadow=true;scene.add(b0);
  // weicher Schatten unter dem Tisch
  const sch=new THREE.Mesh(new THREE.PlaneGeometry(2.7,4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(128,192,(g,W,H)=>{g.save();g.translate(W/2,H/2);g.scale(1,1.5);const v=g.createRadialGradient(0,0,8,0,0,62);v.addColorStop(0,'rgba(8,10,40,.5)');v.addColorStop(.6,'rgba(8,10,40,.28)');v.addColorStop(1,'rgba(8,10,40,0)');g.fillStyle=v;g.fillRect(-70,-70,140,140);g.restore()})}));sch.rotation.x=-Math.PI/2;sch.position.y=.001;scene.add(sch);

  // ---- Wände ----
  const holz=(laenge)=>{const n=Math.round(laenge/2.4);return [tex(256*4,512,(g,W,H)=>{
      const z=14,sp=2;for(let r=0;r<z;r++)for(let k=-1;k<sp;k++){const b=W/sp,h=H/z,x=k*b+[0,.37,.71,.18,.55,.86,.29,.63,.08,.47,.79,.22,.58,.94][r]*b,y=r*h,t=zufall();
        g.fillStyle=`hsl(${33+t*4},${62+t*7}%,${59+t*6}%)`;g.fillRect(x,y,b,h);
        for(let i=0;i<6;i++){g.strokeStyle=`rgba(120,72,28,${.03+zufall()*.08})`;g.lineWidth=.6+zufall()*1.6;const yy=y+zufall()*h,a=zufall()*5;g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+b*.3,yy+a,x+b*.6,yy-a,x+b,yy);g.stroke()}
        g.fillStyle='rgba(84,46,14,.38)';g.fillRect(x-.8,y,1.6,h);g.fillRect(x,y-1.2,b,2.4);g.fillStyle='rgba(255,230,190,.25)';g.fillRect(x+1.5,y+1.5,b-3,1.5)}
      const v=g.createLinearGradient(0,H*.72,0,H);v.addColorStop(0,'rgba(30,14,4,0)');v.addColorStop(1,'rgba(30,14,4,.4)');g.fillStyle=v;g.fillRect(0,H*.72,W,H*.28)
    },laenge/6.4,1),n]};
  const putz=mat({map:tex(512,512,(g,W,H)=>{g.fillStyle='#b3b2ab';g.fillRect(0,0,W,H);
    for(let i=0;i<70;i++){const x=zufall()*W,y=zufall()*H,r=30+zufall()*90,v=g.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,`rgba(${zufall()<.5?'120,118,108':'222,221,214'},.13)`);v.addColorStop(1,'rgba(150,150,140,0)');g.fillStyle=v;g.fillRect(x-r,y-r,2*r,2*r)}
    for(let i=0;i<9000;i++){g.fillStyle=`rgba(${zufall()<.5?'70,70,64':'255,255,250'},${zufall()*.07})`;g.fillRect(zufall()*W,zufall()*H,2,2)}
    g.fillStyle='rgba(70,70,64,.5)';g.fillRect(0,0,W,2.5);g.fillRect(0,0,2.5,H);
    for(const x of [.25,.75])for(const y of [.22,.72]){g.fillStyle='rgba(60,60,55,.55)';g.beginPath();g.arc(W*x,H*y,5,0,7);g.fill()}},8,1.6),roughness:.95});
  const stahl=mat({color:0x4d5058,roughness:.55,metalness:.35}),beton=mat({color:0xb9b6a8,roughness:.9}),dunkel=mat({color:0x2c313c,roughness:.7,metalness:.2}),leiste=mat({color:0x3a2412,roughness:.8}),kiefer=mat({color:0xd9aa6a,roughness:.55}),tuer=mat({color:0x7d8492,roughness:.6});
  const glas=new THREE.MeshBasicMaterial({map:tex(512,128,(g,W,H)=>{const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'#e9f2ff');v.addColorStop(1,'#a9c0dc');g.fillStyle=v;g.fillRect(0,0,W,H);for(let i=0;i<64;i++){g.fillStyle=`rgba(70,100,140,${.05+zufall()*.13})`;g.fillRect(i*8,0,2,H)}},3,1),toneMapped:false});
  const nacht=mat({color:0x20283a,roughness:.15,envMapIntensity:1.1});
  function wand(laenge,x,z,ry,innen){const w=new THREE.Group();w.position.set(x,0,z);w.rotation.y=ry;scene.add(w);teile.push({w,innen});
    const [t]=holz(laenge);flaeche(laenge,HOLZ,mat({map:t,roughness:.5,envMapIntensity:.55}),0,HOLZ/2,0,w);
    flaeche(laenge,HOCH-HOLZ,putz,0,(HOCH+HOLZ)/2,-.05,w);
    balken([[0,.05,.012,laenge,.1,.024],[0,HOLZ+.03,.0,laenge,.06,.12]],leiste,w);
    // Stützen und oberer Randträger
    const s=[];for(let i=-Math.floor(laenge/7);i<=Math.floor(laenge/7);i++)s.push([i*3.5,HOCH-.32,.0,.09,.64,.08]);s.push([0,HOCH-.68,.0,laenge,.07,.1]);balken(s,dunkel,w);
    flaeche(laenge,.6,nacht,0,HOCH-.33,-.03,w);
    return w}
  const doppeltuer=(w,x)=>{balken([[x-.52,1.05,.03,1.0,2.1,.05],[x+.52,1.05,.03,1.0,2.1,.05]],tuer,w);balken([[x,1.06,.05,.02,2.1,.03],[x-1.06,1.08,.05,.07,2.16,.07],[x+1.06,1.08,.05,.07,2.16,.07],[x,2.17,.05,2.2,.07,.07],[x-.12,1.05,.09,.03,.16,.05],[x+.12,1.05,.09,.03,.16,.05]],dunkel,w);
    const n=new THREE.MeshBasicMaterial({map:tex(256,96,(g,W,H)=>{g.fillStyle='#0b8a4b';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.fillRect(150,18,62,60);g.fillStyle='#0b8a4b';g.fillRect(158,26,46,52);g.fillStyle='#fff';g.beginPath();g.moveTo(130,48);g.lineTo(88,24);g.lineTo(88,40);g.lineTo(44,40);g.lineTo(44,56);g.lineTo(88,56);g.lineTo(88,72);g.fill()})});flaeche(.5,.19,n,x,2.42,.06,w)};
  // Stirnwand hinter B
  const hinten=wand(bm,(X0+X1)/2,Z0,0,c=>c.z>Z0),vx=x=>x-(X0+X1)/2;
  const mattenM=mat({map:tex(256,256,(g,W,H)=>{g.fillStyle='#1c47b4';g.fillRect(0,0,W,H);for(let i=0;i<14;i++){const x=zufall()*W,y=zufall()*H,v=g.createRadialGradient(x,y,2,x,y,70);v.addColorStop(0,i%2?'rgba(255,255,255,.09)':'rgba(0,0,30,.16)');v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;g.fillRect(0,0,W,H)}g.strokeStyle='rgba(0,8,50,.55)';g.lineWidth=5;g.strokeRect(3,3,W-6,H-6);g.fillStyle='rgba(0,8,50,.35)';g.fillRect(0,H/2-1,W,2)}),roughness:.6});
  for(const x of [-2.2,1.15]){const o=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.05,.32),mattenM);o.position.set(vx(x),1.06,.18);hinten.add(o)}
  {const x=vx(-.5);balken([[x,3.75,.55,1.8,1.05,.04]],mat({color:0xf1f3f6,roughness:.35}),hinten);balken([[x,3.55,.58,.6,.04,.02],[x,3.95,.58,.6,.04,.02],[x-.3,3.75,.58,.04,.44,.02],[x+.3,3.75,.58,.04,.44,.02],[x-.5,3.8,.27,.06,.06,.55],[x+.5,3.8,.27,.06,.06,.55],[x,4.27,.56,1.84,.03,.05],[x,3.23,.56,1.84,.03,.05],[x-.91,3.75,.56,.03,1.05,.05],[x+.91,3.75,.56,.03,1.05,.05]],dunkel,hinten);
    const r=new THREE.Mesh(new THREE.TorusGeometry(.225,.012,8,28),mat({color:0xe2572b,roughness:.5}));r.rotation.x=Math.PI/2;r.position.set(x,3.42,.84);hinten.add(r)}
  {const s=[];for(let f=0;f<3;f++){const x=vx(-6.6)+f*1.02;for(const d of [-.5,.5])s.push([x+d,2.4,.12,.05,4.8,.12]);for(let k=0;k<28;k++)s.push([x,.28+k*.16,.13,1.0,.035,.045])}balken(s,kiefer,hinten)}
  doppeltuer(hinten,vx(5.4));
  // Fensterwand links mit Sprossenwand und Bank
  const links=wand(lm,X0,(Z0+Z1)/2,Math.PI/2,c=>c.x>X0),lz=z=>-(z-(Z0+Z1)/2);
  {const x=lz(-1.4),rot=mat({color:0xc8482a,roughness:.55});flaeche(5.6,.9,glas,x,4.25,.02,links);
    balken([[x,4.78,.05,6.1,.2,.14],[x,3.72,.05,6.1,.2,.14],[x-2.95,4.25,.05,.24,1.2,.14],[x+2.95,4.25,.05,.24,1.2,.14],[x-1.6,4.25,.05,.7,1.0,.1],[x+1.6,4.25,.05,.7,1.0,.1]],rot,links);balken([[x,4.25,.05,.05,.95,.08]],dunkel,links)}
  for(const z of [-1.6,2.2]){const x=lz(z);balken([[x,.42,.42,3.4,.05,.3]],kiefer,links,true);balken([[x-1.4,.2,.42,.06,.4,.26],[x+1.4,.2,.42,.06,.4,.26]],dunkel,links)}
  // Sporttaschen und Flaschen auf und vor der Bank
  for(const [z,c] of [[-2.4,0x12409a],[-1.2,0x20242e],[2.7,0xc9a013]]){const o=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.34,6,14),mat({color:c,roughness:.85}));o.rotation.z=Math.PI/2;o.scale.set(1,1,.9);o.position.set(lz(z),.58,.42);links.add(o)}
  balken([[lz(1.6),.55,.4,.065,.2,.065],[lz(1.35),.55,.45,.065,.2,.065],[lz(-.6),.55,.42,.065,.2,.065]],mat({color:0x9fd0ff,roughness:.2,transparent:true,opacity:.7}),links);
  // rechte Wand und Geräteraum
  const rechts=wand(lm,X1,(Z0+Z1)/2,-Math.PI/2,c=>c.x<X1);doppeltuer(rechts,5);
  const vorn=wand(bm,(X0+X1)/2,Z1,Math.PI,c=>c.z<Z1);
  for(const x of [-4,2.4]){const s=[];for(let k=0;k<14;k++)s.push([x,.1+k*.2,.03,4,.185,.03]);balken(s,tuer,vorn);balken([[x-2.05,1.4,.05,.1,2.85,.08],[x+2.05,1.4,.05,.1,2.85,.08],[x,2.85,.05,4.2,.1,.08]],dunkel,vorn)}

  // ---- Decke ----
  const decke=new THREE.Group();scene.add(decke);
  const blech=tex(128,128,(g,W,H)=>{for(let i=0;i<4;i++){const v=g.createLinearGradient(i*32,0,i*32+32,0);v.addColorStop(0,'#5b5e63');v.addColorStop(.3,'#8d8f92');v.addColorStop(.6,'#7a7d82');v.addColorStop(1,'#45484e');g.fillStyle=v;g.fillRect(i*32,0,32,H)}},26,1);
  const d=flaeche(bm,lm,mat({map:blech,roughness:.8,metalness:.2}),(X0+X1)/2,HOCH,(Z0+Z1)/2,decke);d.rotation.x=Math.PI/2;
  const tr=[],pf=[],led=[],geh=[];
  for(let z=Z0+1.6;z<Z1;z+=3.2){ // Fachwerkträger quer
    tr.push([(X0+X1)/2,HOCH-.12,z,bm,.1,.2],[(X0+X1)/2,HOCH-.78,z,bm,.1,.16]);
    for(let x=X0+.5,i=0;x<X1;x+=.8,i++)pf.push([x,HOCH-.45,z,.05,.86,.05,0,0,i%2?.72:-.72]);
  }
  for(let x=X0+1.4;x<X1;x+=2.6)tr.push([x,HOCH-.06,(Z0+Z1)/2,.08,.12,lm]);
  for(let x=X0+1.9;x<X1-1;x+=2.45)for(let z=Z0+1.7;z<Z1-1;z+=2.3){led.push([x,HOCH-.955,z,.36,.02,1.15]);geh.push([x,HOCH-.92,z,.44,.06,1.24])}
  balken([-6.2,.6,7.4].map(z=>[(X0+X1)/2,HOCH-.5,z,bm,1.0,.42]),beton,decke);balken(tr,stahl,decke);balken(pf,stahl,decke);balken(geh,mat({color:0xdfe3ea,roughness:.5}),decke);
  const licht=new THREE.MeshBasicMaterial({color:new THREE.Color(1,1.02,1.08).multiplyScalar(1.25),toneMapped:false});const lampen=balken(led,licht,decke);

  // ---- Zähltisch neben der Spielfläche, Umrandungsfüße kommen von außen ----
  const zt=new THREE.Group();zt.position.set(-2.75,0,-.05);zt.rotation.y=Math.PI/2;scene.add(zt);
  balken([[0,.70,0,.75,.03,.45]],mat({color:0xe5e7ec,roughness:.5}),zt,true);balken([[-.33,.35,-.18,.03,.7,.03],[.33,.35,-.18,.03,.7,.03],[-.33,.35,.18,.03,.7,.03],[.33,.35,.18,.03,.7,.03]],dunkel,zt,true);
  const ziffern=['7','2','1','9'].map((t,i)=>[t,[-.24,-.07,.07,.24][i],i===1||i===2]);
  for(const [t,x,klein] of ziffern){const m=mat({map:tex(96,128,(g,W,H)=>{g.fillStyle=klein?'#f4f5f8':'#101319';g.fillRect(0,0,W,H);g.fillStyle=klein?'#101319':'#ffce1b';g.font=`600 100px 'Barlow Semi Condensed'`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,W/2,H/2+4);g.fillStyle='rgba(128,128,128,.6)';g.fillRect(0,H/2-1,W,2)}),roughness:.6});
    const b=klein?.09:.15,h=klein?.13:.21,o=new THREE.Mesh(new THREE.BoxGeometry(b,h,.015),[0,0,0,0,m,m].map(a=>a||dunkel));o.position.set(x,.72+h/2,0);o.rotation.x=-.12;o.castShadow=true;zt.add(o)}

  {const o=new THREE.Mesh(new THREE.CylinderGeometry(.17,.13,.11,24,1,true),mat({color:0xd3321f,roughness:.45,side:THREE.DoubleSide}));o.position.set(-5.95,TABLE_H+.055,-3.4);scene.add(o);
    const k=new THREE.InstancedMesh(new THREE.SphereGeometry(.02,10,8),mat({color:0xfdfbf2,roughness:.4}),34),M=new THREE.Matrix4();for(let i=0;i<34;i++){const a=zufall()*6.3,r=Math.sqrt(zufall())*.13;M.setPosition(-5.95+Math.cos(a)*r,TABLE_H+.05+zufall()*.05,-3.4+Math.sin(a)*r);k.setMatrixAt(i,M)}scene.add(k)}
  // Spiegelungen und Umgebungslicht aus der eigenen Halle
  const klein=new THREE.Scene(),pm=new THREE.PMREMGenerator(R),einfach=(r,g,b,k=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b).multiplyScalar(k),side:THREE.DoubleSide,toneMapped:false});
  const kiste=(b,h,t,x,y,z,m)=>{const o=new THREE.Mesh(GEO,m);o.scale.set(b,h,t);o.position.set(x,y,z);klein.add(o)},mx=(X0+X1)/2,mz=(Z0+Z1)/2,hz=einfach(.42,.26,.10),bt=einfach(.42,.41,.37);
  for(const [b,t,x,z] of [[bm,.1,mx,Z0],[bm,.1,mx,Z1],[.1,lm,X0,mz],[.1,lm,X1,mz]]){kiste(b,HOLZ,t,x,HOLZ/2,z,hz);kiste(b,HOCH-HOLZ,t,x,(HOCH+HOLZ)/2,z,bt)}
  kiste(bm,.05,lm,mx,-.05,mz,einfach(.10,.13,.36));kiste(bm,.05,lm,mx,HOCH,mz,einfach(.17,.18,.2));kiste(1.525,.03,2.74,0,TABLE_H,0,einfach(.03,.14,.09));
  const hell=einfach(1,1.02,1.08,7);for(const [x,y,z,b,h,t] of led)kiste(b,h,t,x,y,z,hell);
  scene.environment=pm.fromScene(klein,.015,.1,40,{position:new THREE.Vector3(.4,1.9,2.6)}).texture;pm.dispose();

  // Was der Kamera im Weg ist, wird ausgeblendet
  return c=>{decke.visible=c.y<HOCH-1.15;for(const {w,innen} of teile)w.visible=innen(c);zt.visible=!(c.x<-1.6)};
}
