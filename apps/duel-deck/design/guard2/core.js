// Shared by all five: easing, one set of poses, a two-bone arm. Art space is 200x200, x -100..100, ground y 85, facing right.
const PI=Math.PI, TAU=PI*2, clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const keys=(t,k)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;return mix(k[i][1],k[i+1][1],ss(k[i][0],k[i+1][0],t))};
const LEN={idle:2.4,attack:1.1,guard:1.5,death:3};
// Any part that should trail behind (cape, plume, loose plate) just asks for the pose a moment ago.
function pose(anim,t){
  const L=LEN[anim]; if(anim=='idle')t=((t%L)+L)%L; else t=clamp(t,0,L);
  const b=Math.sin(t/2.4*TAU), p={dx:0,y:b*1.4,lean:.02*b,sw:-.35+.05*b,r:0,sh:0,cr:0,k:0,t};
  if(anim=='attack'){
    p.r=keys(t,[[0,0],[.3,-1],[.42,1],[.6,1],[1.1,0]]);
    p.sw=keys(t,[[0,-.35],[.3,-1.25],[.42,1.75],[.6,1.95],[1.1,-.35]]);
    p.lean=keys(t,[[0,0],[.3,-.16],[.42,.24],[.6,.2],[1.1,0]]);
    p.dx=keys(t,[[0,0],[.3,-7],[.42,16],[.6,14],[1.1,0]]);
    p.sh=keys(t,[[0,0],[.3,.35],[.42,-.7],[.6,-.6],[1.1,0]]);
  }
  if(anim=='guard'){
    const g=keys(t,[[0,0],[.22,1.12],[.34,1],[1.05,1],[1.5,0]]);
    p.sh=g;p.cr=g;p.lean=.1*g;p.dx=6*g-5*ss(.5,.56,t)*(1-ss(.6,.85,t));p.sw=-.35-.5*g;
  }
  if(anim=='death')p.k=clamp(t/1.5);
  return p;
}
const elbow=(ax,ay,bx,by,l,s)=>{const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1,h=Math.sqrt(Math.max(0,l*l-d*d/4))*s;return[(ax+bx)/2-dy/d*h,(ay+by)/2+dx/d*h]};
const bounce=t=>{t=clamp(t);return t<.6?(t/.6)**2:t<.85?1-.16*(1-((t-.725)/.125)**2):1-.04*(1-((t-.925)/.075)**2)};
const poly=(c,f,...a)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()};
const path=(c,f,d)=>{c.fillStyle=f;c.fill(new Path2D(d))};
const at=(c,x,y,r,f)=>{c.save();c.translate(x,y);c.rotate(r);f();c.restore()};
const shadow=(c,x,w,a=.32)=>{c.fillStyle=`rgba(8,4,20,${a})`;c.beginPath();c.ellipse(x,85,w,w*.16,0,0,TAU);c.fill()};
const GUARDS=[];
