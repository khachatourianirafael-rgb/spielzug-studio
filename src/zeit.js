// Videozeit und Spielzeit: rund um den Treffpunkt läuft das Spiel langsamer.
export const ZEITLUPE={aus:{z:1,grund:1},leicht:{z:.35,grund:.8},stark:{z:.12,grund:.6},stand:{z:.035,grund:.6}};
const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export class Zeit{
  constructor(match,art='aus'){
    const {z,grund}=ZEITLUPE[art],H=match.S.map(s=>s.hit),vor=.11,nach=.05,rampe=.12;
    this.start=art==='aus'?0:.25;this.ende=match.end+.75;
    // 1 im Fenster um den Treffpunkt, 0 weit weg davon
    const fenster=T=>Math.max(0,...H.map(h=>T<h?sm((T-(h-vor-rampe))/rampe):1-sm((T-(h+nach))/rampe)));
    this.tempo=T=>{const f=fenster(T);return grund+(z-grund)*f};
    const dt=1/480,t=[this.start],v=[0];
    while(t[t.length-1]<this.ende){const T=t[t.length-1];t.push(T+dt);v.push(v[v.length-1]+dt/this.tempo(T+dt/2))}
    this.t=t;this.v=v;this.dauer=v[v.length-1];
    this.treffer=H.map(h=>({v:this.zuV(h),von:this.zuV(h-vor-rampe*.6),bis:this.zuV(h+nach+rampe*.6)}));
  }
  _such(a,x){let l=0,r=a.length-1;if(x<=a[0])return 0;if(x>=a[r])return r-1;while(r-l>1){const m=(l+r)>>1;a[m]<=x?l=m:r=m}return l}
  zuT(v){const i=this._such(this.v,v),q=(v-this.v[i])/(this.v[i+1]-this.v[i]||1);return this.t[i]+(this.t[i+1]-this.t[i])*Math.min(1,Math.max(0,q))}
  zuV(T){const i=this._such(this.t,T),q=(T-this.t[i])/(this.t[i+1]-this.t[i]||1);return this.v[i]+(this.v[i+1]-this.v[i])*Math.min(1,Math.max(0,q))}
}
