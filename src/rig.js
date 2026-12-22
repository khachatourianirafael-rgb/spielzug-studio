// Figuren bewegen: gleiche Rechnung wie in den Bildern von gestern, jetzt im Browser.
export const UP=[0,1,0];
export const add=(...v)=>v.reduce((a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]);
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const nz=a=>{const l=len(a)+1e-12;return [a[0]/l,a[1]/l,a[2]/l]};
export const perp=(a,x)=>{x=nz(x);return sub(a,mul(x,dot(a,x)))};
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
// 3x3, zeilenweise
export const mv=(M,v)=>[M[0]*v[0]+M[1]*v[1]+M[2]*v[2],M[3]*v[0]+M[4]*v[1]+M[5]*v[2],M[6]*v[0]+M[7]*v[1]+M[8]*v[2]];
export const mm=(A,B)=>{const C=new Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)C[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c];return C};
const tr=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]];
function frame(d,ref){const x=nz(d),y=nz(perp(ref,x)),z=cross(x,y);return [x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]]}
export const align=(d0,r0,d1,r1)=>mm(frame(d1,r1),tr(frame(d0,r0)));
export function axisRot(axis,ang){const [x,y,z]=nz(axis),s=Math.sin(ang),c=Math.cos(ang),t=1-c;
  return [t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]}
export function swing(a,b){a=nz(a);b=nz(b);const v=cross(a,b),s=len(v),c=dot(a,b);
  return s<1e-8?[1,0,0,0,1,0,0,0,1]:axisRot(mul(v,1/s),Math.atan2(s,c))}
function mixR(A,B,t){let M=A.map((a,i)=>a*(1-t)+B[i]*t);
  for(let k=0;k<6;k++){const [a,b,c,d,e,f,g,h,i]=M,C=[e*i-f*h,f*g-d*i,d*h-e*g,c*h-b*i,a*i-c*g,b*g-a*h,b*f-c*e,c*d-a*f,a*e-b*d],
    det=a*C[0]+b*C[1]+c*C[2];M=M.map((m,j)=>.5*(m+C[j]/det))}return M}
export function ik(a,b,l1,l2,pole){const d=sub(b,a);let D=len(d);const u=mul(d,1/(D+1e-9));D=Math.min(D,l1+l2-1e-3);
  const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=nz(sub(pole,mul(u,dot(pole,u))));
  return add(a,mul(u,x),mul(p,h))}

export class Rig{
  constructor(fig,drivers){this.drivers=drivers;this.H=fig.head;this.axes=fig.axes;this.racket=fig.racket;this.L=fig.len;this.R={};this.p={}}
  torso(pel,pelUp,pelFwd,chestUp,chestFwd,headUp,headFwd){
    const H=this.H,R={},p={},Y=[0,1,0],Z=[0,0,1];
    const Rp=align(Y,Z,pelUp,pelFwd),Rc=align(Y,Z,chestUp,chestFwd),Rh=align(Y,Z,headUp,headFwd);
    const hipmid=mul(add(H['upperleg01.R'],H['upperleg01.L']),.5);
    R.root=Rp;p.root=add(pel,mv(Rp,sub(H.root,hipmid)));
    const child=(b,par,Rb)=>{p[b]=add(p[par],mv(R[par],sub(H[b],H[par])));R[b]=Rb};
    let prev='root';
    for(const [b,f] of [['spine05',.1],['spine04',.3],['spine03',.55],['spine02',.8],['spine01',1]]){child(b,prev,mixR(Rp,Rc,f));prev=b}
    for(const [b,f] of [['neck01',.25],['neck02',.5],['neck03',.75],['head',1]]){child(b,prev,mixR(Rc,Rh,f));prev=b}
    for(const s of ['.R','.L']){
      child('clavicle'+s,'spine01',Rc);child('shoulder01'+s,'clavicle'+s,Rc);child('upperarm01'+s,'shoulder01'+s,Rc);
      p['upperleg01'+s]=add(p.root,mv(Rp,sub(H['upperleg01'+s],H.root)));R['upperleg01'+s]=Rp}
    this.R=R;this.p=p;this.Rc=Rc;
    return {sh:{'.R':p['upperarm01.R'],'.L':p['upperarm01.L']},hips:{'.R':p['upperleg01.R'],'.L':p['upperleg01.L']},
      head:add(p.head,mv(R.head,[0,.085,.02]))}
  }
  // Blatt steht so geneigt wie vorgegeben; das Handgelenk gibt dafür nach, aber höchstens 43 Grad
  handRot(fore,n,max=.75){const r=this.racket,R0=align(r.h0,r.p0,nz(fore),n),v=cross(nz(mv(R0,r.n)),nz(n)),s=len(v);
    if(s<1e-6)return R0;
    return mm(axisRot(mul(v,1/s),Math.min(max,Math.atan2(s,dot(nz(mv(R0,r.n)),nz(n))))),R0)}
  bladeOffset(Rh){return mv(Rh,sub(this.racket.C,this.racket.w))}
  arm(s,E,Wp,handR){
    const H=this.H,R=this.R,p=this.p,S=p['upperarm01'+s],u=nz(sub(E,S)),f=nz(sub(Wp,E));
    const u0=sub(H['lowerarm01'+s],H['upperarm01'+s]),f0=sub(H['wrist'+s],H['lowerarm01'+s]),bend0=[0,0,1];
    const fwd=mv(this.Rc,bend0),bend=add(perp(f,u),mul(perp(fwd,u),.35)),Ru=align(u0,bend0,u,bend);
    // Schulter nicht auskugeln: die Drehung des Oberarms um sich selbst auf Schulter und Oberarm verteilen
    const Sw=mm(swing(mv(this.Rc,u0),u),this.Rc),b0=nz(perp(mv(Sw,bend0),u)),b1=nz(perp(mv(Ru,bend0),u));
    const dreh=Math.atan2(dot(cross(b0,b1),u),dot(b0,b1));
    const R1=mm(axisRot(u,dreh*.35),Sw),R2=mm(axisRot(u,dreh*.85),Sw);
    const Rs=mixR(this.Rc,Sw,.3),sch='shoulder01'+s;p[sch]=sub(S,mv(Rs,sub(H['upperarm01'+s],H[sch])));R[sch]=Rs;
    R['upperarm01'+s]=R1;R['upperarm02'+s]=R2;
    p['upperarm02'+s]=add(S,mv(R1,sub(H['upperarm02'+s],H['upperarm01'+s])));
    const el=add(p['upperarm02'+s],mv(Ru,sub(H['lowerarm01'+s],H['upperarm02'+s])));
    let Rf=mm(swing(mv(Ru,f0),f),Ru);
    const h0=this.axes[s][1],pn=this.axes[s][3];
    if(!handR)handR=mm(swing(mv(Rf,h0),f),Rf);
    const ref0=nz(perp(pn,f0)),want=perp(mv(handR,pn),f),have=perp(mv(Rf,ref0),f);
    const tw=len(want)>1e-3?Math.atan2(dot(cross(have,want),f),dot(have,want)):0;
    R['lowerarm01'+s]=mm(axisRot(f,tw*.45),Rf);R['lowerarm02'+s]=mm(axisRot(f,tw*.85),Rf);
    p['lowerarm01'+s]=el;p['lowerarm02'+s]=add(el,mv(R['lowerarm01'+s],sub(H['lowerarm02'+s],H['lowerarm01'+s])));
    p['wrist'+s]=add(el,mv(Rf,sub(H['wrist'+s],H['lowerarm01'+s])));R['wrist'+s]=handR;
  }
  leg(s,knee,ankle,footFwd){
    const H=this.H,R=this.R,p=this.p,hip=p['upperleg01'+s],Z=[0,0,1];
    const t0=sub(H['lowerleg01'+s],H['upperleg01'+s]),s0=sub(H['foot'+s],H['lowerleg01'+s]);
    const Rt=align(t0,Z,sub(knee,hip),footFwd);R['upperleg01'+s]=Rt;R['upperleg02'+s]=Rt;
    p['upperleg02'+s]=add(hip,mv(Rt,sub(H['upperleg02'+s],H['upperleg01'+s])));
    const kn=add(p['upperleg02'+s],mv(Rt,sub(H['lowerleg01'+s],H['upperleg02'+s])));
    const Rs=align(s0,Z,sub(ankle,kn),footFwd);R['lowerleg01'+s]=Rs;R['lowerleg02'+s]=Rs;p['lowerleg01'+s]=kn;
    p['lowerleg02'+s]=add(kn,mv(Rs,sub(H['lowerleg02'+s],H['lowerleg01'+s])));
    const an=add(p['lowerleg02'+s],mv(Rs,sub(H['foot'+s],H['lowerleg02'+s])));
    R['foot'+s]=align(Z,[0,1,0],footFwd,[0,1,0]);p['foot'+s]=an;
  }
  // 4x4 Matrizen (spaltenweise) für jeden Knochen
  matrices(out){this.drivers.forEach((b,i)=>{const R=this.R[b],t=sub(this.p[b],mv(R,this.H[b])),o=i*16;
    out.set([R[0],R[3],R[6],0,R[1],R[4],R[7],0,R[2],R[5],R[8],0,t[0],t[1],t[2],1],o)});return out}
}
