// Made by design/guard2/game_export.py from the design scripts there. Change those, not this.
/** Whether units draw their own floor shadow. */
export const INK_FLOOR = { shadow: true };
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
  p.dx*=.35;return p;
}
const elbow=(ax,ay,bx,by,l,s)=>{const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1,h=Math.sqrt(Math.max(0,l*l-d*d/4))*s;return[(ax+bx)/2-dy/d*h,(ay+by)/2+dx/d*h]};
const bounce=t=>{t=clamp(t);return t<.6?(t/.6)**2:t<.85?1-.16*(1-((t-.725)/.125)**2):1-.04*(1-((t-.925)/.075)**2)};
const poly=(c,f,...a)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()};
const path=(c,f,d)=>{c.fillStyle=f;c.fill(new Path2D(d))};
const at=(c,x,y,r,f)=>{c.save();c.translate(x,y);c.rotate(r);f();c.restore()};
const shadow=(c,x,w,a=.32)=>{c.fillStyle=INK_FLOOR.shadow?`rgba(8,4,20,${a})`:'transparent';c.beginPath();c.ellipse(x,85,w,w*.16,0,0,TAU);c.fill()};
const GUARDS=[];

// The ink brush: turns a few points and a width into a textured stroke. Shared by every ink unit.
const rnd=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
const spline=(P,n=9)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],d=P[i+1],e=P[i+2]||d;for(let j=0;j<n;j++){const t=j/n,f=q=>.5*(2*b[q]+(d[q]-a[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t*t+(3*b[q]-a[q]-3*d[q]+e[q])*t*t*t);o.push([f(0),f(1)])}}o.push(P[P.length-1]);return o};
// How the brush behaves. A clean, B dry, C wet wash, D calligraphy, E bristle, F block print. Set before each draw.
let ST='A',FINE=true;const DK={'#f4ead9':'#a58fb0','#b9aac4':'#75648c','#4aa3ff':'#1d57b8','#ff4f45':'#a3202f','#ecb64f':'#9a5f22','#b5734c':'#63321f','#63dba6':'#1c7c68','#5f8ad6':'#2b4a94','#c3daf8':'#7f9cd0','#b85a6c':'#7a2840','#f3c0b5':'#cf8078','#b48ad6':'#5f3d8a','#8560b0':'#46296b','#d3b4ea':'#8560b0'},GAP='#2a2140';
// Mastered units: steel turns to gold and gold trim turns pale. SWAP is the current unit's colour changes; inkStart clears it.
const BLADE='#f5ebda',GP='#f3cd6e',GD='#cf9638',GS='#a06c2c',CR='#fff6dc',WH='#fbf7ee',ELIXIR='#ffd75a',GILD={'#f4ead9':GP,'#b9aac4':GD,'#9382aa':GS,'#ecb64f':CR};let SWAP=null;
Object.assign(DK,{[BLADE]:'#a58fb0',[GP]:'#b0742a',[GD]:'#7d4a1c',[GS]:'#5e3614',[CR]:'#c9a86a',[WH]:'#b3a6bf','#b3a6bf':'#7d6f92',[ELIXIR]:'#b9791c'});
// a mastered weapon's glow: a soft halo along it, then glints that come and go
function inkAura(c,p,col,w=24){c.save();c.lineCap=c.lineJoin='round';c.strokeStyle=col;for(let i=0;i<(FINE?8:3);i++){c.globalAlpha=FINE?.035+i*.012:.1+i*.05;c.lineWidth=w*1.250*(1-i/(FINE?9:3.500));c.beginPath();p.forEach(q=>c.lineTo(...q));c.stroke()}c.restore()}
function inkGlint(c,[x,y],r,t,ph){const s=r*Math.max(0,Math.sin(t*2.6+ph))**2;if(s<.4)return;c.save();c.fillStyle='#fff';c.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,q=i%2?s*.22:s;c.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}c.fill();c.restore()}
function texture(c,col,w,s,wd,nm,seed,drops){
  const n=s.length-1,z=seed%31,line=(o,a,b,lw)=>{c.lineWidth=lw;c.beginPath();for(let i=Math.round(a*n);i<=Math.round(b*n);i++)c.lineTo(s[i][0]+nm[i][0]*wd[i]*o,s[i][1]+nm[i][1]*wd[i]*o);c.stroke()};
  let len=0;for(let i=1;i<=n;i++)len+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);
  c.save();c.lineCap='round';c.lineJoin='round';
  if(ST=='B'){c.strokeStyle=GAP;for(let i=0,N=Math.round(w/2.6);i<N;i++){const e=rnd(z+i*3.1),a=.12+e*.6;c.globalAlpha=.55+.4*rnd(z+i);line((i+.5)/N-.5+(e-.5)*.06,a,Math.min(1,a+.22+rnd(z+i*7)*.6),.5+rnd(z+i*5)*1.25)}}
  if(ST=='C'){c.strokeStyle=DK[col];c.globalAlpha=.75;line(.47,0,1,1.5);line(-.47,0,1,1.5);c.globalAlpha=.3;line(.3,.05,.9,w*.22);c.fillStyle=DK[col];for(let i=0;i<Math.min(5,len/16);i++){const k=Math.round((.15+.75*rnd(z+i*2.3))*n),o=(rnd(z+i*4.1)-.5)*.5,R=w*(.14+.16*rnd(z+i));c.globalAlpha=.24;c.beginPath();c.arc(s[k][0]+nm[k][0]*wd[k]*o,s[k][1]+nm[k][1]*wd[k]*o,Math.min(R,wd[k]*(.5-Math.abs(o))),0,TAU);c.fill()}
    c.strokeStyle='#fff';c.globalAlpha=.32;line(-.2,.08,.8,w*.16)}
  // two or three drops thrown straight off the tail, smaller the further they fly
  if(ST=='D'&&w>9){const e=s[n],f=s[n-3],d=Math.hypot(e[0]-f[0],e[1]-f[1])||1,x=(e[0]-f[0])/d,y=(e[1]-f[1])/d,an=Math.atan2(y,x);c.fillStyle=col;if(drops)for(let i=0;i<3;i++){const g=3+i*4+rnd(z+i)*3,o=(rnd(z+i*3.3)-.5)*4,Y=e[1]+y*g+x*o;if(Y<82){c.beginPath();c.ellipse(e[0]+x*g-y*o,Y,2.3-i*.6,1.2-i*.3,an,0,TAU);c.fill()}}
    c.strokeStyle=GAP;c.globalAlpha=.7;line(.12,.62,.97,1);line(-.16,.74,.98,.8)}
  if(ST=='E')for(let i=0,N=Math.max(4,Math.round(w/1.9));i<N;i++){const e=rnd(z+i*2.9);c.strokeStyle=e<.22?DK[col]:col;c.globalAlpha=.85+.15*e;line((i+.5)/N-.5,rnd(z+i*5.3)*.07,1-rnd(z+i*4.7)*.2,1.05+e*.95)}
  if(ST=='F'){c.fillStyle=GAP;for(let i=0,N=Math.min(150,len*w/6);i<N;i++){const k=Math.round(rnd(z+i*1.37)*n),o=rnd(z+i*2.71)-.5,e=rnd(z+i*3.93),R=.3+e*e*e*.95,edge=Math.abs(o)*2;if(edge<.6&&e<.6)continue;c.globalAlpha=.75;c.fillRect(s[k][0]+nm[k][0]*wd[k]*o*.94,s[k][1]+nm[k][1]*wd[k]*o*.94+rnd(i)*2-1,R*1.15,R*1.15)}}
  c.restore();
}
// Death: the figure is painted off screen, then its columns run down into the floor at different speeds, so it streaks and
// pours away like wet ink. Colours stay their own on the way down and only blend once they're in the pool.
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,k)=>{a=hex(a);b=hex(b);return'#'+a.map((v,i)=>Math.round(mix(v,b[i],clamp(k))).toString(16).padStart(2,'0')).join('')};
// every colour the unit wears, weighed by how much of it there is
const inkMix=cols=>{let w=0,s=[0,0,0];cols.forEach(([h,n])=>{w+=n;hex(h).forEach((v,i)=>s[i]+=v*n)});return'#'+s.map(v=>Math.round(v/w).toString(16).padStart(2,'0')).join('')};
let OFF=null;
function meltStart(c){const M=c.getTransform(),k=Math.max(.2,Math.hypot(M.a,M.b));OFF=OFF||document.createElement('canvas');OFF.width=Math.ceil(240*k);OFF.height=Math.ceil(238*k);const o=OFF.getContext('2d');o.setTransform(k,0,0,k,120*k,140*k);return o}
// m: 0-1. reach: from the figure's top to the floor. x, rx: the pool it runs into
function meltEnd(c,m,reach,x0,rx){
  // each column is cut to end on the pool's rounded edge: a clip path here took Safari 50 ms a frame
  const M=c.getTransform(),k=Math.max(.2,Math.hypot(M.a,M.b)),H=OFF.height,st=1/k,run=Math.sin(PI*Math.min(1,m*1.100))**1.600;
  // columns sit exactly on the screen's pixels, so they needn't overlap (overlaps striped the glows)
  for(let x=-120+(((120-M.e/M.a)%st)+st)%st;x<120-st;x+=st){
    const a=.5+.5*Math.sin(x*.085+1.300),b=(.5+.5*Math.sin(x*.21+1.200*Math.sin(x*.09)))**2; // broad sags, narrow runs
    const top=-140+reach*1.060*ss(.1*(1-a),1,m)**1.250,sy=(238+reach*run*(.08+.16*a+.34*b))/H;
    const e=(x-x0)/(rx*.9),h=Math.min(H,(83+rx*.085*Math.sqrt(Math.max(0,1-e*e))-top)/sy);
    if(h>0)c.drawImage(OFF,(x+120)*k,0,st*k,h,x,top,st,h*sy)}}
// The pool. u: how big (0-1), m: the melt, v: how blended the colours are (0-1), out: 0-1 as the last spark goes out
function inkPuddle(c,x,rx,u,m,v,t,cols,T,seed,out){
  if(u<=0)return;if(SWAP)cols=cols.map(([h,w])=>[SWAP[h]||h,w]);const Y=84,R=rx*u,ry=2+rx*.118*u,MX=inkMix(cols),n=cols.length;
  const lobe=(cx,cy,w,h,f,o,q=0)=>{c.globalAlpha=o;c.fillStyle=f;c.beginPath();const p=[];for(let i=0;i<20;i++){const a=i/20*TAU,r=1+.06*Math.sin(a*3+seed+q)+.04*Math.sin(a*5+seed*2+q)+.012*Math.sin(t*5+i);p.push([cx+Math.cos(a)*w*r,cy+Math.sin(a)*h*r])}const M=i=>[(p[i%20][0]+p[(i+1)%20][0])/2,(p[i%20][1]+p[(i+1)%20][1])/2];c.moveTo(...M(19));for(let i=0;i<20;i++)c.quadraticCurveTo(...p[i],...M(i));c.fill()};
  c.save();lobe(x,Y,R*1.040,ry*1.040,blend(blend(cols[0][0],MX,v),'#2a2140',.42),1);lobe(x,Y-.3,R*.95,ry*.92,blend(cols[0][0],MX,v),1);
  // each colour pools where it ran in, then they drift round one another and blend
  c.save();c.beginPath();c.ellipse(x,Y-.3,R*.9,ry*.86,0,0,TAU);c.clip();
  for(let i=0;i<n*3;i++){const[h,w]=cols[i%n],an=i*2.400+seed+(1-(1-v)**2)*2.600,d=.12+.72*rnd(seed+i*3.7),z=.16+.075*w*(.6+.7*rnd(i*5+seed)),long=1+v*1.500;
    lobe(x+Math.cos(an)*R*d,Y+Math.sin(an)*ry*d,R*z*long,ry*z*1.500/long,blend(h,MX,v*.88),.95-.3*v,i)}
  c.restore();
  c.lineCap='round';c.strokeStyle='#fff';c.globalAlpha=.5*u;c.lineWidth=1.300;c.beginPath();c.ellipse(x-R*.1,Y,R*.78,ry*.7,0,PI*1.120,PI*1.500);c.stroke();
  if(m>0&&m<1)for(let i=0;i<2;i++){const r=(t*1.300+i*.5)%1;c.globalAlpha=.4*(1-r);c.lineWidth=1;c.beginPath();c.ellipse(x,Y,R*.85*r,ry*.85*r,0,0,TAU);c.stroke()}
  for(let i=0;i<6;i++){const s=i%2?1:-1,q=1.120+.2*rnd(i*3+seed);c.fillStyle=blend(cols[i%n][0],MX,v);c.globalAlpha=ss(.4,.8,u);c.beginPath();c.ellipse(x+s*R*q,Y+(rnd(i+seed)-.4)*6,(1.200+rnd(i*5+seed)*2.200)*u,(.7+rnd(i*5+seed)*.7)*u,0,0,TAU);c.fill()}
  // the face's glow sinks in last, then goes out
  const g=ss(.6,.95,m)*(1-out);if(g>0){c.translate(x,Y);c.scale(1,.24);const z=c.createRadialGradient(0,0,0,0,0,26);z.addColorStop(0,T);z.addColorStop(1,T+'00');c.globalAlpha=g;c.fillStyle=z;c.beginPath();c.arc(0,0,26,0,TAU);c.fill();c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,3.200*g,0,TAU);c.fill()}
  c.restore()}
// Drops running off the figure as it goes
function inkDrips(c,x,w,m,t,cols,top=-30){if(m<=0||m>.85)return;for(let i=0;i<9;i++){const f=(t*1.500+rnd(i*3.3))%1,X=x+(rnd(i*7.1)-.5)*w,y0=mix(top,70,clamp(m*1.300));if(y0>78)continue;c.globalAlpha=ss(0,.12,m);c.fillStyle=cols[i%cols.length];c.beginPath();c.ellipse(X,mix(y0,83,f*f),1.200,1.700+f*1.800,0,0,TAU);c.fill()}c.globalAlpha=1}
function brush(c,col,w,P,seed,prof='s'){
  if(SWAP&&SWAP[col])col=SWAP[col];
  if(ST=='D'&&prof=='c'){const e=P[P.length-1],f=P[P.length-2];P=[...P.slice(0,-1),[e[0]+(e[0]-f[0])*.4,Math.min(80,e[1]+(e[1]-f[1])*.4)]]}
  const s=spline(P),n=s.length-1,l=[],r=[],wd=[],nm=[],tex=ST!='A'&&col!=GAP&&w>4&&FINE;
  s.forEach((q,i)=>{const u=i/n,a=s[Math.max(0,i-1)],b=s[Math.min(n,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,
    W=w*(ST=='D'&&w<40&&col!=GAP&&prof!='b'&&prof!='t'?(prof=='c'?(u<.55?1:1-((u-.55)/.45)**2*.9)*(.75+.5*Math.sin(PI*clamp(u*1.3))):.5+.75*Math.sin(PI*clamp(u*.9+.04))**1.5):1)*(prof=='r'?1:prof=='d'?Math.sqrt(Math.max(0,1-(2*u-1)**2)):prof=='s'?Math.min(1,.35+u*5)*(1-u**3*.92):prof=='c'?(.62+.5*u)*Math.min(1,.5+u*6):prof=='a'?(.84+.16*Math.cos((u-.1)*5))*Math.min(1,.7+u*4):prof=='k'?Math.min(1,.08+u*3)*(1-u**1.8*.97):prof=='t'?Math.min(1,.8+u)*(1-u**2.2*.97):prof=='b'?Math.min(1,.7+u*2)*(u<.72?1:1-((u-.72)/.28)**1.5*.98):prof=='o'?.55+.45*Math.sin(u*PI*1.1+.5):Math.sin(PI*Math.min(1,u*.9+.1))**.6),
    j=(rnd(seed+i*1.7)-.5)*Math.min(w*.07,1)*(prof=='b'?.35:ST=='C'||ST=='D'?.45:ST=='F'?1.5:1),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;wd.push(W);nm.push([nx,ny]);l.push([q[0]+nx*(W/2+j),q[1]+ny*(W/2+j)]);r.push([q[0]-nx*(W/2-j),q[1]-ny*(W/2-j)])});
  c.fillStyle=ST=='E'&&tex?DK[col]:col;c.beginPath();l.concat(r.reverse()).forEach(q=>c.lineTo(...q));c.fill();if(tex)texture(c,col,w,s,wd,nm,seed,(prof=='c'||prof=='s'));
  // dry bristles leaving the stroke's tail
  if(w>6&&ST!='C'&&ST!='D'&&ST!='F'&&(prof=='s'||prof=='c')){const m=s[n],a=s[n-3],dx=m[0]-a[0],dy=m[1]-a[1];c.strokeStyle=col;c.lineWidth=Math.max(.7,w*.05);c.lineCap='round';for(let i=0;i<8;i++){const o=(i/7-.5)*w*(prof=='c'?.98:.3),d=Math.hypot(dx,dy)||1,x=a[0]-dy/d*o,y=a[1]+dx/d*o,g=.7+rnd(seed+i)*.9;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*g,y+dy*g);c.stroke()}}
}
// Below about 70 px on screen the texture can't be seen, so it isn't drawn.
const inkStart=(c,style)=>{SWAP=null;ST=style;const m=c.getTransform();FINE=Math.hypot(m.a,m.b)>.7};
// Team colours: the splash, and the pale and deep coat washes
const inkTeam=foe=>foe?{T:'#ff4f45',P:'#f3c0b5',Q:'#b85a6c'}:{T:'#4aa3ff',P:'#c3daf8',Q:'#5f8ad6'};

// Trying out ways to hold a weapon (ink-weapons.html). HOLD shifts the resting pose: dph the arm's angle, len how far out, sw and heavy the weapon's angle, big its size, front: over the shield.
let HOLD=null;
const held=(ph,len,sw,heavy)=>HOLD?{ph:ph+HOLD.dph,len:len+HOLD.len,sw:sw+(heavy?HOLD.heavy:HOLD.sw)}:{ph,len,sw};
const heldKeys=(k,heavy)=>{if(!HOLD)return k;const e=(A,d,d0=d)=>A.map((v,i)=>i&&i<A.length-1?v:[v[0],v[1]+(i?d:d0)]);
  // the wind-up takes the short way round to the next key
  const D=HOLD.dph,D0=k.ph[0][1]<0?(D<-1.2?D+TAU:D):(D>1.5?D-TAU:D);return{ph:e(k.ph,D,D0),len:e(k.len,HOLD.len),sw:e(k.sw,heavy?HOLD.heavy:HOLD.sw)}};
const upsized=(c,H,f)=>{const k=HOLD&&HOLD.big||1;c.save();c.translate(H[0],H[1]);c.scale(k,k);c.translate(-H[0],-H[1]);f();c.restore()};
// off: a second hand on the weapon, this far along it. Its arm only reaches so far. back: the shield is slung behind.
// k: how far into a swing, when the hand slides down to the grip
const offAt=(S,b,k0=0,reach=52)=>{const G=b(HOLD.off>0?mix(HOLD.off,-9,k0):HOLD.off),d=Math.hypot(G[0]-S[0],G[1]-S[1]),k=d>reach?reach/d:1;return[S[0]+(G[0]-S[0])*k,S[1]+(G[1]-S[1])*k]};
const slung=(c,f,x=-40,y=-8)=>{c.save();c.translate(x,y);f();c.restore()};
const slide=(at,t)=>at?ss(0,.13,t)*(1-ss(.7,1.050,t)):0;
const offLen=(S,G,l)=>Math.min(l,Math.max(12,Math.hypot(G[0]-S[0],G[1]-S[1])*.56));
// The user's picks (2026-12-29), used whenever HOLD isn't set by the options page. ground: the hammer stands on the floor.
// drop: where the weapon leaves the hand in death. kn: the Skirmisher's two knives [x, y, angle, angle of the stab: point down, it stabs downward].
const PICK={inkT5:{dph:-1.7,len:3,sw:.6,heavy:.75,front:1},inkBulwark:{dph:-.26,len:13,sw:2.19,heavy:2.39,front:1,back:1,off:-9,ground:1},
  inkSquire:{dph:.12,len:12,sw:-.8,heavy:-.35,front:1},inkKnight:{dph:.12,len:12,sw:-.8,heavy:-.35,front:1},
  inkStriker:{dph:-.38,len:6,sw:-.35,heavy:-.15,off:-9,drop:[15.5,-1,.6]},inkBerserker:{dph:-.75,len:5,sw:.58,heavy:.62,off:24,drop:[-3,12,1.37]},
  inkSkirmisher:{dph:0,len:0,sw:0,heavy:0,kn:[[21,-15,2.75,2.8],[0,0,1.8]],drop:[55,-17,2.75]},
  // halfway between the options Level and Point up
  inkLancer:{l:{H:[29,0],sw:1.2,gr:35,h2:0}}};
const usePicks=()=>{for(const g of GUARDS){const h=PICK[g.id.replace(/M$/,'')];if(!h)continue;const d=g.draw;g.draw=(...q)=>{const was=HOLD;HOLD=was||h;try{d(...q)}finally{HOLD=was}}}};
// a second hand lets go in death and hangs
const letGo=(G,P,dd)=>{const k=dd?ss(.02,.3,dd):0;return[mix(G[0],P[0],k),mix(G[1],P[1],k)]};

// Faces for the ink units. F maps face space (centre 0,0, looking right, about 30 wide) onto the head; s is its scale.
DK['#f6cfae']='#b9705a';DK['#f7ead8']='#a58fb0';
function inkHead(c,B,F,s,o){if(isDark(o.V))return inkDark(c,B,F,s,o);
  const{V,hair:H,fringe,T,shut,fierce=0,m=0}=o;
  const side=V=='C',SK=V=='D'?'#f7ead8':'#f6cfae',INK='#2a2140',al=1-ss(0,.4,m);
  const E=(x,y,rx,ry,col,o=1)=>{c.globalAlpha=al*o;c.fillStyle=col;c.beginPath();c.ellipse(...F(x,y),rx*s,ry*s,0,0,TAU);c.fill();c.globalAlpha=1};
  const L=(p,w,col=INK,o=1)=>{const q=p.map(z=>F(...z));c.globalAlpha=al*o;c.strokeStyle=col;c.lineWidth=w*s;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(...q[0]);if(q.length==3)c.quadraticCurveTo(q[1][0]*2-(q[0][0]+q[2][0])/2,q[1][1]*2-(q[0][1]+q[2][1])/2,...q[2]);else q.slice(1).forEach(z=>c.lineTo(...z));c.stroke();c.globalAlpha=1};
  if(H){B(H,17,[F(-3,-16),F(-13,-3),F(-12,14)],22,'m');B(SK,9,[F(-1,10),F(-2,23)],21,'a')}
  if(m)B(SK,20,[F(-8,2),F(2,4),F(11,3)],23,'m');
  if(al>0){
    const O=(side?[[-12,-10],[-2,-21],[11,-19],[15.500,-8],[14,-2],[20.500,4.500],[14,6.500],[16.500,10.500],[13,12.500],[12.500,18.500],[3,19],[-9,9]]:[[-13,-10],[-3,-21],[12,-19],[17,-6],[16.500,5],[13,14],[6,19.500],[-3,17],[-11,8]]).map(z=>F(...z)),n=O.length,mid=(i)=>[(O[i%n][0]+O[(i+1)%n][0])/2,(O[i%n][1]+O[(i+1)%n][1])/2];
    c.save();c.globalAlpha=al;c.beginPath();c.moveTo(...mid(n-1));for(let i=0;i<n;i++)c.quadraticCurveTo(...O[i],...mid(i));c.closePath();c.fillStyle=SK;c.fill();c.lineWidth=1.5*s;c.strokeStyle=DK[SK];c.globalAlpha=al*.8;c.stroke();c.clip();
    // washes: shade at the jaw and under the hair, light on the cheek
    E(-10,7,9,13,DK[SK],.26);E(2,-13,18,8,DK[SK],.3);if(FINE){E(-7,12,6,6,DK[SK],.16);E(8,5,6,4.5,'#fff',.2)}
    if(V!='D'&&V!='F'){E(0,7.500,3.6,2.4,'#e5654f',.32);if(!side)E(14,7,2.6,2.2,'#e5654f',.32)}
    if(V=='E'){const p=F(2,-12),q=F(0,10),g=c.createLinearGradient(...p,...q);g.addColorStop(0,'rgba(42,33,64,.95)');g.addColorStop(.55,'rgba(42,33,64,.85)');g.addColorStop(1,'rgba(42,33,64,0)');c.globalAlpha=al;c.fillStyle=g;c.beginPath();c.arc(...F(2,-2),30*s,0,TAU);c.fill()}
    if(V=='G'){L([[-7,5],[4.500,7.500]],3,T,.9);L([[10.5,7.500],[18,5.500]],3,T,.9)}
    c.restore();
    const f=fierce*1.8,X=side?[9]:[2,11];
    if(V!='F')for(const x of X){const far=!side&&x>8?.82:1,i=x<8||side?1:-1,y=side?-1:1;
      const brow=(h,w,col)=>L([[x-3.4*far,y-h+(i<0?f:-f*.2)],[x,y-h-1.2+f*.35],[x+3.400*far,y-h+(i<0?-f*.2:f)]],w,col);
      if(shut){L([[x-2.8*far,y],[x,y+1.8],[x+2.8*far,y]],1.5,V=='E'?T:INK);continue}
      if(V=='A'){E(x,y,1.75*far,2.400,INK);E(x+.5,y-.9,.6,.7,'#fff');brow(6,1.1,DK[H]||INK)}
      else if(V=='D'){L([[x-3.6*far,y+.5],[x,y-.9],[x+3.6*far,y-.6]],1.500);E(x+.5,y+.6,1.5*far,1.500,INK);brow(6.500,.9)}
      else if(V=='E')E(x,y-.4,1.9*far,2.4,T);
      else{ // a painted eye: white, iris in the team colour, lid and lash
        E(x+.2,y,2.900*far,3.300,'#fffaf2');E(x+.7,y+.2,2*far,2.9,DK[T]);E(x+.7,y+1,1.4*far,1.7,T);E(x+.6,y-.2,.95*far,1.4,INK);E(x+1.400,y-1.2,.75,.8,'#fff');
        L([[x-3.500*far,y-1.4],[x,y-3.9],[x+3.1*far,y-1.900]],1.600);if(H)i>0?L([[x-3.300,y-1.5],[x-4.900,y-2.500]],1.1):L([[x+2.700,y-2],[x+3.900,y-3]],1);brow(7,1.500,DK[H]||INK)}
    }
    // nose and mouth
    const lip='#a8433f';
    if(side)L([[14,11],[11.500,11.900],[9,10.600]],1.300,lip);
    else if(V=='D'){L([[8.600,2],[9.600,5.800],[7.800,6.300]],.9,DK['#f6cfae']);E(7.1,11,1.900,1.200,'#c4423c')}
    else if(V!='F'&&V!='H'){if(V!='A')L([[8.600,4.500],[9.800,6.4],[8.2,6.900]],1,DK[SK]);fierce>.5?L([[5,11.800],[10,11.4]],1.300,lip):L([[4.600,10.800],[7.4,12.6],[10.2,10.800]],1.300,lip)}
  }
  if(V=='H'){B(T,17,[F(-13,7),F(3,13),F(16,8)],37,'m');B(T,9,[F(-10,14),F(3,18),F(12,15)],39,'m');B(T,7,[F(-13,9),F(-19,18),F(-24,27)],38,'t')}
  if(!H)return;
  // hair over the face: a cap swept over the crown, then the fringe
  B(H,13,[F(-15,3),F(-14,-11),F(-2,-20),F(13,-13)],24,'m');
  if(fringe=='round')B(H,10,[F(-11,-9),F(3,-12.500),F(16,-8)],25,'m');
  if(fringe=='side'){B(H,10,[F(-9,-17),F(4,-13),F(14,-6)],25,'m');B(H,6.500,[F(-9,-8),F(-10,6),F(-13,24)],26,'t')}
  if(fringe=='back'){B(H,8,[F(12,-15),F(0,-14),F(-12,-3)],25,'m');E(-7,3,3,4,SK);L([[-7.5,1],[-6,2.500],[-7.200,5]],1,DK[SK])}
  if(fringe=='blunt'){B(H,14,[F(-14,-10),F(0,-11.500),F(16,-10)],25,'m');B(H,8,[F(-10,-9),F(-10.500,6),F(-10,20)],26,'a')}
  if(fringe=='low'){B(H,13,[F(-12,-8),F(3,-10),F(17,-6)],25,'m');B(H,7,[F(-10,-6),F(-12,8),F(-9,22)],26,'t')}
  if(fringe=='part'){B(H,9,[F(4,-19),F(-5,-11),F(-11,6)],25,'m');B(H,7,[F(4,-19),F(12,-13),F(16,-1)],26,'m')}
}
const FRINGE={A:'round',B:'side',C:'back',D:'blunt',E:'low',F:'part',G:'back',H:'side'};

// The dark face, eight ways, and the hoods that go with it (no hair). F maps face space as in inkface.js.
const isDark=V=>V>'0'&&V<='8';
function inkDark(c,B,F,s,{V,T,shut,fierce=0,m=0,hood:H,t=0,lag=0}){
  const N='#2a2140',al=1,big=1+fierce*.14,sy=shut?.18:1;
  if(H){
    if(H.veil)B(H.back,19,[F(-3,-17),F(-14,-2),F(-17+lag*.4,14),F(-21+lag+Math.sin(t*2.6)*1.500,33)],22,'c');
    else{B(H.back,15,[F(-2,-20),F(-17,-20+lag*.2),F(-33+lag*.8,-9+Math.sin(t*2.6)*1.200)],21,'t');B(H.back,19,[F(0,-17),F(-14,-3),F(-9,19)],22,'m')}
    B(N,27,[F(1,-14),F(2,0),F(2,15)],23,'m')}
  if(al>0){
    c.save();c.fillStyle=c.strokeStyle=T;c.lineCap=c.lineJoin='round';
    const E=(x,y,rx,ry,col=T,o=1)=>{c.globalAlpha=al*o;c.fillStyle=col;c.beginPath();c.ellipse(...F(x,y),rx*s*big,ry*s*big*sy,0,0,TAU);c.fill()};
    const P=(p,o=1)=>{c.globalAlpha=al*o;c.fillStyle=T;c.beginPath();p.forEach(([x,y])=>c.lineTo(...F(x,1+(y-1)*sy*big)));c.closePath();c.fill()};
    const glow=(x,y,r,o)=>{if(shut)o*=.6;const q=F(x,y),g=c.createRadialGradient(...q,0,...q,r*s);g.addColorStop(0,T);g.addColorStop(1,T+'00');c.globalAlpha=al*o;c.fillStyle=g;c.beginPath();c.arc(...q,r*s,0,TAU);c.fill()};
    if(V=='1')E(5,1,3.200,3.200);
    if(V=='2'){E(2,1,2.300,3);E(10,1,1.900,2.800)}
    if(V=='3'){P([[-2.500,-2.500],[5,1.200],[3.500,3],[-.500,2]]);P([[13.500,-2],[8.300,1.200],[9.400,3],[12.500,1.900]])}
    if(V=='4'){P([[-7,.6],[3,-1],[14,.4],[14,1.600],[3,3],[-7,1.400]]);if(!shut)E(5,1,3.200,.7,'#fffaf2',.85)}
    if(V=='5'){glow(4,2,13,.85);E(4,2,1.700,1.700,'#fffaf2',.95)}
    if(V=='7'){c.globalAlpha=al;c.lineWidth=1.600*s;c.beginPath();const p=(...q)=>q.flatMap(z=>F(...z));c.moveTo(...F(4,-13));c.quadraticCurveTo(...p([9,-9],[8.500,-3]));c.quadraticCurveTo(...p([10,0],[12.200,2.600]));c.quadraticCurveTo(...p([12,4.200],[9.500,4.300]));c.quadraticCurveTo(...p([11.600,6.200],[9.300,7.800]));c.quadraticCurveTo(...p([11,10],[8.500,12]));c.quadraticCurveTo(...p([6,14.500],[1,14]));c.stroke();E(3.500,-.5,2.100,2.300)}
    if(V=='8'){const w=Math.sin(t*7)*1.300,W=(y0,x,y,y1,o)=>{c.globalAlpha=al*o;c.fillStyle=T;c.beginPath();c.moveTo(...F(7.500,y0));c.quadraticCurveTo(...F(0,y0-1.500),...F(x,y));c.quadraticCurveTo(...F(1,y1),...F(7.500,y1));c.fill()};if(!shut){W(-1.900,-11,-7+w,1,.6);W(1,-8,3.500-w,3.900,.45)}E(7.500,1,3,3);if(!shut)E(8.100,.5,1.200,1.200,'#fffaf2',.9)}
    c.restore();c.globalAlpha=1;
  }
  if(!H)return;
  // the hood's edge wraps the face: over the crown, down behind, under the chin
  B(H.rim,6.500,[F(11,-19),F(18,-5),F(16,8),F(8,18)],27,'m');B(H.rim,9,[F(-10,13),F(1,20),F(12,13)],24,'m');B(H.rim,12,[F(17,-13),F(8,-20),F(-6,-18),F(-12,-3),F(-9,15)],25,'m');
  if(H.trim&&m<.25)B(H.trim,3*(1-m*4),[F(14,-9),F(7,-14),F(-2,-12),F(-6,-1),F(-3,12)],26,'m');
}

// Ink, second version: a jointed sword arm with a hand, a real blade, a pointed helm and boots. ink.js is the first version, kept as it was.
{// The sword arm turns about the shoulder. ph: which way the hand is from it (0 down, minus is back and over the top), len: how far, sw: the blade's angle.
const SH=[-12,-31],armAt=(anim,t)=>{const p=pose(anim,t),at=anim=='attack',g=p.cr;
  const K=at&&heldKeys({ph:[[0,-5.13],[.3,-2.5],[.43,-4.78],[.6,-4.95],[1.1,-5.13]],len:[[0,31],[.3,36],[.43,43],[.6,42],[1.1,31]],sw:[[0,.95],[.3,-1.55],[.43,1.62],[.6,1.8],[1.1,.95]]}),r=held(-5.13,31,.95);
  const ph=at?keys(t,K.ph):r.ph+.12*g+Math.sin(t*2.6)*.03;
  const len=at?keys(t,K.len):r.len+3*g;
  const sw=at?keys(t,K.sw):r.sw+.25*g+Math.sin(t*2.6)*.04;
  return{x:Math.sin(ph)*len,y:Math.cos(ph)*len,sw}};
for(const V of [...'ABCDEFT',...[...'ABCDEF12345678'].map(f=>'T'+f),'T5M'])GUARDS.push({id:'ink'+V,draw(c,anim,t,foe){
  inkStart(c,V[0]=='T'?'C':V);const{P:CP,Q:CQ}=inkTeam(foe);
  const I='#f4ead9',G='#b9aac4',T=foe?'#ff4f45':'#4aa3ff',KI=V[0]=='T'?CP:I,KG=V[0]=='T'?CQ:G,p=pose(anim,t),mst=V[2]=='M',k=p.k,dd=anim=='death'?t:0,m=0,mm=clamp((dd-.8)/1.350),ks=bounce((dd-.2)/.5),kw=ss(.1,.55,dd)**1.5,sd=Math.floor(t*6)%4*31;
  const q=pose(anim,t-.09),lag=(q.dx-p.dx)*1.2-(q.lean-p.lean)*50,w=Math.sin(t*2.6)*4;
  if(mst)SWAP=GILD;c.fillStyle=INK_FLOOR.shadow?`rgba(8,4,20,.32)`:'transparent';c.beginPath();c.ellipse(p.dx*.6,85,44,6,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,4,62,ss(.6,1.900,dd),mm,ss(1.500,2.950,dd),t,[[KI,3],[KG,2.200],[I,2.500],[T,2],[G,1.500],['#2a2140',.4]],T,3,ss(2.400,2.850,dd));
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(p.dx,0);
  const b=p.y+p.cr*9+ss(.3,.9,dd)*15,X=y=>(60-y)*Math.sin(p.lean)*.8,a=(x,y)=>[x+X(y),y+b*clamp((80-y)/70)];
  const B=(col,wd,P,s,pr)=>brush(c,col,wd,P,s+sd,pr);
  // Paladin: a white cape with a gold hem
  if(mst){const u=w*1.200+lag*1.100,hem=[a(-80+u,56),a(-62+u,68),a(-34+u*.8,72)];B('#b3a6bf',30,[a(-10,-39),a(-31+lag*.2,-4),a(-50+u*.5,32),a(-66+u,60)],60,'c');B(WH,34,[a(-8,-39),a(-26+lag*.2,-2),a(-41+u*.5,34),a(-53+u,66)],61,'c');B('#ecb64f',5,hem,62,'a')}
  const shield=()=>{
  // shield: one brushed circle with a wash of colour
  const up=anim=='guard'?keys(t,[[0,0],[.12,-.15],[.3,1.120],[.42,1],[1.050,1],[1.500,0]]):0,cx=30+p.sh*12+X(-2)+ks*14+up*10,cy=mix(b-p.sh*8,79,ks)-up*14,R=30+p.sh*2+up*3,fy=1-.76*ks;
  const ga=c.globalAlpha;c.globalAlpha=.92*Math.max(0,1-m*3);c.fillStyle='#2a2140';c.beginPath();c.ellipse(cx,cy,R*.86,R*fy,0,0,TAU);c.fill();c.globalAlpha=ga;ks>.5?brush(c,T,R*1.7*fy,[[cx-R*.74,cy],[cx,cy],[cx+R*.74,cy]],27,'d'):brush(c,T,R*1.5,[[cx+3,cy-R*.86*fy],[cx,cy],[cx-3,cy+R*.86*fy]],27,'d');
  const C=[];for(let i=0;i<=9;i++){const an=-2.2+i/9*TAU*.955,rr=R+i*.35;C.push([cx+Math.cos(an)*rr*.88,cy+Math.sin(an)*rr*fy])}B(I,10-ks*4.500,C,25,'o');
  B(I,6-ks*2.500,[[cx-9,cy+8*fy],[cx,cy-9*fy],[cx+9,cy+8*fy]],26,'m');
  };if(HOLD&&HOLD.back)slung(c,shield,-50,-6);
  // legs, coat
  B(G,11,[a(-8,30),a(-22,54),[-28-p.r*4,83]],5,'m');B(I,12,[a(8,30),a(22,54),[20+p.r*5,83]],6,'m');
  B(I,11,[[12+p.r*5,79],[22+p.r*5,79],[37+p.r*5,83]],8,'t');B(G,11,[[-36-p.r*4,79],[-26-p.r*4,79],[-11-p.r*4,83]],9,'t');
  // a long coat: three wide pulls of the brush, flaring at the hem
  B(KG,26,[a(-10,-36),a(-17,0),a(-27+w*.4+lag*.3,40),a(-42+w+lag*.6,66)],11,'c');
  B(KI,30,[a(4,-38),a(1,-2),a(-3,36),a(-8+w*.5+lag*.3,62)],12,'c');B(KI,20,[a(10,-20),a(14,14),a(24+w*.3,50)],13,'c');
  B('#2a2140',2.6,[a(2,4),a(0,34),a(-2+w*.4,60)],10,'s');
  B(T,8,[a(-22,2),a(0,7),a(22,1)],14,'m');
  B(T,9,[a(5,-36),a(8+lag*.15+w*.2,-22),a(4+lag*.35+w*.5,-7)],3,'c');B(T,10,[a(-14,-41),a(0,-36),a(17,-40)],4,'m');
  // head: helm in two sweeps, horsetail, one eye
  const h=(x,y)=>a(x+4,y);
  B(T,10,[h(1,-90),[-24+lag*.7+X(-80),-98+b],[-44+lag+w*.6,-78+b],[-46+lag*1.3+w,-50+b]],18,'s');
  B('#2a2140',24,[h(-6,-52),h(4,-50),h(14,-51)],19,'m');
  if(V[1])inkHead(c,B,(x,y)=>h(x*.86+2,y*.86-49),.86,{V:V[1],t,T,shut:k>.1||anim=='idle'&&t%3.1>2.98,fierce:anim=='attack'||anim=='guard'?1:0,m});
  // pointed helm: two pulls down from the tip, a brim, a nose guard
  B(G,19,[h(-13,-43),h(-11,-62),h(-6,-80),h(4,-101)],20,'t');B(I,25,[h(9,-60),h(8,-74),h(6,-88),h(4,-102)],21,'t');
  B(I,7,[h(-23,-60),h(2,-63),h(28,-57)],22,'m');B(I,5,[h(16,-61),h(17,-53),h(16,-44)],23,'t');
  if(m<.3&&!V[1]){c.fillStyle=T;c.beginPath();c.arc(...h(6,-53),2.8,0,TAU);c.fill()}
  if(HOLD&&HOLD.front&&!HOLD.back)shield();
  // sword arm: sleeve, blade, hand, each with a thin dark gap round it so it reads against the coat
  const N='#2a2140',M=armAt(anim,t),[S0,S1]=a(...SH),H0=mix(S0+M.x,S0-13,kw),H1=mix(S1+M.y,S1+35,kw),W0=mix(H0,-30,kw),W1=mix(H1,81,kw*kw),sw=mix(M.sw+p.lean,1.560,kw),s=Math.sin(sw),o=-Math.cos(sw),[E0,E1]=elbow(S0,S1,H0,H1,23,1);
  if(anim=='attack'&&t>.33&&t<.7){const A=[],e=Math.min(t,.425),t0=.31+Math.max(0,t-.45)*.25;for(let i=0;i<=8;i++){const z=armAt(anim,mix(t0,e,i/8));A.push([S0+z.x+Math.sin(z.sw)*62,S1+z.y-Math.cos(z.sw)*62])}c.globalAlpha=.9*(1-ss(.46,.7,t));brush(c,T,15,A.reverse(),2+sd,'k');c.globalAlpha=1}
  const bl=d=>[W0+s*d,W1+o*d],L=[[S0+3,S1-4],[mix(S0,E0,.72),mix(S1,E1,.72)],[E0,E1],[mix(E0,H0,.28),mix(E1,H1,.28)],[mix(E0,H0,.86),mix(E1,H1,.86)]];
  const bk=HOLD&&HOLD.big||1,big=()=>{c.save();c.translate(W0,W1);c.scale(bk,bk);c.translate(-W0,-W1)};
  if(mst)inkAura(c,[bl(10),bl(76)],'#ffe58a');
  if(m<.05)B(N,18.5,L,30,'a');big();if(m<.05)B(N,12.5,[bl(4),bl(30),bl(56),bl(83)],32,'b');
  B(BLADE,8.5,[bl(6),bl(30),bl(55),bl(79)],16,'b');B(mst?GP:'#b9aac4',1.8,[bl(14),bl(34),bl(60)],33,'t');if(mst){inkGlint(c,bl(66),12,t,0);inkGlint(c,bl(34),8,t,2.200)}
  B(T,5,[[W0-s*13,W1-o*13],[W0,W1],[W0+s*7,W1+o*7]],34,'m');c.restore();
  if(HOLD&&HOLD.off&&!dd){const S2=a(13,-29),G2=offAt(S2,bl,slide(anim=='attack',t)),E2=elbow(...S2,...G2,offLen(S2,G2,24),1),L2=[S2,[mix(S2[0],E2[0],.8),mix(S2[1],E2[1],.8)],E2,[mix(E2[0],G2[0],.8),mix(E2[1],G2[1],.8)]];B(N,17,L2,90,'a');B(G,12.5,L2,91,'a');for(const[r,q]of[[7.2,N],[5.6,I]]){c.fillStyle=q;c.beginPath();c.arc(...G2,r,0,TAU);c.fill()}}
  B(I,14,L,15,'a');
  const cf=[mix(E0,H0,.8),mix(E1,H1,.8)],fl=Math.hypot(H0-E0,H1-E1)||1,nx=-(H1-E1)/fl,ny=(H0-E0)/fl;B(T,4.5,[[cf[0]+nx*7,cf[1]+ny*7],cf,[cf[0]-nx*7,cf[1]-ny*7]],36,'m');
  if(m<.7){const H0_=H0,H1_=H1,z=1;c.fillStyle=N;c.beginPath();c.arc(H0_,H1_,7.2*z,0,TAU);c.fill();c.fillStyle=I;c.beginPath();for(let i=0;i<9;i++){const an=i/9*TAU,rr=(5.4+rnd(i+sd)*.7)*z;c.lineTo(H0_+Math.cos(an)*rr,H1_+Math.sin(an)*rr)}c.fill()}
  big();B(T,6,[[W0+s*9-o*12*(1-.6*kw),W1+o*9+s*12*(1-.6*kw)],[W0+s*8,W1+o*8],[W0+s*9+o*12*(1-.6*kw),W1+o*9-s*12*(1-.6*kw)]],17,'m');c.restore();
  if(!(HOLD&&HOLD.front))shield();
  c.restore();if(mm){meltEnd(real,mm,186,4,62);inkDrips(real,0,60,mm,t,[KI,T,I])}
}});}

// More units in ink, brush C. Same kit as the guard: pale strokes, a dark face with one lit eye, one colour of their own.
{const I='#f4ead9',G='#b9aac4',N=GAP,GOLD='#ecb64f',WOOD='#b5734c',POT='#63dba6';
const dab=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
// an arm in one stroke with a dark gap round it, a cuff and a hand
const arm=(B,c,S,E,H,sl,cuff,seed,m,M=p=>p)=>{const L=[S,[mix(S[0],E[0],.72),mix(S[1],E[1],.72)],E,[mix(E[0],H[0],.28),mix(E[1],H[1],.28)],[mix(E[0],H[0],.86),mix(E[1],H[1],.86)]];
  if(m<.05)B(N,15.5,L,seed,'a');B(sl,11.5,L,seed+1,'a');const x=mix(E[0],H[0],.8),y=mix(E[1],H[1],.8),d=Math.hypot(H[0]-E[0],H[1]-E[1])||1,nx=-(H[1]-E[1])/d*5.5,ny=(H[0]-E[0])/d*5.5;B(cuff,4,[[x+nx,y+ny],[x,y],[x-nx,y-ny]],seed+2,'m');
  if(m<.7){const q=M(H),z=1-m;dab(c,...q,6.2*z,N);dab(c,...q,4.7*z,I)}};

for(const V of ['',...'ABCDEFGH12345678','5M'])GUARDS.push({id:'inkArcher'+V,draw(c,anim,t,foe){
  inkStart(c,'C');const mst=V[1]=='M';if(mst)SWAP={[WOOD]:GD,[GOLD]:CR};const{T,P,Q}=inkTeam(foe),b0=pose('idle',t),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const at=anim=='attack',vo=anim=='guard',k=anim=='death'?clamp(t/1.6):0,kn=ss(.08,.4,k),m=0,mm=anim=='death'?clamp((t-.9)/1.250):0,sd=Math.floor(t*6)%4*31;
  // draw: how far the string is pulled. loose: seconds since the arrow left. aim: angle of the shot
  const loose=at?t-.46:vo?t-.72:k?t-.3:-1,pull=at?keys(t,[[0,.3],[.32,1],[.45,1],[.47,0],[.75,0],[1.1,.3]]):vo?keys(t,[[0,.3],[.45,1],[.71,1],[.73,0],[1.1,0],[1.5,.3]]):k?keys(t,[[0,.3],[.25,.7],[.3,0],[2,0]]):.3+.04*Math.sin(t*2.6);
  const aim=(at?keys(t,[[0,.14],[.3,0],[.6,-.03],[1.1,.14]]):vo?keys(t,[[0,.14],[.4,-.85],[.8,-.92],[1.5,.14]]):.14+.02*Math.sin(t*2.6))+kn*1.05;
  const kick=loose>0?Math.exp(-loose*9)*4:0,lean=(at?-.05*pull:vo?-.2*ss(0,.4,t)*(1-ss(.85,1.4,t)):.02*Math.sin(t*2.6))+kn*.34,dx=-kick-(at?pull*2:0)-kn*4,y=k?0:Math.sin(t*2.6)*1.2,w=Math.sin(t*2.6)*3,lag=kick*2;
  c.fillStyle=INK_FLOOR.shadow?'rgba(8,4,20,.32)':'transparent';c.beginPath();c.ellipse(dx*.5,85,36,5.5,0,0,TAU);c.fill();if(k)inkPuddle(c,4,58,ss(.8,2.050,t),mm,ss(1.500,2.950,t),t,[[P,3],[Q,2.500],[I,2],[WOOD,1.500],[T,1.600],[G,1]],T,7,ss(2.400,2.850,t));
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(dx,0);
  const b=y+kn*32,X=yy=>(60-yy)*Math.sin(lean)*.8,a=(x,yy)=>[x+X(yy),yy+b*clamp((80-yy)/60)],B=(col,wd,p,s,pr)=>brush(c,col,wd,p.map(q=>[...q]),s+sd,pr);
  // Sharpshooter: a deep cloak with a gold hem
  if(mst){const u=w*.9+lag*2-kick,Z=kn*8;B('#2b4a94'==DK[Q]?'#3f66b8':'#94405a',28,[a(-6,-40),a(-19,-6),a(-27+u*.5,28),[a(-34+u,58)[0]-Z,Math.min(80,a(0,58)[1])]],80,'c');B(GP,4.500,[[a(-49+u,54)[0]-Z,Math.min(79,a(0,55)[1])],[a(-34+u,60)[0]-Z,Math.min(81,a(0,60)[1])],[a(-20+u*.8,58)[0]-Z,Math.min(81,a(0,59)[1])]],81,'a')}
  // quiver
  [[-24,-52,T],[-19,-57,I],[-14,-53,T]].forEach(([x,yy,f],i)=>B(f,5.5,[a(x+5,yy+14),a(x,yy)],50+i,'m'));B(WOOD,14,[a(-12,-38),a(-19,-16),a(-26,6)],53,'m');B(GOLD,4,[a(-21,-33),a(-7,-28)],54,'m');
  // long legs, tall boots
  const h1=a(-5,24),h2=a(6,24),k1=[mix(-13,-12,kn),mix(54,79,kn)],k2=[mix(13,27,kn),mix(54,55,kn)],f1=[mix(-17,-36,kn),mix(79,80,kn)],f2=[mix(16,23,kn),79];
  B(G,9,[h1,k1,f1],5,'a');B(I,10,[h2,k2,f2],6,'a');B(WOOD,10,[[mix(k1[0],f1[0],.35),mix(k1[1],f1[1],.35)],f1],7,'a');B(WOOD,11,[[mix(k2[0],f2[0],.3),mix(k2[1],f2[1],.3)],f2],8,'a');
  B(WOOD,9,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(WOOD,9,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+17,83]],10,'t');
  // tunic and a narrow skirt
  B(Q,17,[a(-7,-34),a(-8,-6),a(-11,16),a(-14+w*.3,38)],11,'c');B(P,21,[a(4,-36),a(3,-6),a(4,16),a(5+w*.3,39)],12,'c');B(N,2,[a(-3,14),a(-4+w*.2,36)],13,'t');B(T,7,[a(-15,4),a(0,8),a(15,3)],14,'m');
  // wolf-pelt mantle: short tapering tufts
  [[-20,-24,-27,-12],[-12,-26,-15,-10],[-3,-27,-3,-10],[7,-27,9,-11],[15,-27,21,-15]].forEach(([x,yy,X2,Y2],i)=>B(i%2?I:G,11,[a(x*.75,-41),a(x,yy),a(X2+w*.2,Y2)],16+i,'t'));
  const D=[Math.cos(aim+lean),Math.sin(aim+lean)],S=a(6,-32),bh=[S[0]+D[0]*36,S[1]+D[1]*36],pt=(f,s)=>[bh[0]+D[0]*f-D[1]*s,bh[1]+D[1]*f+D[0]*s];
  const S2=a(-9,-32),twang=loose>0&&loose<.4?Math.sin(loose*70)*3*Math.exp(-loose*9):0,nock=pt(-12-pull*25+twang,0),free=loose>0&&(at?t<.85:vo?t<1.15:1);
  // head
  const h=(x,yy)=>a(x+3+kn*5,yy+kn*3);
  if(V)inkHead(c,B,(x,yy)=>h(x+2,yy-57),1,{V:V[0],m:mm,t,lag,hood:{back:Q,rim:P,trim:T},hair:GOLD,fringe:FRINGE[V],T,shut:k>.12||anim=='idle'&&t%3.1>2.98,fierce:at||vo?pull:0,m});else{
  B(GOLD,17,[h(-9,-72),h(-17,-58),h(-15,-41)],22,'m');B(N,22,[h(-6,-55),h(4,-53),h(13,-54)],23,'m');if(m<.3&&k<.75)dab(c,...h(7,-54),2.7,T);
  B(GOLD,18,[h(-15,-58),h(-11,-71),h(2,-76),h(14,-70)],24,'m');B(GOLD,9,[h(-8,-66),h(4,-67),h(15,-65)],25,'m');B(GOLD,6.5,[h(-6,-68),h(-5,-52),h(-9+w*.4+lag*.5,-36)],26,'t');}
  if(!isDark(V)){B(GOLD,18,[h(-8+lag*.4,-98),h(-8+lag*.2,-89),h(-7,-81)],27,'d');B(T,5,[h(-14,-81),h(-7,-79),h(0,-81)],28,'m');}
  if(mst){B(N,13,[h(-8,-74),h(-17,-88),h(-32,-97+w*.3)],85,'m');B(GP,9,[h(-9,-76),h(-17,-88),h(-30,-96+w*.3)],82,'m');B(GD,1.600,[h(-8,-75),h(-17,-88),h(-28,-95+w*.3)],86,'t');dab(c,...h(-7,-76),4.200,N);dab(c,...h(-7,-76),3,POT)}
  // bow arm, then the bow, then arrow and string, then the hand that draws them
  arm(B,c,S,[mix(S[0],bh[0],.5)-D[1]*3,mix(S[1],bh[1],.5)+D[0]*3],bh,I,T,30,m);
  const bend=pull*5,bow=[pt(-13-bend,-47+bend),pt(-3-bend*.4,-36),pt(3,-17),pt(1,0),pt(3,17),pt(-3-bend*.4,36),pt(-13-bend,47-bend)];if(mst)inkAura(c,bow,'#ffe58a',20);if(m<.05)B(N,9,bow,36,'m');B(mst?GP:WOOD,mst?7:6,bow,37,'a');if(mst){inkGlint(c,bow[1],10,t,0);inkGlint(c,bow[5],8,t,2.400)}B(T,8,[pt(1.5,-7),pt(1.5,7)],38,'m');if(m<.7)dab(c,...bh,4.6*(1-m),I);
  if(m<.2){c.strokeStyle=I;c.lineWidth=1.3;c.beginPath();c.moveTo(...bow[0]);c.lineTo(...(free?pt(-13+twang,0):nock));c.lineTo(...bow[6]);c.stroke()}
  const shaft=(P0,U)=>{const q=(f,s)=>[P0[0]+U[0]*f-U[1]*s,P0[1]+U[1]*f+U[0]*s];if(mst)inkAura(c,[q(30,0),q(58,0)],POT,20);B(I,3.2,[q(0,0),q(28,0),q(52,0)],40,'a');B(T,7,[q(-2,0),q(10,0)],41,'m');c.fillStyle=mst?POT:I;c.beginPath();[q(49,-5),q(62,0),q(49,5),q(52,0)].forEach(z=>c.lineTo(...z));c.fill()};
  if(!free&&m<.3)shaft(nock,D);
  const fly=loose>0&&loose<.48&&!m;if(fly){const v=vo?210:k?170:430,A=k?-1.15:Math.atan2(D[1],D[0]),g=vo||k?190:0,x=bh[0]-10+Math.cos(A)*v*loose,yy=bh[1]+Math.sin(A)*v*loose+g*loose*loose,U=[Math.cos(A)*v,Math.sin(A)*v+2*g*loose],d=Math.hypot(...U);c.globalAlpha=1-ss(.33,.48,loose);
    const tr=[];for(let i=0;i<5;i++){const z=loose*(.15+i*.2);tr.push([bh[0]+Math.cos(A)*v*z,bh[1]+Math.sin(A)*v*z+g*z*z])}B(T,7,tr.reverse(),42,'t');shaft([x,yy],[U[0]/d,U[1]/d]);c.globalAlpha=1}
  const dh=free?pt(-34+ss(.05,.3,loose)*4,2+kn*8):nock,pe=loose>0?Math.max(pull,(k?.7:1)*(1-ss(0,.45,loose))):pull,E0=elbow(...S2,...dh,20,1),E=[mix(E0[0],S2[0]-D[0]*19,pe),mix(E0[1],S2[1]-D[1]*19+5,pe)];arm(B,c,S2,E,dh,I,T,33,m);
  c.restore();if(mm){meltEnd(real,mm,152,4,58);inkDrips(real,4,46,mm,t,[P,T,I])}
}});

for(const V of ['',...'ABCDEF12345678','5M'])GUARDS.push({id:'inkMedic'+V,draw(c,anim,t,foe){
  inkStart(c,'C');const mst=V[1]=='M',PT=mst?ELIXIR:POT,glowC=mst?'255,215,90':'99,219,166';const{T,P,Q}=inkTeam(foe),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const at=anim=='attack',me=anim=='guard',k=anim=='death'?clamp(t/1.7):0,kn=ss(.1,.4,k)*.7,dd=anim=='death'?t:0,fl=bounce((dd-.5)/.6),m=0,mm=clamp((dd-1.080)/1.050),v=ss(1.500,2.950,dd),MC=[[I,4],[G,2],[T,1.700],[Q,1.300],[WOOD,1.200],[PT,1.200]],sd=Math.floor(t*6)%4*31,g=me?keys(t,[[0,0],[.3,1.08],[.42,1],[1.05,1],[1.5,0]]):0;
  const lean=(at?keys(t,[[0,0],[.3,-.13],[.43,.2],[.6,.16],[1.1,0]]):.02*Math.sin(t*2.6))-g*.06,dx=at?keys(t,[[0,0],[.3,-6],[.43,12],[.6,10],[1.1,0]]):0,y=(k?0:Math.sin(t*2.6)*1.3)-g*3,w=Math.sin(t*2.6)*3;
  const q=at?keys(t-.09,[[0,0],[.3,-6],[.43,12],[.6,10],[1.1,0]]):0,lag=(q-dx)*.9;
  c.fillStyle=INK_FLOOR.shadow?`rgba(8,4,20,${.32*(1-mm)})`:'transparent';c.beginPath();c.ellipse(dx*.5-fl*18,85,38+fl*34,5.5,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,-10,70,ss(1.050,2.050,dd),mm,v,t,MC,T,5,ss(2.400,2.850,dd));
  // the potion on the ground: splash, shards and a spreading puddle
  const F0=[60,79],br=.26;if(k>br){const u=ss(br,br+.3,k),v=clamp((k-br)/.3);c.fillStyle=blend(PT,inkMix(MC),ss(1.500,2.950,dd)*.8);c.globalAlpha=.85;c.beginPath();for(let i=0;i<18;i++){const an=i/18*TAU,rr=1+.14*Math.sin(i*2.3);c.lineTo(F0[0]+2+Math.cos(an)*30*u*rr,83+Math.sin(an)*4.6*u*rr)}c.fill();c.globalAlpha=1;
    for(let i=0;i<9;i++){const an=-PI*(.1+.8*i/8),d=v*(16+rnd(i)*20),x=F0[0]+Math.cos(an)*d,yy=Math.min(83,F0[1]+Math.sin(an)*d*1.5+v*v*46);if(i%2)dab(c,x,yy,(1.5+rnd(i*3)*2)*(1-v*.6),PT);else poly(c,'#e3fff3',x-3,yy+1,x+1,yy-4,x+3,yy+2)}}
  // R tips her over backwards; every point goes through it, so the melt still runs straight down
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(dx,0);const cr=Math.cos(fl*1.46),sr=Math.sin(-fl*1.46),R=([x,y])=>[fl*62+x*cr-(y-83)*sr,83-fl*20+x*sr+(y-83)*cr],M=R;
  const b=y+kn*30,X=yy=>(60-yy)*Math.sin(lean)*.8,a=(x,yy)=>[x+X(yy),yy+b*clamp((80-yy)/60)],B=(col,wd,p,s,pr)=>brush(c,col,wd,p.map(R),s+sd,pr),BR=(col,wd,p,s,pr)=>brush(c,col,wd,p,s+sd,pr);
  B(G,9,[a(-8,58),[-11,79]],5,'a');B(I,9,[a(9,58),[11,79]],6,'a');B(WOOD,9,[[-17,79],[-9,79],[3,83]],9,'t');B(WOOD,9,[[5,79],[13,79],[27,83]],10,'t');
  // a bell-shaped coat and an apron
  B(Q,20,[a(-8,-34),a(-13,-4),a(-20+lag*.2,32),a(-29+w*.4+lag*.6,66)],11,'c');B(I,23,[a(4,-36),a(1,-4),a(-2+lag*.1,32),a(-6+w*.3+lag*.4,67)],12,'c');B(I,20,[a(8,-22),a(11,8),a(17,38),a(22+w*.3+lag*.2,65)],13,'c');
  const X1=mst?'#ecb64f':T;B(X1,5,[a(-40+w*.4+lag*.6,62),a(-6+w*.3+lag*.4,67),a(33+w*.3+lag*.2,62)],14,'a');B(Q,6,[a(-15,2),a(0,6),a(16,1)],15,'m');
  B(X1,6.5,[a(7,20),a(8+w*.1,40)],16,'a');B(X1,6.5,[a(-2.5,30),a(17.5,30)],17,'a');
  // hair, face, cap
  const h=(x,yy)=>a(x+3+g*-1.5,yy);
  if(!isDark(V))B(WOOD,17,[h(-10,-99),h(-10,-90),h(-9,-83)],27,'d');
  if(V)inkHead(c,BR,(x,yy)=>R(h(x+2,yy-57)),1,{V:V[0],m,t,lag,hood:{back:G,rim:I,veil:1},hair:WOOD,fringe:FRINGE[V],T,shut:k>.3||anim=='idle'&&t%3.1>2.98,fierce:at?ss(.1,.3,t)*(1-ss(.7,1,t)):0});else{
  B(WOOD,20,[h(-9,-72),h(-17,-56),h(-13,-40)],22,'m');B(N,22,[h(-6,-54),h(4,-52),h(13,-53)],23,'m');if(k<.42)dab(c,...h(7,-53),2.7,T);
  B(WOOD,17,[h(-15,-60),h(-8,-71),h(4,-74),h(17,-65)],24,'m');B(WOOD,9,[h(12,-68),h(20,-58),h(18,-44)],25,'t');B(WOOD,8,[h(-7,-64),h(-7,-50),h(-10+lag*.3,-38)],26,'t');}
  B(I,14,[h(-17,-76),h(-1,-83),h(17,-75)],28,'m');B(X1,3.4,[h(0,-86),h(0,-76)],29,'a');B(X1,3.4,[h(-5,-81),h(5,-81)],30,'a');
  // Lifebringer: a halo
  if(mst){const C=[],y0=-101+Math.sin(t*2.6)*1.500;for(let i=0;i<=12;i++){const e=i/12*TAU;C.push(h(Math.cos(e)*19,y0+Math.sin(e)*5))}inkAura(c,C.map(R),'#ffe58a',16);B(N,7,C,83,'a');B(GP,4.500,C,84,'a')}
  // satchel, strap and the arm that carries it
  B(WOOD,4,[a(12,-34),a(-6,-8),a(-27,12)],31,'a');const sx=lag*.5+w*.3;B(N,26,[a(-31+sx,11),a(-31+sx,33)],32,'a');B(WOOD,22,[a(-31+sx,13),a(-31+sx,31)],33,'a');B(I,3.4,[a(-31+sx,17),a(-31+sx,28)],34,'a');B(I,3.4,[a(-36+sx,22.5),a(-26+sx,22.500)],35,'a');
  arm(B,c,a(-10,-30),a(-24,-11),a(-30+sx*.6,8),I,T,36,m,M);
  // potion arm
  const ph=at?keys(t,[[0,1.15],[.3,2.6],[.43,1.35],[.6,1.05],[1.1,1.15]]):1.15+g*1.4+Math.sin(t*2.6)*.03-kn*.7,len=at?keys(t,[[0,30],[.3,38],[.43,43],[.6,42],[1.1,30]]):30+g*10,tilt=at?keys(t,[[0,.1],[.3,-.7],[.43,1.5],[.6,1.7],[1.1,.1]]):.1+g*.1+Math.sin(t*2.6)*.05;
  const S=a(9,-30),H=[S[0]+Math.sin(ph)*len,S[1]+Math.cos(ph)*len],E=elbow(...S,...H,22,1);
  const flask=(x,yy,an)=>{const U=[Math.sin(an),-Math.cos(an)],z=(f,s)=>[x+U[0]*f-U[1]*s,yy+U[1]*f+U[0]*s];if(mst){inkAura(c,[z(12,0),z(14,0)],'#ffe58a',46);inkGlint(c,z(20,13),10,t,.6)}dab(c,...z(13,0),13.4,N);B(N,11,[z(18,0),z(33,0)],44,'a');B(PT,23,[z(2.500,0),z(13,0),z(23.500,0)],45,'d');B(I,6.5,[z(22,0),z(30,0)],46,'a');B(WOOD,6.5,[z(29,0),z(34,0)],47,'a');dab(c,...z(16,-5),2,'#e9fff5')};
  if(me&&g>0){const z=c.createRadialGradient(H[0],H[1]-12,3,H[0],H[1]-12,46);z.addColorStop(0,`rgba(${glowC},${clamp(.55*g)})`);z.addColorStop(1,`rgba(${glowC},0)`);c.fillStyle=z;c.fillRect(H[0]-48,H[1]-60,96,96)}
  if(!k||k<.06)flask(...H,tilt);
  arm(B,c,S,E,H,I,T,40,m,M);
  c.restore();if(mm){meltEnd(real,mm,84,-10,70);inkDrips(real,-14,110,mm,t,[I,T,G],40);c=real}
  // potion falling, before it breaks
  if(k>=.06&&k<=br){const u=(k-.06)/(br-.06);flask(mix(37,F0[0]-2,u),mix(-14,F0[1]-6,u*u),.1+u*2.2)}
  // attack: a splash flung from the flask
  if(at&&t>.38&&t<.95){const u=(t-.38)/.57;c.globalAlpha=1-ss(.6,1,u);for(let i=0;i<11;i++){const v=30+rnd(i+4)*42,x=92+dx*.5+v*u*.9,yy=-24-rnd(i*3)*26*u*2.2+(i-5)*2.2+95*u*u;dab(c,x,yy,(2+rnd(i*7)*3.4)*(1-u*.4),i%4?PT:'#e3fff3')}c.globalAlpha=1}
  // Mend: drops of light rise and drift to the unit in front
  if(me&&g>.2)for(let i=0;i<9;i++){const u=(t*.9+i/9)%1,x=34+u*52+Math.sin(u*7+i)*5,yy=-58-Math.sin(u*PI)*26+u*u*48,z=Math.sin(u*PI)*g*(i%3?2.6:4.2);if(z>0){c.fillStyle=i%3?PT:'#e3fff3';if(i%3)dab(c,x,yy,z,PT);else{c.fillRect(x-z,yy-z*.32,z*2,z*.64);c.fillRect(x-z*.32,yy-z,z*.64,z*2)}}}
}});}

// The rest of the defense class in ink, brush C, Soft glow face: Bulwark, Squire, Knight, Sentinel. The Guard is in ink2.js.
{const I='#f4ead9',G='#b9aac4',N=GAP,GOLD='#ecb64f',WOOD='#b5734c',POT='#63dba6',ST2='#9382aa';DK[ST2]='#5d4d78';
// z: everything a unit needs to draw one frame. a() leans and crouches the body, B() is the brush, dab() a round dot.
function unit(id,o){for(const M of o.gild?['','M']:[''])GUARDS.push({id:id+M,draw(c,anim,t,foe){
  inkStart(c,'C');if(M)SWAP=o.gild;const{T,P,Q}=inkTeam(foe),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const step=u=>{const v=pose(anim,u);if(o.move&&anim=='attack'){o.move(v,clamp(u,0,L));v.dx*=.35}return v},p=step(t),q=step(t-.09),at=anim=='attack',ab=anim=='guard',dd=anim=='death'?t:0,[m0,m1]=o.melt,mm=clamp((dd-m0)/m1),sd=Math.floor(t*6)%4*31,g=ab?keys(t,[[0,0],[.25,1.1],[.38,1],[1.05,1],[1.5,0]]):0;
  const lag=(q.dx-p.dx)*1.2-(q.lean-p.lean)*50,w=Math.sin(t*2.6)*4,real=c;
  real.save();real.translate(0,85*(1-o.size));real.scale(o.size,o.size);
  c.fillStyle=INK_FLOOR.shadow?`rgba(8,4,20,${.32*(1-mm)})`:'transparent';c.beginPath();c.ellipse(p.dx*.6,85,o.wide,6,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,o.px,o.prx,ss(m0-.2,2.000,dd),mm,ss(1.500,2.950,dd),t,o.cols(T,P,Q),T,o.seed,ss(2.400,2.850,dd));
  if(mm)c=meltStart(real);c.save();c.translate(p.dx,0);
  const z={c,M,t,p,at,ab,g,dd,T,P,Q,w,lag,foe,R:v=>v,down:0,lean:p.lean,anim};
  z.a=(x,y)=>[x+(60-y)*Math.sin(z.lean)*.8,y+(p.y+z.down)*clamp((80-y)/70)];
  z.B=(col,wd,pts,s,pr)=>brush(c,col,wd,pts.map(z.R),s+sd,pr);z.Bm=(col,wd,pts,s,pr)=>brush(c,col,wd,pts,s+sd,pr);
  z.dab=(v,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(...z.R(v),r,0,TAU);c.fill()};
  z.face=(F,s,hood)=>inkDark(c,z.Bm,(x,y)=>z.R(F(x,y)),s,{V:'5',T,shut:dd>.12||anim=='idle'&&t%3.1>2.98,fierce:at||ab?1:0,hood,t,lag});
  // an arm in one stroke with a dark gap round it, a cuff and a hand
  z.limb=(S,E,H,col,wd,cuff,s)=>{const L=[S,[mix(S[0],E[0],.72),mix(S[1],E[1],.72)],E,[mix(E[0],H[0],.28),mix(E[1],H[1],.28)],[mix(E[0],H[0],.86),mix(E[1],H[1],.86)]];
    z.B(N,wd+4,L,s,'a');z.B(col,wd,L,s+1,'a');const x=mix(E[0],H[0],.8),y=mix(E[1],H[1],.8),d=Math.hypot(H[0]-E[0],H[1]-E[1])||1,nx=-(H[1]-E[1])/d*wd*.5,ny=(H[0]-E[0])/d*wd*.5;z.B(cuff,4.5,[[x+nx,y+ny],[x,y],[x-nx,y-ny]],s+2,'m');z.dab(H,7,N);z.dab(H,5.300,I)};
  // points along a weapon held at H and turned to angle sw (0 is straight up)
  z.along=(H,sw)=>(d,e=0)=>[H[0]+Math.sin(sw)*d+Math.cos(sw)*e,H[1]-Math.cos(sw)*d+Math.sin(sw)*e];
  // the coloured trail behind a swing
  z.trail=(tip,t0,t1,wd)=>{if(!at||t<t0+.02||t>t1+.28)return;const A=[],e=Math.min(t,t1),s0=t0+Math.max(0,t-t1)*.25;for(let i=0;i<=8;i++)A.push(tip(mix(s0,e,i/8)));c.globalAlpha=.9*(1-ss(t1+.04,t1+.28,t));z.B(T,15,A.reverse(),2,'k');c.globalAlpha=1};
  o.draw(z);c.restore();
  if(mm){meltEnd(real,mm,M&&o.tall||o.reach,o.px,o.prx);inkDrips(real,o.px,o.prx,mm,t,[P,T,I],83-o.reach*.6)}
  if(o.fx){real.save();real.translate(p.dx,0);z.c=real;o.fx(z);real.restore()}
  real.restore()}})}
const swing=(k,t)=>({ph:keys(t,k.ph),len:keys(t,k.len),sw:keys(t,k.sw)}),hand=(S,m)=>[S[0]+Math.sin(m.ph)*m.len,S[1]+Math.cos(m.ph)*m.len];
// a blow from the other side: a streak of their colour that arrives at x,y when u reaches 1
const blow=(c,x,y,u,col)=>{if(u<=0||u>=1)return;const X=mix(128,x,u*u),Y=mix(y-34,y,u);c.globalAlpha=ss(0,.2,u);brush(c,col,13,[[X,Y],[X+16,Y-9],[X+38,Y-20]],3,'t');c.globalAlpha=1};
const spark=(c,x,y,u,col,n=8,R=30)=>{if(u<=0||u>=1)return;c.globalAlpha=1-u*u;c.strokeStyle=col;c.lineCap='round';for(let i=0;i<n;i++){const an=i/n*TAU+.3,r=R*(.35+.65*u)*(.7+.5*rnd(i*3));c.lineWidth=3.200*(1-u);c.beginPath();c.moveTo(x+Math.cos(an)*r*.55,y+Math.sin(an)*r*.55);c.lineTo(x+Math.cos(an)*r,y+Math.sin(an)*r);c.stroke()}c.globalAlpha=1};

// BULWARK: the widest of them. A flat-topped great helm, a tower shield as tall as the body, a war hammer.
const BH={ph:[[0,-5.1],[.34,-2.700],[.46,-4.850],[.66,-4.950],[1.100,-5.1]],len:[[0,33],[.34,38],[.46,45],[.66,45],[1.100,33]],sw:[[0,.75],[.34,-1.200],[.46,2.150],[.66,2.250],[1.100,.75]]};
unit('inkBulwark',{gild:GILD,size:1,wide:54,melt:[1.150,1.000],px:4,prx:76,seed:4,reach:136,tall:150,cols:(T,P,Q)=>[[I,3.500],[T,3],[G,2.500],[Q,1.800],[GOLD,1],[WOOD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  // Fortify: braces, then swells a size bigger
  if(ab){const s=1+keys(t,[[0,0],[.22,-.05],[.46,.1],[1.100,.09],[1.500,0]]);c.translate(0,83);c.scale(s,s);c.translate(0,-83)}
  // falls flat on its face, all in one piece, on top of its own shield
  const fl=bounce((dd-.42)/.62),an=fl*1.500,cr=Math.cos(an),sr=Math.sin(an);if(dd)z.R=([x,y])=>[x*cr-(y-83)*sr-fl*74,83-fl*(HOLD&&HOLD.back?33:56)+x*sr+(y-83)*cr];
  z.lean=p.lean*.7+(dd?-.1*ss(0,.25,dd)*(1-ss(.35,.5,dd)):0);z.down=p.cr*5+(HOLD&&HOLD.ground&&!at&&!ab&&!dd?1.300*(1-Math.cos(t*TAU/2.400)):0);const a=z.a,h=(x,y)=>a(x+2,y);
  const hammer=(B,b)=>{if(MS)inkAura(c,[[54,-15],[54,15]].map(q=>B==z.B?z.R(b(...q)):b(...q)),'#ffe58a',46);B(N,10,[b(-18),b(48)],30,'a');B(WOOD,6,[b(-16),b(48)],31,'a');B(N,31,[b(54,-19),b(54,19)],32,'r');B(G,26,[b(54,-17),b(54,17)],33,'r');B(GOLD,7,[b(42),b(66)],34,'a');B(I,7,[b(43,-16),b(65,-16)],35,'a');if(MS&&!dd){inkGlint(c,b(64,14),12,t,0);inkGlint(c,b(46,-14),8,t,2.300)}};
  // it slips out of the hand first and lands behind
  if(dd){const u=clamp(dd/.42);const gd=HOLD&&HOLD.ground;hammer(z.Bm,z.along([mix(gd?15:12,36,u),mix(gd?13.5:-16,74,u*u)-(u<1?0:Math.sin(clamp((dd-.42)/.18)*PI)*5)],mix(gd?PI:.75,1.600,u)))}
  // Fortress: a heavy war cloak
  if(MS){const u=w*.8+lag*.8;B(Q,36,[a(-12,-38),a(-30,0),a(-42+u*.5,36),a(-50+u,66)],50,'c');B(T,20,[a(-12,-38),a(-24,0),a(-33+u*.5,36),a(-38+u,66)],51,'c');B(GOLD,5.500,[a(-73+u,58),a(-50+u,69),a(-26+u*.6,68)],52,'a')}
  const shield=()=>{
  // tower shield
  const bk=HOLD&&HOLD.back,sx=(bk?-23:35)+p.sh*7,sy=(bk?4:26)-p.sh*2-(at?6*ss(.1,.3,t)*(1-ss(.4,.5,t)):0),S=(x,y)=>a(sx+x,sy+y);
  B(N,58,[S(0,-54),S(0,53)],23,'r');B(I,53,[S(0,-51),S(0,50)],24,'r');B(T,42,[S(0,-45),S(0,44)],25,'r');B(GOLD,4,[S(0,-45),S(0,44)],26,'a');B(GOLD,4,[S(-19,0),S(19,0)],27,'a');dab(S(0,0),10.500,N);dab(S(0,0),8.500,I);dab(S(0,0),4,GOLD);
  };if(HOLD&&HOLD.back)shield();
  B(ST2,17,[a(-13,42),[-17,80]],5,'a');B(G,18,[a(14,42),[16,80]],6,'a');B(ST2,12,[[-27,78],[-16,78],[0,83]],7,'t');B(G,12,[[6,78],[18,78],[35,83]],8,'t');
  // plate and mail, in broad bands
  B(Q,34,[a(-16,-34),a(-20,6),a(-25+w*.2+lag*.2,52)],9,'c');B(I,42,[a(3,-34),a(3,8),a(2+w*.1,54)],10,'c');
  B(G,3,[a(-16,0),a(4,4),a(24,0)],11,'m');B(G,3,[a(-17,18),a(4,22),a(26,18)],12,'m');B(T,10,[a(-42+w*.2+lag*.2,48),a(-4,54),a(28,49)],13,'a');B(GOLD,5,[a(-26,33),a(2,37),a(27,33)],14,'a');
  // great helm
  B(G,15,[h(-19,-74),h(-20,-52),h(-21,-32)],15,'a');B(N,34,[h(6,-62),h(6,-32)],16,'r');B(G,11,[h(-20,-33),h(2,-28),h(24,-33)],17,'m');
  z.face((x,y)=>h(x*.95+2,y-48),1);
  B(I,9,[h(24,-66),h(24,-36)],18,'a');B(I,50,[h(1,-94),h(1,-68)],19,'r');B(G,14,[h(-17,-94),h(-17,-70)],21,'r');B(G,8,[h(-28,-95),h(1,-97),h(30,-95)],20,'r');B(N,2,[h(6,-90),h(6,-74)],40,'a');
  B(T,11,[h(-29,-67),h(0,-70),h(31,-66)],22,'a');for(const x of[-20,-7,7,20])dab(h(x,-69),1.900,GOLD);
  if(!(HOLD&&HOLD.back))shield();
  // hammer arm
  const M=u=>at?swing(heldKeys(BH,1),u):{ph:(dd?mix(1.183+(HOLD?HOLD.dph:0),-.2,ss(.05,.4,dd)):held(-5.1,0,0).ph)+Math.sin(t*2.6)*.03,len:held(0,33,0).len+9*ss(.05,.4,dd),sw:held(0,0,.75,1).sw+.15*g+Math.sin(t*2.6)*.03},SH=a(-19,-28),m=M(t),h0=hand(SH,m),gk=!(HOLD&&HOLD.ground)?0:at?1-ss(0,.12,t)+ss(.98,1.100,t):dd?1-ss(.02,.25,dd):1,H=[mix(h0[0],15,gk),mix(h0[1],13.5,gk)],sw=mix(m.sw+z.lean,PI,gk),b=z.along(H,sw);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(54)},.33,.46);
  if(!dd)upsized(c,H,()=>hammer(B,b));z.tip=b(58);
  if(HOLD&&HOLD.off){const S2=a(25,-25),G2=letGo(offAt(S2,b,slide(at,t)),a(31,13),dd);
    // resting on the hammer the elbow points out to the side; in a swing it straightens
    z.limb(S2,elbow(...S2,...G2,mix(offLen(S2,G2,25),21.5,gk),mix(1,-1,gk)),G2,G,14,T,90);B(G,20,[[S2[0]-7,S2[1]-4],[S2[0]+1,S2[1]-4],[S2[0]+8,S2[1]+3]],93,'d')}
  z.limb(SH,elbow(...SH,...H,23,1),H,I,15,T,36);B(G,24,[[SH[0]-9,SH[1]-7],[SH[0]+1,SH[1]-4],[SH[0]+10,SH[1]+3]],39,'d');if(MS)for(const[x,y,X,Y]of[[-9,-4,-20,-10],[-4,-9,-11,-22],[5,-9,5,-22]]){B(N,9.500,[[SH[0]+x,SH[1]+y],[SH[0]+X*1.080,SH[1]+Y*1.080]],53,'t');B(GP,7,[[SH[0]+x,SH[1]+y],[SH[0]+X,SH[1]+Y]],54,'t')}},
fx({c,t,at,ab,T,tip}){
  if(at)spark(c,tip[0]+6,tip[1]+8,(t-.44)/.36,T,10,38);
  if(ab)for(let i=0;i<7;i++){const u=(t-.35-i*.07)/.75;if(u<=0||u>=1)continue;const x=-48+i*17+Math.sin(i*4)*5,y=66-u*(110+rnd(i)*40),r=(i%2?5:7)*Math.sin(u*PI);c.fillStyle=i%3?POT:'#e3fff3';c.fillRect(x-r,y-r*.32,r*2,r*.64);c.fillRect(x-r*.32,y-r,r*.64,r*2)}}});

// SQUIRE: small and eager. A kettle hat too big for the head, a leather cowl, a quilted coat, a wooden sword and buckler.
const SQ={ph:[[0,-5.13],[.22,-2.300],[.36,-4.700],[.5,-4.950],[1.100,-5.13]],len:[[0,27],[.22,32],[.36,38],[.5,37],[1.100,27]],sw:[[0,.9],[.22,-1.600],[.36,1.500],[.5,1.900],[1.100,.9]]};
unit('inkSquire',{size:.84,wide:36,melt:[1.000,1.150],px:8,prx:56,seed:6,reach:150,cols:(T,P,Q)=>[[T,3.200],[WOOD,3],[I,2.200],[G,2.200],[Q,1.500],[GOLD,.6]],
draw(z){const{c,t,p,T,Q,dd,at,ab,g,w,lag,B,dab}=z;
  c.translate(0,-(at?14*Math.sin(PI*clamp((t-.12)/.34)):ab?5*g:0));
  // dizzy, then sits down hard and the hat drops over the face
  const sit=bounce((dd-.28)/.42),hat=ss(.62,.86,dd);z.lean=p.lean+(dd?Math.sin(dd*17)*.13*(1-ss(.25,.5,dd))-.06*sit:0);z.down=sit*31;const a=z.a,h=(x,y)=>a(x+3,y),hop=at?Math.sin(PI*clamp((t-.12)/.34)):0;
  const f1=[mix(-13,20,sit)-hop*8,79],f2=[mix(13,40,sit)+hop*4,79];
  B(G,9,[a(-7,42),[mix(-12,14,sit),mix(60,70,sit)],f1],5,'a');B(I,10,[a(7,42),[mix(12,28,sit),mix(60,68,sit)],f2],6,'a');B(WOOD,11,[[f1[0]-2,66],f1],7,'a');B(WOOD,11,[[f2[0]-2,66],f2],8,'a');B(WOOD,9,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(WOOD,9,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+16,83]],10,'t');
  const shield=()=>{
  // buckler
  const bx=28+p.sh*9-sit*4,by=4+z.down*.55-p.sh*4,D=(x,y)=>a(bx+x,by-z.down*.7+y);B(N,43,[D(1,-20),D(-1,20)],25,'d');B(WOOD,38,[D(1,-18),D(-1,18)],26,'d');const C=[];for(let i=0;i<=9;i++){const e=-2+i/9*TAU*.96;C.push(D(Math.cos(e)*15,Math.sin(e)*17))}B(GOLD,3.500,C,27,'o');dab(D(0,0),6.500,N);dab(D(0,0),5,I);
  };if(HOLD&&HOLD.back)slung(c,shield,-46,-8);
  // quilted coat
  B(Q,22,[a(-9,-28),a(-13,6),a(-18+w*.3+lag*.3,43)],11,'c');B(T,28,[a(4,-29),a(3,8),a(3+w*.2+lag*.1,45)],12,'c');
  for(const[x,y]of[[-3,-10],[8,-10],[-4,28],[9,28]])B(Q,2,[a(x,y),a(x-.5+w*.05,y+13)],13,'a');B(Q,2,[a(-10,-6),a(3,-3),a(16,-6)],14,'a');
  B(WOOD,7,[a(-19,13),a(2,17),a(20,12)],15,'a');B(GOLD,7,[a(4,16),a(11,15)],16,'a');
  z.face((x,y)=>h(x+1,y-47),1,{back:ST2,rim:G});
  // kettle hat
  const K=(x,y)=>{const r=hat*.16+(at?-.1*hop:0),X=x,Y=y+68;return h(X*Math.cos(r)-Y*Math.sin(r)+hat*3,-68+hat*15-hop*5+X*Math.sin(r)+Y*Math.cos(r))};
  B(G,9,[K(-30,-55),K(0,-61),K(30,-55)],20,'m');B(I,44,[K(0,-97),K(0,-57)],21,'d');B(G,13,[K(-9,-94),K(-17,-80),K(-15,-68)],22,'m');B(G,3,[K(3,-95),K(6,-82),K(5,-69)],19,'a');B(I,10,[K(-35,-57),K(-18,-66),K(0,-68),K(18,-66),K(35,-57)],24,'m');for(const x of[-14,0,14])dab(K(x,-68+Math.abs(x)*.08),1.700,GOLD);
  if(!(HOLD&&HOLD.back))shield();
  // wooden sword. Pass the torch: held up high, it catches light
  const kw=ss(.1,.5,dd)**1.500,M=u=>at?swing(heldKeys(SQ),u):{ph:mix(held(-5.13,0,0).ph,-2.9,g)+Math.sin(t*2.6)*.03,len:mix(held(0,27,0).len,37,g),sw:mix(held(0,0,.9).sw,-.05,g)+Math.sin(t*2.6)*.05},SH=a(-10,-24),m=M(t),h0=hand(SH,m),H=[mix(h0[0],SH[0]-14,kw),mix(h0[1],SH[1]+30,kw)],W=[mix(H[0],-36,kw),mix(H[1],80,kw*kw)],sw=mix(m.sw+z.lean,1.560,kw),b=z.along(W,sw);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(48)},.21,.36);
  upsized(c,W,()=>{B(N,12,[b(2),b(28),b(60)],30,'b');B(WOOD,8.500,[b(3),b(28),b(57)],31,'b');B(I,1.600,[b(14),b(44)],32,'t');B(WOOD,5,[b(-11),b(3)],33,'a')});
  if(HOLD&&HOLD.off&&!dd){const S2=a(12,-23),G2=offAt(S2,b,slide(at,t));z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,21),1),G2,Q,12,WOOD,90)}
  z.limb(SH,elbow(...SH,...H,20,1),H,T,12.500,WOOD,34);B(I,5.500,[b(8,-10),b(8,10)],37,'a');z.tip=b(54)},
fx({c,t,ab,T,tip}){if(!ab)return;const lit=ss(.24,.4,t),u=ss(.62,1.050,t),out=1-ss(1.050,1.300,t);if(!lit||!out)return;
  const flame=(x,y,s)=>{const f=1+.12*Math.sin(t*31),q=c.createRadialGradient(x,y,1,x,y,30*s);q.addColorStop(0,'rgba(255,205,96,.75)');q.addColorStop(1,'rgba(255,205,96,0)');c.fillStyle=q;c.fillRect(x-32*s,y-32*s,64*s,64*s);
    for(const[k,col]of[[1,'#ff8a3c'],[.66,GOLD],[.36,'#fff6dc']]){const r=11*s*k;c.fillStyle=col;c.beginPath();c.moveTo(x,y-r*2.300*f);c.bezierCurveTo(x+r*1.500,y-r*.6,x+r,y+r,x,y+r);c.bezierCurveTo(x-r,y+r,x-r*1.500,y-r*.6,x,y-r*2.300*f);c.fill()}};
  c.globalAlpha=out;const x=mix(tip[0],-96,u),y=mix(tip[1]-5,-8,u)-Math.sin(u*PI)*22;for(let i=1;i<5&&u>0&&u<1;i++){const v=Math.max(0,u-i*.07);c.globalAlpha=out*(.5-i*.1);c.fillStyle=GOLD;c.beginPath();c.arc(mix(tip[0],-96,v),mix(tip[1]-5,-8,v)-Math.sin(v*PI)*22,5-i*.7,0,TAU);c.fill()}c.globalAlpha=out;flame(x,y,lit*(1+.25*u));c.globalAlpha=1}});

// KNIGHT: the Squire grown up. A round helm with its visor raised, a tall plume, a full cape, gold trim, a kite shield and a long sword.
const KN={ph:[[0,1.150],[.32,-.95],[.46,1.750],[.64,2.050],[1.100,1.150]],len:[[0,31],[.32,40],[.46,44],[.64,42],[1.100,31]],sw:[[0,.95],[.32,-2.350],[.46,-5.050],[.64,-5.600],[1.100,-5.333]]};
unit('inkKnight',{gild:GILD,size:1,wide:46,melt:[1.050,1.100],px:2,prx:66,seed:2,reach:165,tall:185,cols:(T,P,Q)=>[[T,3],[I,3],[Q,2.200],[P,1.800],[G,1.500],[GOLD,1.300]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,g,w,lag,B,dab}=z;
  // kneels behind the planted sword and bows
  const kn=ss(.2,.68,dd);z.lean=p.lean+kn*.12;z.down=p.cr*6+kn*29;const a=z.a,h=(x,y)=>a(x+4+kn*5,y+kn*6);
  B(Q,34,[a(-6,-38),a(-24+lag*.2,0),a(-39+w*.7+lag*.7,40),a(-50+w*1.300+lag*1.200,72)],3,'c');B(T,26,[a(-4,-38),a(-16+lag*.2,0),a(-25+w*.7+lag*.6,38),a(-30+w*1.200+lag,71)],4,'c');
  if(MS)B(GP,5.500,[a(-69+w*1.300+lag*1.200,62),a(-48+w*1.300+lag*1.200,75),a(-18+w*1.100+lag,73)],52,'a');
  const shield=()=>{const sx=31+p.sh*10-kn*27,sy=(p.sh*-6)+kn*18,S=(x,y)=>a(sx+x,sy+y);B(N,50,[S(0,-32),S(0,4),S(0,42)],25,'b');B(GOLD,45,[S(0,-29.500),S(0,4),S(0,39)],26,'b');B(I,37,[S(0,-26),S(0,4),S(0,33)],27,'b');B(T,8,[S(0,-24),S(0,24)],28,'a');B(T,8,[S(-15,-8),S(15,-8)],29,'a')};
  if(HOLD&&HOLD.back)slung(c,shield,-60,-6);
  // plated legs
  const k1=[mix(-13,-14,kn),mix(54,78,kn)],f1=[mix(-19,-40,kn)-p.r*4,79],k2=[mix(14,30,kn),mix(54,52,kn)],f2=[mix(17,27,kn)+p.r*6,79];
  B(ST2,12,[a(-7,30),k1,f1],5,'a');B(I,13,[a(8,30),k2,f2],6,'a');dab(k2,6,N);dab(k2,4.600,GOLD);B(G,11,[[f1[0]-7,78],[f1[0]+3,78],[f1[0]+17,83]],7,'t');B(I,11,[[f2[0]-7,78],[f2[0]+3,78],[f2[0]+20,83]],8,'t');
  // breastplate over a pale tabard
  B(P,29,[a(1,2),a(0,24),a(-1+w*.3+lag*.2,51)],9,'c');B(T,4,[a(5,10),a(5+w*.2,46)],10,'a');B(GOLD,4.500,[a(-17+w*.3+lag*.2,48),a(0+w*.3,53),a(15+w*.3+lag*.2,49)],11,'a');
  B(G,20,[a(-9,-36),a(-9,8)],12,'a');B(I,27,[a(5,-37),a(5,8)],13,'a');B(GOLD,5.500,[a(-20,6),a(2,11),a(20,5)],14,'a');B(GOLD,5,[a(-13,-39),a(3,-34),a(17,-39)],15,'m');
  // helm: plume, dome, dark opening, raised visor
  if(!MS)B(T,14,[h(-1,-94),h(-10,-110+lag*.1),[h(-33,-107)[0]+lag*.6,h(0,-106)[1]],[h(-47,-84)[0]+lag+w*.6,h(0,-82)[1]],[h(-46,-62)[0]+lag*1.300+w,h(0,-60)[1]]],16,'s');
  B(I,50,[h(0,-98),h(0,-34)],17,'d');B(G,17,[h(-10,-95),h(-19,-70),h(-12,-40)],18,'m');B(N,25,[h(-6,-54),h(8,-53),h(25,-54)],19,'m');
  z.face((x,y)=>h(x*.95+6,y-54),.95);
  B(I,11,[h(-14,-39),h(6,-34),h(24,-42)],20,'m');B(G,15,[h(-13,-73),h(8,-78),h(31,-69)],21,'m');B(I,8,[h(-14,-69),h(8,-73),h(32,-65)],22,'m');B(N,2,[h(4,-77),h(25,-73)],23,'m');B(GOLD,4,[h(0,-98),h(3,-86),h(5,-79)],24,'t');dab(h(-13,-68),3.300,MS?CR:GOLD);
  if(MS){const cr=(col,e,s)=>{B(col,13+e,[h(-21,-86),h(3,-91),h(27,-83)],s,'a');for(const[x,y,X,Y]of[[-19,-88,-24,-107],[-7,-90,-9,-109],[5,-91,6,-114],[16,-88,20,-108],[25,-85,32,-102]])B(col,10+e,[h(x,y),h(X+(X-x)*e*.06,Y-e*.7)],s+1,'t')};cr(N,4,55);cr(GP,0,57);dab(h(-14,-88),2.800,'#d8433a');dab(h(4,-90),3.400,T);dab(h(20,-86),2.800,'#d8433a');inkGlint(c,h(6,-112),9,t,1)}
  // sword
  const M=u=>at?swing(heldKeys(KN),u):{ph:held(1.150,0,0).ph-.1*g+Math.sin(t*2.6)*.03,len:held(0,31,0).len,sw:held(0,0,.95).sw+.2*g+Math.sin(t*2.6)*.04},SH=a(-12,-30),m=M(t),h0=hand(SH,m),H=[mix(h0[0],37,kn),mix(h0[1],3,kn)-Math.sin(kn*PI)*16],sw=mix(m.sw+z.lean,PI,kn),b=z.along(H,sw);
  const under=!at||HOLD&&t>.4;if(under&&!(HOLD&&HOLD.back))shield();
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(66)},.32,.46);
  if(MS)inkAura(c,[b(10),b(80)],'#ffe58a',26);upsized(c,H,()=>{B(N,14,[b(4),b(32),b(60),b(87)],30,'b');B(BLADE,9.500,[b(6),b(32),b(58),b(83)],31,'b')});if(MS){inkGlint(c,b(70),13,t,0);inkGlint(c,b(36),8,t,2.200)}B(G,2,[b(14),b(36),b(64)],32,'t');B(GOLD,5.500,[b(-14),b(6)],33,'a');dab(b(-15),4,T);
  if(!under&&!(HOLD&&HOLD.back))shield();
  if(HOLD&&HOLD.off&&!dd){const S2=a(13,-29),G2=offAt(S2,b,slide(at,t));z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,24),1),G2,G,13,GOLD,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,I,14,GOLD,34);B(G,20,[[SH[0]-8,SH[1]-5],[SH[0]+1,SH[1]-3],[SH[0]+8,SH[1]+4]],37,'d');B(GOLD,6.500,[b(9,-14),b(8),b(9,14)],38,'m')},
fx({c,t,ab,foe}){if(!ab)return;const F=inkTeam(!foe).T,u=(t-.42)/.5;
  // Armour: a blow lands and only part of it gets through
  blow(c,62,-14,(t-.16)/.26,F);spark(c,62,-14,(t-.4)/.35,F);
  if(u>0&&u<1){c.lineCap='round';for(let i=0;i<3;i++){c.globalAlpha=(1-u)*(1-i*.25);c.strokeStyle=i?GOLD:'#fff6dc';c.lineWidth=5-i*1.300;c.beginPath();c.ellipse(24,8,44+i*9+u*8,66+i*8+u*8,0,-1.050,.95);c.stroke()}
    for(let i=0;i<5;i++){c.globalAlpha=1-u;c.fillStyle=F;c.beginPath();c.arc(64+u*(16+rnd(i)*26),-14+(i-2)*15*u+44*u*u,3.400*(1-u*.5),0,TAU);c.fill()}c.globalAlpha=1}}});

// SENTINEL: a walking watchtower. Battlements for a helm, brick armour and a spiked mirror for a shield.
unit('inkSentinel',{gild:{[G]:I,[ST2]:GD,[I]:GP,[GOLD]:GP},size:1,wide:50,melt:[1.100,1.050],px:4,prx:72,seed:9,
  // rocks back behind the shield, then throws its whole weight in
  move(p,t){p.dx=keys(t,[[0,0],[.3,-11],[.43,20],[.62,17],[1.100,0]]);p.lean=keys(t,[[0,0],[.3,-.2],[.43,.3],[.62,.26],[1.100,0]]);p.r=keys(t,[[0,0],[.3,.8],[.43,-1.800],[.62,-1.600],[1.100,0]])},
  reach:176,tall:232,cols:(T,P,Q)=>[[G,4],[ST2,3],[T,1.800],[I,1.800],[P,1.300],[GOLD,.9]],
draw(z){const{c,M:MS,t,p,T,P,dd,at,g,w,B,dab}=z;
  z.lean=p.lean*.6+(dd?Math.sin(dd*30)*.02*(1-ss(.7,.95,dd)):0);z.down=p.cr*4+ss(.5,1,dd)*8;const a=z.a,h=(x,y)=>a(x+1,y);
  if(at){const u=(t-.34)/.4;if(u>0&&u<1){c.globalAlpha=(1-u)*.9;for(const[y,l]of[[-58,26],[-26,44],[12,34],[46,22]])B(T,8,[[-18,y],[-50-l*.5-u*12,y],[-56-l-u*16,y]],y+70,'t');c.globalAlpha=1}}
  B(ST2,19,[a(-14,40),[-16,80]],5,'a');B(G,20,[a(14,40),[17,80]],6,'a');B(ST2,12,[[-28,78],[-16,78],[0,83]],7,'t');B(G,12,[[4,78],[18,78],[37,83]],8,'t');
  // the back arm, a fist of stone
  const S1=a(-22,-24),H1=a(-34+p.r*5,14-p.r*4);z.limb(S1,elbow(...S1,...H1,21,1),H1,ST2,15,T,9);
  // brick body: one block of wash, then mortar lines, a few lighter bricks
  B(ST2,28,[a(-15,-37),a(-17,48)],12,'r');B(G,41,[a(6,-37),a(6,48)],13,'r');
  for(const[x,y,wd]of[[-2,-28,17],[15,7,18],[-6,24,16]])B(I,12.500,[a(x-wd/2,y),a(x+wd/2,y)],14+x,'a');
  for(const y of[-19,-1,16,33])B(N,2,[a(-29,y),a(0,y+1),a(26,y)],17+y,'a');[[-37,[-14,8]],[-19,[-4,16]],[-1,[-17,5]],[16,[-7,16]]].forEach(([y,X])=>X.forEach(x=>B(N,2,[a(x,y+1),a(x,y+17)],x+40,'a')));
  B(T,11,[a(-31,42),a(0,46),a(28,42)],20,'a');for(const x of[-20,-4,12])dab(a(x,44),2,GOLD);
  // turret helm
  B(ST2,24,[h(-13,-82),h(-13,-34)],21,'r');B(G,34,[h(9,-82),h(9,-34)],22,'r');B(N,2,[h(-25,-50),h(-6,-49)],23,'a');B(N,2,[h(-25,-66),h(-4,-66)],24,'a');B(N,2,[h(-14,-65),h(-14,-51)],25,'a');
  B(N,27,[h(11,-68),h(11,-56),h(11,-38)],26,'m');B(N,25,[h(11,-52),h(11,-37)],27,'a');z.face((x,y)=>h(x*.9+8,y-52),.95);
  B(T,8,[h(-27,-74),h(0,-76),h(28,-74)],28,'a');B(I,10,[h(-31,-84),h(0,-85),h(32,-84)],29,'a');
  // Citadel: a banner over the tower
  if(MS){const u=ss(.1,.6,dd),f=Math.sin(t*4)*2.500,q=(x,y)=>h(x+(y+85)*-.5*u,y+16*u);B(N,6.500,[q(-15,-84),q(-15,-137)],70,'a');B(GOLD,3.500,[q(-15,-84),q(-15,-136)],71,'a');B(N,23,[q(-14,-125),q(4,-125+f),q(28,-123-f)],72,'r');B(T,19,[q(-13,-125),q(4,-125+f),q(26,-123-f)],73,'r');dab(q(5,-124.500+f),4,CR)}
  // battlements. In death they break off one by one and tumble down
  [-25,-8.500,8.500,25].forEach((x,i)=>{const u=dd-.16-[.18,0,.3,.1][i],col=i%2?I:G;let q=h(x,-95),r=0;if(dd&&u>0){const tf=.52,f=u/tf,X=[-62,-34,48,80][i];if(f<1){r=f*[-4,-3,3,4][i];q=[mix(q[0],X,f),mix(q[1],78,f*f)-Math.sin(f*PI)*14]}else{const e=clamp((u-tf)/.22);r=[-4,-3,3,4][i];q=[X+Math.sign(X)*e*5,78-Math.sin(e*PI)*8]}}
    const s=Math.sin(r)*7,o=Math.cos(r)*7;B(N,17,[[q[0]-s*1.250,q[1]+o*1.250],[q[0]+s*1.250,q[1]-o*1.250]],30+i,'r');B(col,13,[[q[0]-s,q[1]+o],[q[0]+s,q[1]-o]],34+i,'r')});
  // cracks run up the bricks as it goes
  if(dd>.3){const k=ss(.3,.75,dd);c.globalAlpha=k;B(N,3.200,[a(12,40),a(4,mix(40,22,k)),a(14,mix(40,4,k)),a(5,mix(40,-14,k)),a(12,mix(40,-32,k))],50,'t');c.globalAlpha=1}
  // the mirror: pushed out to bash, tilted up to throw a blow back; in death it rolls off and tips over
  const ex=at?keys(t,[[0,0],[.3,-24],[.43,20],[.62,17],[1.100,0]]):g*7,rl=ss(.3,.75,dd),tp=bounce((dd-.72)/.3),C=at||!dd?a(42+ex,13-(at?Math.max(0,-ex)*.35+Math.max(0,ex)*.5:g*8)):[mix(42,62,rl),mix(13,40,ss(.2,.42,dd))+tp*38],fy=1-.74*tp,rot=(at?ex*.03:Math.sin(t*.9)*.06)+rl*2.200,E=(an,r)=>[C[0]+Math.cos(an+rot)*r*.93,C[1]+Math.sin(an+rot)*r*fy];
  if(!dd||dd<.25){const S=a(12,-26);z.limb(S,elbow(...S,...C,24,1),C,G,16,T,60)}
  // drawn at its first size, then 1.4 times bigger about its middle (the user's call)
  c.save();c.translate(C[0],C[1]);c.scale(1.4,1.4);c.translate(-C[0],-C[1]);
  if(MS){inkAura(c,[C,[C[0]+.1,C[1]]],'#ffe58a',96*(1-.5*tp));c.save();c.strokeStyle='#ffe9a8';c.lineCap='round';for(let i=0;i<10;i++){const n=i/10*TAU+t*.5,L=46+5*Math.sin(t*3+i*2);c.globalAlpha=.6;c.lineWidth=2.200;c.beginPath();c.moveTo(...E(n,41));c.lineTo(...E(n,L));c.stroke()}c.restore()}
  for(let i=0;i<12;i++){const n=i/12*TAU;poly(c,N,...E(n-.17,25),...E(n,39),...E(n+.17,25));poly(c,i%2?GOLD:MS?CR:I,...E(n-.11,26),...E(n,36),...E(n+.11,26))}
  const disc=(col,r,s)=>tp>.5?B(col,r*2*fy,[[C[0]-r*.93,C[1]],C,[C[0]+r*.93,C[1]]],s,'d'):B(col,r*1.860,[[C[0],C[1]-r*fy],C,[C[0],C[1]+r*fy]],s,'d');
  disc(N,30,63);disc(G,28,64);disc(T,23,65);disc(P,18,66);
  c.save();c.lineCap='round';c.strokeStyle='#fff';c.globalAlpha=.85;c.lineWidth=4*fy;c.beginPath();c.moveTo(C[0]-10,C[1]+4*fy);c.lineTo(C[0]+3,C[1]-11*fy);c.stroke();c.globalAlpha=.55;c.lineWidth=2.200*fy;c.beginPath();c.moveTo(C[0]-3,C[1]+9*fy);c.lineTo(C[0]+10,C[1]-6*fy);c.stroke();c.restore();if(MS)inkGlint(c,[C[0]+12,C[1]-13*fy],13,t,0);c.restore();z.C=C},
fx({c,t,at,ab,T,foe,C}){if(at){spark(c,C[0]+42,C[1],(t-.42)/.34,I,11,44);}if(!ab)return;const F=inkTeam(!foe).T,x=C[0]+28,y=C[1]-4;
  // Retaliate: the blow meets the mirror and part of it goes straight back
  blow(c,x,y,(t-.14)/.26,F);const u=(t-.4)/.4;if(u>0&&u<1){const q=c.createRadialGradient(x-14,y,2,x-14,y,46);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=(1-u)**2;c.fillStyle=q;c.fillRect(x-62,y-48,96,96);c.globalAlpha=1}
  spark(c,x,y,(t-.4)/.3,'#fff6dc',9,34);const v=(t-.46)/.36;if(v>0&&v<1){const X=mix(x+6,132,v),Y=mix(y,y-26,v);c.globalAlpha=1-ss(.75,1,v);brush(c,T,15,[[X,Y],[X-18,Y+8],[X-44,Y+19]],5,'t');brush(c,'#ffffff',5,[[X-2,Y+1],[X-14,Y+6],[X-28,Y+12]],6,'t');c.globalAlpha=1}}});
// the later classes (ink-attack.js, ink-support.js, ink-trade.js) use the same wrapper
var INK={unit,swing,hand,blow,spark};
}

// The attack class in ink: Striker, Berserker, Lancer, Skirmisher. The Archer is in ink-units.js. unit() is in ink-defense.js.
Object.assign(DK,{'#a9805c':'#553723','#4b4470':'#2c2648','#6b6296':'#423a68','#7a4a35':'#43241a','#f2a0b8':'#b0567a','#d9789a':'#8c3d60','#3f9a94':'#1f5c5e','#2b6f72':'#154245','#9fe0ff':'#3f8fc4','#ff7fae':'#b03468','#8a5fd6':'#4d2f8c','#5b3a9c':'#35205f','#3f56b0':'#202c68','#a32c4a':'#5a1428','#29366f':'#161d42','#6b1f38':'#3a0d1c','#5f7cf0':'#2b3a94','#4257b8':'#202c68','#e0406a':'#7a1a38','#9c2f52':'#4a1024','#ffb35a':'#b8501e'});
Object.assign(INK,{
  // two legs in boots. kn: 0 standing, 1 down on the back knee
  legs(z,{c1=G0,c2=I0,b1=W0,b2=W0,kn=0,w=11,x=13}={}){const{p,a,B}=z,k1=[mix(-x,-x-1,kn),mix(56,78,kn)],f1=[mix(-x-5,-x-26,kn)-p.r*4,79],k2=[mix(x+1,x+16,kn),mix(56,53,kn)],f2=[mix(x+3,x+13,kn)+p.r*6,79];
    B(c1,w,[a(-7,32),k1,f1],5,'a');B(c2,w+1,[a(8,32),k2,f2],6,'a');B(b1,w+1,[[mix(k1[0],f1[0],.4),mix(k1[1],f1[1],.4)],f1],7,'a');B(b2,w+2,[[mix(k2[0],f2[0],.35),mix(k2[1],f2[1],.35)],f2],8,'a');B(b1,10,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(b2,10,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+18,83]],10,'t')},
  // a bell-shaped robe in three broad strokes, with a hem and two shoes under it
  robe(z,c0,c1,c2,hem,{shoe=W0,s=1}={}){const{a,B,w,lag}=z;B(shoe,9,[[-17,79],[-9,79],[3,83]],9,'t');B(shoe,9,[[5,79],[13,79],[27,83]],10,'t');
    B(c0,21*s,[a(-8,-34),a(-13*s,-4),a(-20*s+lag*.2,32),a(-29*s+w*.4+lag*.6,67)],11,'c');B(c1,24*s,[a(4,-36),a(1,-4),a(-2+lag*.1,32),a(-6+w*.3+lag*.4,69)],12,'c');B(c2,21*s,[a(8,-24),a(11*s,8),a(17*s,38),a(22*s+w*.3+lag*.2,67)],13,'c');
    B(hem,5.500,[a(-41*s+w*.4+lag*.6,63),a(-6+w*.3+lag*.4,69),a(34*s+w*.3+lag*.2,63)],14,'a')},
  // the whole figure tips over in one piece. dir 1: on its face, -1: on its back
  topple(z,u,dir,lift=26,shift=78){const an=u*1.500*dir,cr=Math.cos(an),sr=Math.sin(an);z.R=([x,y])=>[x*cr-(y-83)*sr-dir*u*shift,83-u*lift+x*sr+(y-83)*cr]},
  // something let go: falls from one place and angle to another
  drop:(z,u,A,Z,s0,s1)=>z.along([mix(A[0],Z[0],u),mix(A[1],Z[1],u*u)],mix(s0,s1,u)),
  // a flat outlined shape, for what a brush stroke can't make
  shape(z,pts,col,raw,o=5){const c=z.c,P=raw?pts:pts.map(z.R);c.save();c.lineJoin='round';c.strokeStyle=c.fillStyle=GAP;c.lineWidth=o;c.beginPath();P.forEach(q=>c.lineTo(...q));c.closePath();c.stroke();c.fill();c.fillStyle=SWAP&&SWAP[col]||col;c.beginPath();P.forEach(q=>c.lineTo(...q));c.fill();c.restore()},
  orb(c,x,y,r,col,o=.8){const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col+'00');c.save();c.globalAlpha=o;c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore()},
  // a gold coin; spin turns it edge on
  coin(c,x,y,r,spin=0){const k=Math.max(.18,Math.abs(Math.cos(spin)));c.save();c.translate(x,y);c.scale(k,1);for(const[q,f]of[[r+1.600,GAP],[r,'#cf9638'],[r*.86,'#f3cd6e']]){c.fillStyle=f;c.beginPath();c.arc(0,0,q,0,TAU);c.fill()}c.strokeStyle='#b0742a';c.lineWidth=r*.2;c.beginPath();c.arc(0,0,r*.5,0,TAU);c.stroke();c.fillStyle='#fff6dc';c.beginPath();c.arc(-r*.35,-r*.4,r*.17,0,TAU);c.fill();c.restore()},
  // a smooth round lump with a wash of shade down its back: gold and soft suits, where bristle marks would read as stripes
  lump(z,F,cx,cy,rx,ry,col,o=5){const c=z.c,E=(x,y,X,Y)=>{const L=[];for(let i=0;i<40;i++){const e=i/40*TAU;L.push(z.R(F(x+Math.cos(e)*X,y+Math.sin(e)*Y)))}return L},P=L=>L.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));col=SWAP&&SWAP[col]||col;
    c.save();c.lineJoin='round';if(o){c.strokeStyle=GAP;c.lineWidth=o;c.beginPath();P(E(cx,cy,rx,ry));c.closePath();c.stroke()}c.fillStyle=col;c.beginPath();P(E(cx,cy,rx,ry));c.fill();c.clip();
    c.fillStyle=DK[col]||GAP;for(const[d,al]of[[.1,.3],[.24,.24],[.42,.16]]){c.globalAlpha=al;c.beginPath();P(E(cx,cy,rx*1.2,ry*1.2));c.closePath();P(E(cx+rx*d,cy-ry*d*.8,rx*1.02,ry*1.02));c.closePath();c.fill('evenodd')}
    c.fillStyle='#ffffff';c.globalAlpha=.22;c.beginPath();P(E(cx+rx*.3,cy-ry*.52,rx*.38,ry*.2));c.fill();c.restore()},
  aura:(z,pts,col,w)=>inkAura(z.c,pts.map(z.R),col,w)});
var I0='#f4ead9',G0='#b9aac4',W0='#b5734c';
{const{unit,swing,hand,blow,spark,legs,topple,drop,shape,orb,aura}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',FUR='#a9805c',HOT='#ffb35a',VIO='#c8b0ff';

// STRIKER: light and quick. A swept sallet, a buttoned coat, a scarf that never settles and a curved sabre.
const SK={ph:[[0,-5.13],[.24,-2.300],[.37,-4.700],[.52,-4.950],[1.100,-5.13]],len:[[0,32],[.24,34],[.37,45],[.52,44],[1.100,32]],sw:[[0,.95],[.24,-1.900],[.37,1.550],[.52,2.050],[1.100,.95]]};
unit('inkStriker',{gild:GILD,size:1,wide:40,melt:[1.150,1.050],px:4,prx:62,seed:12,reach:200,tall:222,cols:(T,P,Q)=>[[Q,3],[P,2.500],[T,2.200],[I,2],[G,1.500],[GOLD,1]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const sabre=(B,b)=>{B(N,13,[b(4),b(28,3),b(54,0),b(83,-13)],30,'b');B(BLADE,8.500,[b(5),b(28,3),b(54,0),b(79,-11.500)],31,'b');B(G,1.800,[b(14,3),b(40,4),b(62,-1)],32,'t');B(WOOD,6,[b(-10),b(4)],33,'a');B(GOLD,4.500,[b(6,-8),b(6,8),b(-4,12),b(-12,3)],34,'m')};
  // one slow turn on the spot, then down on a knee
  const sp=ss(.08,.8,dd)*TAU,kn=ss(.72,1.050,dd);if(dd){const D0=HOLD&&HOLD.drop||[18,-16,.95],u=clamp(dd/.5);sabre(z.Bm,drop(z,u,D0,[14,74],D0[2],1.600));const s=Math.cos(sp);c.scale(Math.sign(s||1)*Math.max(.16,Math.abs(s)),1)}
  // Charge: coils, then dashes
  z.dash=ab?keys(t,[[0,0],[.3,-15],[.47,30],[.95,28],[1.500,0]]):0;c.translate(z.dash,0);const run=ab?ss(.3,.45,t)*(1-ss(.95,1.350,t)):0,L=lag-run*16;
  z.lean=p.lean*1.150+run*.24+kn*.3;z.down=kn*29+(ab?6*ss(0,.28,t)*(1-ss(.32,.45,t)):0);const a=z.a,h=(x,y)=>a(x+4,y);
  const S1=MS?'#ecb64f':T;B(S1,12,[a(-6,-33),a(-26+L*.6,-37-w*.4),a(-45+L*1.200,-26+w),a(-64+L*1.600,-31-w*1.200)],2,'t');B(MS?GP:Q,11,[a(-6,-30),a(-23+L*.5,-24),a(-38+L*.9,-10+w),a(-51+L*1.300,-6-w)],3,'t');
  legs(z,{c1:ST2,c2:G,kn,x:13+run*5});
  B(Q,23,[a(-7,-34),a(-10,2),a(-18+w*.3+L*.35,46)],11,'c');B(T,27,[a(4,-35),a(4,4),a(4+w*.2+L*.15,46)],12,'c');B(P,11,[a(5,-34),a(6,-6),a(7,10)],13,'a');for(const y of[-24,-13,-2]){dab(a(0,y),2,GOLD);dab(a(12,y),2,GOLD)}B(I,6.500,[a(-17,14),a(2,19),a(19,13)],15,'a');B(N,2,[a(5,22),a(7+w*.2,46)],16,'t');
  // sallet: a long tail behind, a visor pushed up, a crest
  B(MS?HOT:T,MS?17:12,[h(-3,-95),h(-13,-110),h(-30,-112+lag*.2),h(-46+lag*.6,-98+w)],17,'s');if(MS)B('#ff7a4a',9,[h(-3,-97),h(-12,-114),h(-24,-122+w)],58,'s');
  B(G,17,[h(-8,-72),h(-25,-58),h(-46,-44)],18,'t');B(I,49,[h(0,-99),h(0,-37)],19,'d');B(G,15,[h(-9,-95),h(-19,-72),h(-14,-44)],20,'m');B(N,25,[h(-6,-52),h(9,-51),h(26,-52)],21,'m');
  z.face((x,y)=>h(x*.95+6,y-52),.95);B(I,10,[h(-13,-38),h(7,-32),h(24,-40)],22,'m');B(G,13,[h(-17,-69),h(8,-75),h(35,-62)],23,'m');B(I,7,[h(-17,-65),h(8,-71),h(37,-59)],24,'m');B(S1,10,[a(-13,-34),a(4,-29),a(19,-34)],25,'m');
  const M=u=>at?swing(heldKeys(SK),u):{ph:held(-5.13,0,0).ph+Math.sin(t*2.6)*.03,len:held(0,32,0).len-10*g,sw:mix(held(0,0,.95).sw,.95,g)+(ab?keys(t,[[0,0],[.3,.300],[.47,.550],[.95,.550],[1.500,0]]):0)+Math.sin(t*2.6)*.04},SH=a(-11,-28),m=M(t),H=ab?[mix(hand(SH,m)[0],SH[0]+43,run),mix(hand(SH,m)[1],SH[1]+8,run)]:dd?[mix(hand(SH,m)[0],a(-24,8)[0],ss(.02,.3,dd)),mix(hand(SH,m)[1],a(-24,8)[1],ss(.02,.3,dd))]:hand(SH,m),b=z.along(H,m.sw+z.lean);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(66,-4)},.23,.37);
  if(!dd){if(MS)aura(z,[b(10),b(50),b(76,-10)],'#7cc4ff',26);upsized(c,H,()=>sabre(B,b));if(MS){inkGlint(c,b(64,-3),13,t,0);inkGlint(c,b(30,3),8,t,2.200)}}
  if(HOLD&&HOLD.off){const S2=a(12,-28),G2=letGo(offAt(S2,b,slide(at,t)),a(24,10),dd);z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,24),1),G2,Q,12.5,I,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,Q,13,I,36);z.tip=[b(76,-10)[0]+z.dash,b(76,-10)[1]]},
fx({c,t,ab,T,tip,dash}){if(!ab)return;const u=ss(.32,.46,t)*(1-ss(.62,1.000,t));if(u>0)for(let i=0;i<6;i++){c.globalAlpha=u*(.8-i*.08);const y=-52+i*24,l=34+rnd(i)*34;brush(c,i%2?T:'#fff6dc',5.500,[[dash-34-rnd(i*3)*14,y],[dash-40-l*.6,y],[dash-46-l,y]],i,'t')}c.globalAlpha=1;spark(c,Math.min(108,tip[0]+4),tip[1],(t-.46)/.32,'#fff6dc',9,30)}});

// BERSERKER: broad and wild. Horned helm, a long beard, a bearded axe.
const AX={ph:[[0,-5.1],[.32,-2.750],[.46,-4.800],[.66,-4.950],[1.100,-5.1]],len:[[0,35],[.32,38],[.46,47],[.66,46],[1.100,35]],sw:[[0,.75],[.32,-1.700],[.46,1.900],[.66,2.250],[1.100,.75]]};
unit('inkBerserker',{gild:{[G]:GD,[I]:GP,[ST2]:GS,[GOLD]:CR},size:1,wide:50,melt:[1.150,1.050],px:-6,prx:78,seed:15,reach:112,tall:130,cols:(T,P,Q)=>[[FUR,3.500],[T,2.800],[WOOD,2.500],[I,2.200],[Q,1.500],[G,1]],
draw(z){const{c,M:MS,t,p,T,Q,dd,at,ab,g,w,lag,B,dab}=z,tt=ab?Math.min(1.100,t*.95):t,sw=at||ab;
  const axe=(B,b,raw)=>{B(N,10.500,[b(-24),b(66)],30,'a');B(WOOD,6.500,[b(-22),b(64)],31,'a');B(GOLD,8,[b(-6),b(2)],29,'a');
    const E=[[62,2],[67,14],[77,27],[60,34],[41,33],[25,25],[35,16],[45,9],[45,2]].map(q=>b(...q));shape(z,E,MS?HOT:'#b9aac4',raw,5);shape(z,[[77,27],[60,34],[41,33],[25,25],[40,26],[60,27]].map(q=>b(...q)),MS?'#fff1c8':'#f4ead9',raw,0);shape(z,[[60,-2],[56,-14],[50,-2]].map(q=>b(...q)),'#f4ead9',raw,4);B(GOLD,6,[b(41),b(66)],33,'a')};
  if(dd){const D0=HOLD&&HOLD.drop||[13,-11,.75],u=clamp((dd-.1)/.4);axe(z.Bm,drop(z,u,D0,[58,69],D0[2],1.170-ss(.55,.8,dd)*.1),true)}
  // sways, then goes over backwards like a felled tree
  const fl=bounce((dd-.5)/.6);if(dd)topple(z,fl,-1,34,82);z.lean=p.lean*(ab?0:1)+(ab?keys(tt,[[0,0],[.32,-.2],[.46,.28],[.66,.24],[1.100,0]]):0)+(dd?Math.sin(dd*11)*.12*(1-ss(.4,.6,dd)):0);z.down=p.cr*3;const a=z.a,h=(x,y)=>a(x+4,y);
  // falling back, the cloak lies in close under the body
  if(MS){const v=(x,y)=>a(mix(x,Math.max(x,-16)+x*.08,fl),y);B('#7a4a35',38,[v(-10,-36),v(-28,2),v(-40+w*.6+lag*.8,38),v(-48+w+lag,66)],2,'c');for(let i=0;i<5;i++)B(FUR,11,[v(-66+i*11+w+lag,54+i*3),v(-68+i*11+w+lag,66+i*3)],3+i,'t')}
  legs(z,{c1:ST2,c2:WOOD,b1:FUR,b2:FUR,w:14,x:16});
  // leather, a war belt and a kilt
  B('#7a4a35',30,[a(-12,-32),a(-15,4),a(-17,22)],11,'a');B(WOOD,34,[a(6,-32),a(6,4),a(6,22)],12,'a');B(N,2,[a(-10,-12),a(18,8)],13,'t');B(N,2,[a(18,-12),a(-8,8)],14,'t');
  B(Q,22,[a(-14,18),a(-19+w*.2+lag*.3,50)],15,'c');B(T,24,[a(2,18),a(1+w*.2+lag*.2,53)],16,'c');B(T,17,[a(16,18),a(21+w*.2+lag*.1,49)],17,'c');B(N,2,[a(-8,26),a(-10+w*.2,50)],18,'t');B(N,2,[a(11,26),a(13+w*.2,50)],19,'t');B(GOLD,8,[a(-27,18),a(2,23),a(28,17)],20,'a');shape(z,[a(-5,15),a(11,15),a(11,30),a(-5,30)],'#f3cd6e',false,5);shape(z,[a(-.5,19.500),a(6.500,19.500),a(6.500,25.500),a(-.5,25.500)],N,false,0);
  // horned helm
  const horn=(s,k)=>{B(N,19,[h(s*18+1,-80),h(s*37,-86),h(s*48,-102),h(s*45,-122)],21+k,'t');B(s<0?G:I,14,[h(s*18+1,-80),h(s*36,-86),h(s*46,-101),h(s*44,-118)],23+k,'t');B(GOLD,5,[h(s*27,-74),h(s*28,-91)],25+k,'a');if(MS)B(HOT,5,[h(s*47,-107),h(s*44,-120)],48+k,'t')};horn(-1,0);
  B(I,52,[h(0,-98),h(0,-34)],26,'d');B(G,17,[h(-10,-95),h(-20,-72),h(-14,-42)],27,'m');horn(1,1);B(N,27,[h(-7,-52),h(9,-51),h(27,-52)],28,'m');
  z.face((x,y)=>h(x*.95+6,y-54),1);B(T,10,[h(-25,-69),h(2,-75),h(31,-68)],35,'a');for(const x of[-15,0,15])dab(h(x+2,-73+Math.abs(x)*.12),1.900,GOLD);B(I,8,[h(24,-68),h(25,-50)],36,'t');B(G,7,[h(2,-98),h(4,-77)],37,'a');
  // fur collar
  for(let i=0;i<6;i++)B(i%2?'#8a5a40':'#7a4a35',15,[a(-25+i*10.500,-33),a(-30+i*12.500,-20),a(-33+i*13.500+w*.3+lag*.3,-3+(i%2)*5)],38+i,'t');
  // beard: grows from the cheeks and chin, right round the bottom of the face, down to a point. It moves with the head
  B(N,37,[h(8,-46),h(8,-26),h(9,8)],44,'t');
  for(const[x,y,X,Y,wd]of[[-9,-53,-3,-17,12],[25,-53,20,-17,12],[-5,-45,2,-7,13],[21,-45,15,-7,13],[1,-41,6,1,13],[15,-41,11,1,13],[8,-40,9,6,13]])B(FUR,wd,[h(x,y),h((x+X)/2+(x-8)*.22,(y+Y)/2),h(X+w*.25+lag*.25,Y)],46+x,'t');
  const M=u=>sw?swing(heldKeys(AX,1),u):{ph:held(-5.1,0,0).ph+Math.sin(t*2.6)*.03,len:held(0,35,0).len,sw:held(0,0,.75,1).sw+Math.sin(t*2.6)*.04},SH=a(-20,-24),m=M(tt),hk=ss(.02,.3,dd),H=dd?[mix(hand(SH,m)[0],a(-34,8+10*fl)[0],hk),mix(hand(SH,m)[1],a(-34,8+10*fl)[1],hk)]:hand(SH,m),b=z.along(H,m.sw+z.lean);
  if(ab){z.at=1}z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(58,16)},.31,.46);
  if(!dd){if(MS)aura(z,[b(68,26),b(48,32),b(30,24)],HOT,40);upsized(c,H,()=>axe(B,b));if(MS)inkGlint(c,b(62,30),13,t,0)}
  if(HOLD&&HOLD.off){const S2=a(18,-24),G2=letGo(offAt(S2,b,slide(sw,tt)),a(30,10+10*fl),dd);z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,25),1),G2,FUR,14.5,GOLD,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,FUR,16,GOLD,52);z.tip=b(58,30)},
fx({c,t,at,ab,T,tip}){if(at)spark(c,Math.min(104,tip[0]),tip[1],(t-.45)/.34,T,10,36);if(!ab)return;
  // Overflow: the blow doesn't stop at the first enemy
  spark(c,64,20,(t-.48)/.3,'#fff6dc',9,30);for(let i=0;i<3;i++){const u=(t-.48-i*.09)/.6;if(u<=0||u>=1)continue;const x=mix(48,112,u),R=28+22*u;c.globalAlpha=(1-u)*(1-i*.2);brush(c,i==1?'#fff6dc':T,14-i*3,[[x-R*.35,34-R*1.250],[x+R*.32,34-R*.5],[x+R*.32,34+R*.5],[x-R*.35,34+R*1.050]],i*7,'d')}c.globalAlpha=1;
  const v=(t-.48)/.6;if(v>0&&v<1)for(let i=0;i<7;i++){c.globalAlpha=1-v;c.fillStyle=i%2?FUR:G;c.beginPath();c.arc(44+i*11+v*18,82-Math.sin(Math.min(1,v*1.300)*PI)*(14+rnd(i)*26),2+rnd(i*3)*2.500,0,TAU);c.fill()}c.globalAlpha=1}});

// LANCER: tall and straight. A pointed helm with mail to the shoulders, a long tabard, and a spear twice an arm's reach.
unit('inkLancer',{gild:GILD,size:1,wide:40,melt:[1.150,1.050],px:8,prx:66,seed:18,reach:168,cols:(T,P,Q)=>[[P,3],[T,2.500],[G,2.500],[I,2.500],[Q,1.500],[WOOD,1.800]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at||ab,tt=ab?t*.8:t;
  const spear=(B,b)=>{B(N,8.500,[b(-60),b(80)],30,'a');B(WOOD,5,[b(-59),b(78)],31,'a');const f=w*.8+lag*.6;B(N,17,[b(68,3),b(66+f*.2,18),b(60+f*.5,36)],27,'t');B(MS?GP:T,13,[b(68,3),b(66+f*.2,17),b(61+f*.5,32)],28,'t');
    shape(z,[b(74,-3),b(83,-8.500),b(110,0),b(83,8.500),b(74,3)],MS?CR:'#f4ead9',B==z.Bm,5);B(G,2,[b(80),b(103)],34,'t');B(GOLD,7,[b(68),b(76)],35,'a')};
  // a jousting lance: a short grip, a round guard and a long striped cone
  const joust=(B,b)=>{B(N,11,[b(-34),b(4)],30,'a');B(WOOD,7,[b(-33),b(4)],31,'a');dab(b(-34),4,GOLD);const q=B==z.Bm;shape(z,[b(6,-9.5),b(94,0),b(6,9.5)],I,q,5);shape(z,[b(6,1),b(94,0),b(6,9.5)],G,q,0);for(const d of[20,42,64]){const r=9.5*(94-d)/88;B(T,6,[b(d,-r),b(d+4,0),b(d,r)],32+d,'a')}B(N,15,[b(5,-15),b(5,15)],33,'a');B(MS?CR:GOLD,9,[b(5,-13),b(5,13)],34,'a')};
  // how it rests: H the front hand, sw the angle, gr how far up the shaft that hand is, h2 the other hand (a spot, or a place on the shaft)
  const L=HOLD&&HOLD.l||{H:[33,3],sw:.06,gr:0,h2:[-22,8]},J=L.kind=='joust';
  // slides down the planted spear, then the spear comes down too
  const kn=ss(.2,.75,dd),tip=bounce((dd-.75)/.45);z.lean=p.lean*(at?.8:ab?0:1)+(ab?keys(tt,[[0,0],[.3,-.14],[.42,.26],[.8,.24],[1.200,0]]):0)+kn*.2+tip*.1;z.down=kn*30+tip*5;const a=z.a,h=(x,y)=>a(x+4+kn*5,y+kn*5);
  if(MS){const u=w*.8+lag;B('#ecb64f',4,[a(-60+u,62),a(-41+u,73),a(-18+u*.8,72)],1,'a');B(Q,32,[a(-6,-38),a(-22,0),a(-35+u*.6,38),a(-44+u,68)],2,'c');B(T,20,[a(-4,-38),a(-15,0),a(-23+u*.6,38),a(-28+u,69)],3,'c')}
  legs(z,{c1:ST2,c2:G,b1:ST2,b2:I,kn});
  B(G,31,[a(1,-34),a(0,8),a(-1,44)],11,'a');B(Q,15,[a(-10,-30),a(-13,6),a(-19+w*.3+lag*.4,57)],12,'c');B(P,21,[a(4,-34),a(5,6),a(6+w*.3+lag*.2,60)],13,'c');B(T,6,[a(6,-22),a(7,10),a(8+w*.3,54)],14,'a');B(T,6,[a(-3,-10),a(15,-10)],15,'a');B(WOOD,7,[a(-18,14),a(2,19),a(20,13)],16,'a');dab(a(6,17),3.600,GOLD);
  // helm: a tall point, a nose guard, a skirt of mail
  B(ST2,20,[h(-14,-60),h(-20,-44),h(-20,-26)],17,'c');B(G,14,[h(-14,-34),h(4,-26),h(23,-34)],18,'m');
  shape(z,[h(-25,-66),h(-19,-84),h(-8,-101),h(1,-121),h(10,-101),h(22,-84),h(28,-65),h(2,-72)],I,false,5);shape(z,[h(-25,-66),h(-19,-84),h(-8,-101),h(1,-121),h(-1,-98),h(-6,-70)],G,false,0);B('#ffffff',3,[h(11,-92),h(17,-80),h(20,-70)],19,'t');dab(h(1,-122),4.500,N);dab(h(1,-122),3,GOLD);
  B(N,27,[h(-8,-51),h(8,-50),h(25,-51)],21,'m');z.face((x,y)=>h(x*.95+5,y-52),.95);B(T,9,[h(-26,-67),h(2,-73),h(30,-66)],22,'a');B(I,7,[h(23,-68),h(25,-46)],23,'t');for(const x of[-14,2,18])dab(h(x,-71+Math.abs(x-2)*.12),1.700,GOLD);
  if(MS)for(const[s,n]of[[-1,0],[1,1]])for(let i=0;i<3;i++)B(i%2?GP:CR,9-i*1.500,[h(s*20+2,-74+i*3),h(s*(34-i*3)+2,-88+i*7),h(s*(48-i*9)+2,-104+i*13+w*.4)],60+i+n*4,'t');
  // the poke: levelled, drawn back, driven straight out along its own length
  const lv=go?keys(tt,[[0,0],[.24,1],[.72,1],[1.100,0]]):0,out=go?keys(tt,[[0,24],[.3,-2],[.4,43],[.62,ab?45:40],[1.100,24]]):24,S=a(9,-27),R=a(...L.H),k0=ss(0,.24,dd),H=dd?[mix(R[0],mix(35,38,kn),k0),mix(R[1],mix(2,18,kn),k0)]:[mix(R[0],S[0]+(J?out*.55:out),lv),mix(R[1],S[1]+(J?20:12),lv)],sw=mix(L.sw+Math.sin(t*2.6)*.02,1.540,lv),gr=mix(L.gr,J?L.gr:56,lv);
  // in death it swings upright and plants itself first
  const O=z.along(R,L.sw)(-L.gr),b=dd?z.along([mix(O[0],38+tip*14,k0),mix(O[1],mix(J?48:20,78,tip),k0)],mix(L.sw,mix(.03,1.560,tip),k0)):(d,e=0)=>z.along(H,sw)(d-gr,e);
  const S2=a(-10,-28),R2=L.h2.length?a(...L.h2):z.along(R,L.sw)(L.h2-L.gr),H2=go?L.shield||J?R2:[mix(R2[0],H[0]-24,lv),mix(R2[1],H[1]+1,lv)]:dd?[mix(R2[0],38,kn),mix(R2[1],34,kn)]:R2;
  if(MS)aura(z,[b(78),b(104)],'#ffe58a',28);(J?joust:spear)(dd?z.Bm:B,b);if(MS&&!dd)inkGlint(c,b(J?70:98),13,t,0);
  if(go&&tt>.36&&tt<.66){c.globalAlpha=1-ss(.44,.66,tt);for(const e of[-13,13])B(e<0?T:'#fff6dc',5,[b(104,e*.4),b(74,e),b(28,e*1.200)],70+e,'t');c.globalAlpha=1}
  if(tip<.4){z.limb(S2,elbow(...S2,...H2,24,1),H2,I,13,T,36);z.limb(S,elbow(...S,...H,25,1),H,I,13,T,40)}else{z.limb(S,elbow(...S,...a(22,8),22,1),a(22,8),I,13,T,40)}
  // a round shield on the near arm
  if(L.shield&&dd<.5){const q=clamp(dd/.5),C=[H2[0]+4+q*16,mix(H2[1],78,q*q)],f=1-.75*ss(.6,1,q),K=(x,y)=>[C[0]+x,C[1]+y*f];B(N,44,[K(1,-21),K(-1,21)],80,'d');B(T,38,[K(1,-18),K(-1,18)],81,'d');const V=[];for(let i=0;i<=9;i++){const e=-2+i/9*TAU*.96;V.push(K(Math.cos(e)*18,Math.sin(e)*20))}B(I,6,V,82,'o');dab(K(0,0),6.5,N);dab(K(0,0),5,GOLD)}
  z.tip=b(108)},
fx({c,t,at,ab,T}){if(at)spark(c,106,-15,(t-.4)/.32,T,9,30);if(!ab)return;
  // Impale: through the first and into the one behind
  spark(c,74,-15,(t-.47)/.32,'#fff6dc',8,30);spark(c,108,-15,(t-.6)/.36,T,10,38);for(const[x,d]of[[74,.47],[108,.6]]){const u=(t-d)/.45;if(u<=0||u>=1)continue;c.globalAlpha=1-u;c.strokeStyle=x<90?'#fff6dc':T;c.lineWidth=4*(1-u)+1;c.beginPath();c.ellipse(x,-15,5+u*7,12+u*22,0,0,TAU);c.stroke()}c.globalAlpha=1}});

// SKIRMISHER: small, low and hooded. A masked face and a dagger in each hand.
unit('inkSkirmisher',{gild:{[GOLD]:CR,'#4aa3ff':'#5f7cf0','#5f8ad6':'#4257b8','#ff4f45':'#e0406a','#b85a6c':'#9c2f52',[G]:ST2},size:.94,wide:38,melt:[.95,1.050],px:4,prx:60,seed:21,reach:120,
  // two short steps in, one for each knife, in place of the one long lunge
  move(p,t){p.dx=keys(t,[[0,0],[.16,-3],[.26,8],[.36,7],[.52,1],[.6,-2],[.7,10],[.8,9],[1.100,0]]);p.lean=keys(t,[[0,0],[.16,-.07],[.26,.13],[.36,.11],[.52,0],[.6,-.06],[.7,.15],[.8,.13],[1.100,0]]);p.r=keys(t,[[0,0],[.16,-.5],[.26,.6],[.52,0],[.6,-.5],[.7,.6],[1.100,0]])},
  cols:(T,P,Q)=>[[T,3],[Q,2.800],[WOOD,2.500],[ST2,1.500],[I,1.500],[GOLD,.6]],
draw(z){const{M:MS,t,p,T,Q,dd,at,ab,w,lag,B:B0,dab}=z,c=z.c;
  const knife=(B,b)=>{if(MS)inkAura(c,[b(8),b(34)].map(q=>B==z.Bm?q:z.R(q)),VIO,24);B(N,12,[b(4),b(20),b(43)],30,'b');B(MS?'#d9c8ff':BLADE,8,[b(5),b(20),b(39)],31,'b');B(WOOD,6,[b(-8),b(3)],32,'a');B(GOLD,4.500,[b(4,-7),b(4,7)],33,'a');if(MS&&!dd)inkGlint(c,b(30),10,t,b(0)[0]>0?0:2)};
  if(dd){const u=clamp(dd/.4),v=clamp((dd-.08)/.42);knife(z.Bm,drop(z,v,[-26,6],[-52,78],1.800,1.600));const D0=HOLD&&HOLD.drop;knife(z.Bm,drop(z,u,D0||[34,-2],[52,78],D0?D0[2]:1.200,D0?1.600:1.600+TAU))}
  // Evasion: slips back out of the way and leaves a faint copy behind
  const dg=ab?keys(t,[[0,0],[.24,0],[.4,1],[.95,1],[1.450,0]]):0;const body=(ghost)=>{const B=z.B,W=w*(ghost?0:1);
    const cr=ss(.15,.7,dd),wob=dd?Math.sin(dd*14)*.12*(1-ss(.3,.5,dd)):0;z.lean=p.lean*1.100+.1+wob+cr*.15-(ghost?0:dg*.42);z.down=8+cr*58+(at?4:0);const a=z.a,h=(x,y)=>a(x+6,y+cr*6);
    // cloak, split into two tails
    B(Q,30,[a(-8,-36),a(-24,-2),a(-36+W*.6+lag*.8,30),a(-48+W+lag*1.300,56)],2,'c');B(T,17,[a(-6,-36),a(-17,-2),a(-25+W*.6+lag*.7,32),a(-31+W+lag*1.100,60)],3,'c');
    if(MS&&!ghost)B(CR,3.500,[a(-59+W+lag*1.300,51),a(-46+W+lag*1.200,59),a(-24+W+lag*1.100,62)],4,'a');
    legs(z,{c1:'#4b4470',c2:'#6b6296',b1:WOOD,b2:WOOD,x:15,w:10});
    B('#7a4a35',22,[a(-7,-32),a(-9,6),a(-12,34)],11,'c');B(WOOD,25,[a(5,-33),a(5,6),a(6,36)],12,'c');B(N,2.500,[a(-9,-20),a(16,8)],13,'a');B(GOLD,4,[a(16,-22),a(-10,6)],14,'a');dab(a(3,-8),4,GOLD);B(T,7,[a(-16,14),a(3,19),a(19,13)],15,'a');B(T,6,[a(-6,17),a(-9+W*.3+lag*.3,38)],16,'t');
    if(ghost){const H=[[8,-76],[20,-71],[25,-60],[25,-47],[19,-36],[8,-31],[-5,-32],[-14,-39],[-17,-50],[-17,-58],[-24,-58],[-32,-52],[-31,-63],[-22,-73],[-6,-77]].map(q=>h(...q)),n=H.length;c.fillStyle=T;c.beginPath();for(let i=0;i<=n;i++){const q=H[i%n],r=H[(i+1)%n],m=[(q[0]+r[0])/2,(q[1]+r[1])/2];i?c.quadraticCurveTo(...q,...m):c.moveTo(...m)}c.fill();c.fillStyle=N;c.beginPath();c.ellipse(...h(7,-52),12,14,0,0,TAU);c.fill();return}
    // hood with a drooping point, and a mask over the lower half
    z.face((x,y)=>h(x*1.050+2,y-54),1,{back:Q,rim:T,trim:MS?GOLD:0});B(Q,14,[h(-8,-42),h(7,-37),h(20,-44)],28,'m');B(N,1.600,[h(-6,-47),h(7,-43),h(19,-49)],29,'a')};
  if(dg>0&&dg<=1.100){const f=FINE;FINE=false;c.globalAlpha=.34*dg;body(true);c.globalAlpha=1;FINE=f}c.save();c.translate(-dg*34,-Math.sin(dg*PI)*16);body(false);
  // two small stabs, the front knife down and then the back knife forward, with a clear gap between
  const a=z.a,B=B0,s1=at?keys(t,[[0,0],[.16,-.5],[.26,1],[.36,.85],[.52,0]]):0,s2=at?keys(t,[[0,0],[.48,0],[.6,-.6],[.7,1],[.8,.85],[1.050,0]]):0,S=a(11,-26),S2=a(-10,-26);
  if(!dd){const kn=HOLD&&HOLD.kn||[[0,0,held(0,0,.95).sw],[0,0,1.8]],H2=[S2[0]+mix(-13+kn[1][0],45,Math.max(0,s2))+Math.min(0,s2)*18,S2[1]+mix(30+kn[1][1],7,Math.max(0,s2))],tuck=Math.max(0,s2),H=[S[0]-tuck*27+mix(21+kn[0][0],38,Math.max(0,s1))+Math.min(0,s1)*22,S[1]+tuck*17+mix(22+kn[0][1],kn[0][3]?18:6,Math.max(0,s1))+(kn[0][3]?Math.min(0,s1)*40:0)];
    for(const[s,H0]of[[s2,H2],[s1,H]])if(s>.5){c.globalAlpha=(s-.5)*1.600;B(T,9,H0==H&&kn[0][3]?[[H0[0]+13,H0[1]+22],[H0[0]+12,H0[1]-4],[H0[0]+4,H0[1]-26]]:[[H0[0]+44,H0[1]-3],[H0[0]+10,H0[1]-9],[H0[0]-16,H0[1]-8]],72,'t');c.globalAlpha=1}
    upsized(c,H2,()=>knife(B,z.along(H2,mix(kn[1][2]+Math.sin(t*2.6)*.05,1.540,Math.max(0,s2)))));z.limb(S2,elbow(...S2,...H2,24,1),H2,'#6b6296',12,WOOD,36);
    upsized(c,H,()=>knife(B,z.along(H,mix(kn[0][2]+Math.sin(t*2.6)*.05-(kn[0][3]?0:dg*.7),kn[0][3]||1.540,Math.max(0,s1)))));z.limb(S,elbow(...S,...H,23,1),H,'#6b6296',12,WOOD,40)}
  else{for(const s of[-1,1]){const S=a(s*12,-22),H=HOLD&&HOLD.drop?letGo(s>0?a(53,-19):a(-23,4),a(s*26,18),dd):a(s*26,18);z.limb(S,elbow(...S,...H,20,1),H,'#6b6296',12,WOOD,40+s)}}c.restore()},
fx({c,t,at,ab,T,foe}){if(at){HOLD&&HOLD.kn&&HOLD.kn[0][3]?spark(c,70,33,(t-.25)/.2,'#fff6dc',7,18):spark(c,84,-12,(t-.25)/.2,'#fff6dc',7,18);spark(c,86,-15,(t-.69)/.22,T,7,20)}if(!ab)return;const F=inkTeam(!foe).T,u=(t-.24)/.44;
  if(u>0&&u<1){const x=mix(124,-70,u),y=mix(-44,16,u);c.globalAlpha=ss(0,.15,u)*(1-ss(.75,1,u));brush(c,F,15,[[x,y],[x+22,y-8],[x+56,y-18]],3,'t');brush(c,'#ffffff',5,[[x+3,y-1],[x+18,y-6],[x+34,y-11]],4,'t');c.globalAlpha=1}}});
}
usePicks();

// The support class in ink: Herald, Warden, Acolyte, Beacon. The Medic is in ink-units.js.
{const{unit,hand,spark,legs,robe,topple,drop,shape,orb,aura}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',CY='#9fe0ff',PINK='#ff7fae',LV='#b48ad6',LD='#8560b0',LL='#d3b4ea',TE='#3f9a94',TD='#2b6f72',SUN='#ffd98a';
const ring=(z,P,col,wd,s)=>{z.B(N,wd+3,P,s,'a');z.B(col,wd,P,s+1,'a')};
const heart=(x,y,r,an=0)=>{const o=[];for(let i=0;i<20;i++){const e=i/20*TAU,X=Math.sin(e)**3*r,Y=-(13*Math.cos(e)-5*Math.cos(2*e)-2*Math.cos(3*e)-Math.cos(4*e))/16*r;o.push([x+X*Math.cos(an)-Y*Math.sin(an),y+X*Math.sin(an)+Y*Math.cos(an)])}return o};
const plus=(c,x,y,r,col)=>{c.fillStyle=col;c.fillRect(x-r,y-r*.32,r*2,r*.64);c.fillRect(x-r*.32,y-r,r*.64,r*2)};
const note=(c,x,y,s,col)=>{c.save();c.fillStyle=c.strokeStyle=col;c.lineWidth=2.200*s;c.lineCap='round';c.beginPath();c.ellipse(x,y,4*s,3*s,-.4,0,TAU);c.fill();c.beginPath();c.moveTo(x+3.500*s,y-1);c.lineTo(x+3.500*s,y-14*s);c.quadraticCurveTo(x+6*s,y-9*s,x+10*s,y-9*s);c.stroke();c.restore()};

// HERALD: a big soft beret with a feather, a quartered tabard, and a long trumpet with a flag on it.
unit('inkHerald',{gild:{[GOLD]:CR},size:1,wide:42,melt:[1.150,1.050],px:14,prx:70,seed:24,reach:112,tall:112,cols:(T,P,Q)=>[[T,3],[P,2.500],[Q,2.500],[I,2],[GOLD,2],[G,1]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const horn=(B,b,f=0)=>{const F=(d,e)=>{const q=b(d);return[q[0]+e*.12+f*e*.05,q[1]+e]};if(f!==null){shape(z,[F(12,2),F(44,2),F(43+f*.4,33),F(28+f*.3,27),F(13+f*.5,34)],T,B==z.Bm,5);B(GOLD,3,[F(13,6),F(43,6)],28,'a');shape(z,[0,1,2,3,4,5,6,7,8,9].map(i=>{const e=i/10*TAU,r=i%2?2.800:6.500;return F(28+Math.sin(e)*r+f*.2,16-Math.cos(e)*r)}),MS?GP:'#f4ead9',B==z.Bm,0)}
    B(N,9,[b(-4),b(52)],30,'a');B(N,30,[b(75),b(66),b(48)],31,'t');B(MS?GP:GOLD,5.500,[b(-3),b(52)],32,'a');B(MS?GP:GOLD,25,[b(72.500),b(64),b(49)],33,'t');B('#9a5f22',18,[b(74),b(70)],34,'t');B(N,8,[b(-7),b(-3)],35,'r');B(I,5,[b(-6.500),b(-3.500)],36,'r')};
  // the last note falls flat: the trumpet drops, she turns away and faints over it
  const fl=bounce((dd-.5)/.6),u0=clamp((dd-.12)/.42);if(dd)topple(z,fl,1,28,84);z.lean=p.lean*.9+(dd?-.18*ss(0,.3,dd)*(1-ss(.4,.6,dd)):ab?-.1*g:0);const a=z.a,h=(x,y)=>a(x+4,y);
  if(dd)horn(z.Bm,drop(z,u0,[14,-22],[-16,77],.95,1.570+TAU),u0<1?0:null);
  const C1=MS?WH:Q,u=w*.8+lag;B(C1,34,[a(-8,-37),a(-22,0),a(-33+u*.6,38),a(-41+u,69)],2,'c');B(MS?GP:GOLD,4.500,[a(-58+u,63),a(-40+u,74),a(-20+u*.8,72)],3,'a');
  legs(z,{c1:ST2,c2:I});
  // quartered tabard
  B(P,25,[a(-7,-34),a(-9,4),a(-12+w*.2+lag*.2,50)],11,'c');B(T,25,[a(8,-34),a(9,4),a(12+w*.2+lag*.1,50)],12,'c');B(T,19,[a(-9,14),a(-12+w*.2+lag*.2,49)],13,'a');B(P,19,[a(10,14),a(13+w*.2+lag*.1,49)],14,'a');B(GOLD,5,[a(-26+w*.2+lag*.2,49),a(0,55),a(27+w*.2,49)],15,'a');B(GOLD,6,[a(-18,12),a(1,16),a(21,11)],16,'a');
  z.face((x,y)=>h(x+1,y-52),1,{back:G,rim:I});B(GOLD,5.500,[a(-13,-35),a(4,-29),a(19,-35)],29,'m');
  // beret and feather
  const wf=w*.7+lag;B(MS?GP:P,12,[h(-14,-78),h(-31,-94),h(-45+wf*.5,-113),h(-41+wf,-129)],40,'k');B(G,1.600,[h(-15,-79),h(-31,-95),h(-43+wf*.7,-118)],41,'t');
  B(N,43,[h(-35,-83),h(-4,-91),h(33,-77)],42,'d');B(MS?GP:T,37,[h(-33,-83),h(-4,-91),h(31,-77)],43,'d');B(MS?GD:Q,12,[h(-27,-79),h(-6,-79),h(15,-76)],44,'t');B(MS?CR:GOLD,8,[h(-22,-69),h(2,-76),h(26,-70)],45,'a');dab(h(-13,-77),5.500,N);dab(h(-13,-77),3.800,GOLD);
  // trumpet: at rest, thrown forward to blast, held high for Rally
  const up=at?keys(t,[[0,0],[.28,.35],[.42,1],[.75,1],[1.100,0]]):g,toot=at?keys(t,[[0,0],[.4,0],[.46,1],[.72,.7],[.85,0]]):ab?g*(.6+.4*Math.sin(t*16)):0,mouth=h(20,-41),rest=a(12,-5),W=[mix(rest[0],mouth[0],Math.min(1,up)),mix(rest[1],mouth[1],Math.min(1,up))],sw=mix(1.020+Math.sin(t*2.6)*.03,ab?.98:1.480,Math.min(1,up))+z.lean,b=z.along(W,sw);z.toot=toot;
  const S=a(12,-27),S2=a(-10,-27),H=dd?a(26,10):b(31),H2=dd?a(-24,14):b(8);
  z.limb(S2,elbow(...S2,...H2,24,1),H2,P,13,GOLD,46);z.limb(S,elbow(...S,...H,24,1),H,T,13,GOLD,50);
  // the horn and its flag go in front of both arms
  if(!dd){if(MS)aura(z,[b(48),b(72)],'#ffe58a',46);horn(B,b,lag*.5+w+toot*3);if(MS)inkGlint(c,b(70,-8),13,t,0);for(const d of[8,31])for(const e of[-3,2.500])for(const[wd,col]of[[7,N],[4.200,I]])B(col,wd,[b(d+e,-5),b(d+e,.5)],52,'r')}z.bell=b(78)},
fx({c,t,at,ab,T,bell}){if(at)for(let i=0;i<3;i++){const u=(t-.42-i*.08)/.42;if(u<=0||u>=1)continue;c.globalAlpha=1-u;c.strokeStyle=i==1?'#fff6dc':T;c.lineWidth=5*(1-u)+1.500;c.lineCap='round';c.beginPath();c.ellipse(bell[0]-4+u*30,bell[1],7+u*12,14+u*34,0,-1.200,1.200);c.stroke()}
  if(ab)for(let i=0;i<7;i++){const u=(t-.36-i*.1)/.7;if(u<=0||u>=1)continue;const x=bell[0]+4+u*(18+rnd(i)*30),y=bell[1]-u*(20+rnd(i*3)*34)+Math.sin(u*7+i)*5;c.globalAlpha=Math.sin(u*PI);note(c,Math.min(x,112),y,.8+rnd(i)*.5,i%3?GP:T)}c.globalAlpha=1}});

// WARDEN: an old wizard. A tall crooked hat, a long pale scarf hanging where a beard would, a staff with a ward crystal.
unit('inkWarden',{gild:{[GOLD]:CR,[WOOD]:GD},size:1,wide:44,melt:[1.200,1.050],px:0,prx:68,seed:27,reach:165,tall:165,cols:(T,P,Q)=>[[T,4],[Q,3],[I,2.500],[G,1.300],[WOOD,1.200],[CY,1.200]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.4],[.43,1],[.62,.9],[1.100,0]]):0;
  const staff=(B,b,lit)=>{B(N,10,[b(-62),b(-10,1),b(60)],30,'a');B(WOOD,6.500,[b(-61),b(-10,1),b(59)],31,'a');B(WOOD,5,[b(52),b(62,-11),b(76,-10)],32,'t');B(WOOD,5,[b(52),b(62,11),b(76,10)],33,'t');const K=[b(94),b(82,8.500),b(68,6),b(62),b(68,-6),b(82,-8.500)];shape(z,K,lit?CY:'#75648c',B==z.Bm,5);shape(z,[b(94),b(82,-8.500),b(68,-6),b(76,-1)],lit?'#e6f8ff':'#9382aa',B==z.Bm,0)};
  if(MS)for(let i=0;i<2;i++){c.save();c.globalAlpha=(.5-i*.15)*(1-ss(0,.4,dd));c.strokeStyle=CY;c.lineWidth=2.500;c.setLineDash([16,7]);c.lineDashOffset=t*(i?-14:18);c.beginPath();c.arc(-2,-8,62+i*13,0,TAU);c.stroke();c.restore()}
  // the crystal goes dark and the old wizard sinks down inside the robe until only the hat shows
  const k=ss(.35,1.050,dd);z.lean=p.lean*.8+.02+(dd?Math.sin(dd*9)*.05*(1-k):0);z.down=k*66-g*2;const a=z.a,h=(x,y)=>a(x+3,y+k*8);
  if(dd)staff(z.Bm,drop(z,ss(.2,.75,dd),[33,2],[8,77],.04,1.560),dd<.22+.04*Math.sin(dd*60));
  robe(z,Q,T,T,GOLD,{shoe:'#7a4a35',s:1.050});B(Q,3,[a(8,-10),a(12,28),a(15+w*.2,60)],16,'t');
  for(const[x,y,r]of[[-19,28,3],[20,18,2.500],[-10,50,2.200],[24,48,2.800]])dab(a(x+lag*.3,y),r,GOLD);
  B(WOOD,6.500,[a(-17,9),a(1,14),a(20,8)],17,'a');
  // the hat needs no hair under it: a wrap, then the face
  z.face((x,y)=>h(x+1,y-46),1,{back:ST2,rim:G});
  // scarf: wound round, then three long tails to the waist
  for(const[x,l,s]of[[-7,20,18],[14,17,19],[3,33,20]])B(s==19?G:I,15,[h(x*.6+4,-31),a(x+3,-10),a(x+2+w*.5+lag*.5,l)],s,'c');for(const[x,l]of[[-9,20],[1,33],[12,17]])B(G,3,[a(x+w*.5+lag*.5,l-3),a(x+w*.6+lag*.6,l+7)],21+l,'t');B(G,13,[h(-16,-39),h(4,-29),h(22,-38)],24,'m');B(I,11,[h(-15,-34),h(6,-25),h(22,-33)],25,'m');
  // hat
  const d=lag*.6+w*.5;B(N,47,[h(-3,-70),h(-6,-88),h(-15+d*.4,-109),h(-37+d,-125)],40,'t');B(T,42,[h(-3,-69),h(-6,-88),h(-15+d*.4,-108),h(-35+d,-123)],41,'t');B(Q,13,[h(-15,-72),h(-17,-88),h(-23+d*.4,-106)],42,'t');B(N,17,[h(-47,-60),h(-18,-70),h(6,-72),h(48,-61)],43,'m');B(T,13,[h(-45,-60),h(-18,-70),h(6,-72),h(46,-61)],44,'m');B(GOLD,7,[h(-22,-75),h(1,-80),h(24,-74)],45,'a');
  {const m=h(-5,-94);c.save();c.fillStyle=MS?CR:GOLD;c.beginPath();const q=z.R(m);c.arc(q[0],q[1],6.500,.6,5.100);c.arc(q[0]+3,q[1]-1,5,4.700,.9,true);c.fill();c.restore()}
  // staff arm, in front of the hat
  const S=a(12,-24),S2=a(-10,-24),H=[S[0]+mix(23,37,go)+g*5,S[1]+27-go*18-g*22],sw=.05+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.45],[.43,.85],[.62,.8],[1.100,0]]):0)-g*.04,b=z.along(H,sw),H2=a(-20+g*2,8-g*6);
  z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,15,GOLD,46);
  if(!dd){const q=z.R(b(78));orb(c,...q,MS?40:26+g*22+go*12,CY,MS?.6:.35+g*.35+go*.3);staff(B,b,1);if(MS)inkGlint(c,b(84,-3),13,t,0)}
  z.limb(S,elbow(...S,...(dd?a(30,20):H),23,1),dd?a(30,20):H,T,16,GOLD,50);z.tip=b(80)},
fx({c,t,at,ab,T,g,tip}){
  if(at){const u=(t-.42)/.36;if(u>0&&u<1){const x=mix(tip[0],122,u),y=mix(tip[1],-6,u);c.globalAlpha=1-ss(.75,1,u);brush(c,CY,13,[[x,y],[x-16,y-4],[x-40,y-9]],3,'t');orb(c,x,y,16,'#ffffff',.9*(1-u*.5));c.globalAlpha=1}spark(c,tip[0],tip[1],(t-.42)/.3,CY,8,28)}
  // Barrier: a wall of light in front
  if(ab&&g>.05){const s=Math.min(1,g),x=92,ry=74*s,rx=17*s;c.save();const q=c.createLinearGradient(x-rx,0,x+rx,0);q.addColorStop(0,CY+'22');q.addColorStop(1,CY+'aa');c.globalAlpha=s*.8;c.fillStyle=q;c.beginPath();c.ellipse(x,10,rx,ry,0,0,TAU);c.fill();c.globalAlpha=s;c.strokeStyle='#e6f8ff';c.lineWidth=3;c.stroke();c.lineWidth=1.500;c.globalAlpha=s*.6;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(x-rx*.7,10+i*24*s);c.lineTo(x,10+(i+.5)*24*s);c.lineTo(x+rx*.7,10+i*24*s);c.stroke()}c.restore();const v=(t-.4)%.6/.6;c.globalAlpha=(1-v)*s*.7;c.strokeStyle=CY;c.lineWidth=2;c.beginPath();c.ellipse(x,10,rx*(1+v*.5),ry*(1+v*.14),0,0,TAU);c.stroke();c.globalAlpha=1}}});

// THE FIRST ACOLYTE, kept but not used (the Barrel friar in ink-acolytes.js is the one now): a lilac robe with a white stole, a heart-shaped headdress with a long coloured veil, a staff with a heart crystal.
// Lilac and the two-lobed headdress keep her apart from the Medic, who is the white one.
unit('inkAcolyteLilac',{gild:{[LL]:CR,[LV]:GP,[LD]:GD},size:1,wide:42,melt:[1.250,1.050],px:0,prx:62,seed:30,reach:165,tall:200,cols:(T,P,Q)=>[[LV,4],[LD,2.500],[T,2.500],[Q,1.500],[PINK,1.300],[I,1],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.3],[.43,1],[.62,.9],[1.100,0]]):0;
  const staff=(B,b,gem=1)=>{B(N,8,[b(-58),b(66)],30,'a');B(GOLD,4.800,[b(-57),b(65)],31,'a');B(GOLD,4.500,[b(66),b(74,-13),b(88,-13)],32,'t');B(GOLD,4.500,[b(66),b(74,13),b(88,13)],33,'t');if(gem){const q=b(82);shape(z,heart(q[0],q[1],11),PINK,B==z.Bm,5);shape(z,heart(q[0]-3,q[1]-3,4),'#ffd0e2',B==z.Bm,0)}};
  // kneels, bows, and the heart floats up out of the staff and goes out
  const kn=ss(.15,.7,dd);z.lean=p.lean*.8+kn*.24+(ab?-.07*g:0);z.down=kn*34-g*2;const a=z.a,h=(x,y)=>a(x+3+kn*6,y+kn*9);
  if(MS&&dd<.5){const q=h(0,-52);c.globalAlpha=1-dd*2;for(let i=0;i<12;i++){const e=i/12*TAU+t*.15,L=i%2?64:54;c.strokeStyle='#ffe9a8';c.lineWidth=2.400;c.globalAlpha=.45*(1-dd*2);c.beginPath();c.moveTo(q[0]+Math.cos(e)*46,q[1]+Math.sin(e)*46);c.lineTo(q[0]+Math.cos(e)*L,q[1]+Math.sin(e)*L);c.stroke()}c.globalAlpha=1}
  // veil down the back
  B(Q,24,[h(-14,-84),h(-20,-56),a(-22,-26),a(-27+w*.4+lag*.5,8),a(-33+w+lag,42)],2,'c');B(T,19,[h(-12,-86),h(-15,-56),a(-16,-26),a(-20+w*.4+lag*.5,10),a(-24+w+lag*.9,46)],3,'c');
  robe(z,LD,LV,LV,GOLD,{shoe:'#7a4a35',s:.94});
  B(I,9,[a(-3,-30),a(-3,0),a(-6+w*.2+lag*.2,40)],16,'a');B(I,9,[a(12,-30),a(13,0),a(15+w*.2+lag*.1,40)],17,'a');B(GOLD,4,[a(-11+w*.2+lag*.2,35),a(-1+w*.2+lag*.2,36)],18,'a');B(GOLD,4,[a(10+w*.2,36),a(20+w*.2,35)],19,'a');B(GOLD,5,[a(-14,2),a(3,6),a(18,1)],20,'a');
  // the headdress: a padded heart with a gold edge, standing up behind the hood
  const hd=r=>heart(0,0,r).map(q=>h(3+q[0],-88+q[1]));shape(z,hd(28),MS?CR:GOLD,false,5);shape(z,hd(23),LV,false,0);B(LL,5,[h(-14,-90),h(-11,-99),h(-4,-101)],38,'t');B(LL,4,[h(11,-101),h(18,-100),h(21,-95)],39,'t');
  z.face((x,y)=>h(x+1,y-53),1.050,{back:LD,rim:LL});
  B(GOLD,5,[h(-17,-66),h(3,-74),h(22,-65)],41,'m');dab(h(6,-74),5,N);dab(h(6,-74),3.500,PINK);
  if(MS){const C=[];for(let i=0;i<=12;i++){const e=i/12*TAU;C.push(h(3+Math.cos(e)*21,-124+Math.sin(t*2.6)*1.500+Math.sin(e)*5))}aura(z,C,'#ffe58a',16);ring(z,C,GP,4.500,83)}
  const S=a(11,-26),S2=a(-9,-26),H=dd?[mix(a(32,2)[0],36,kn),mix(2,26,kn)]:[S[0]+mix(33,38,go),S[1]+28-go*14-g*16],sw=.04+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.5],[.43,.95],[.62,.9],[1.100,0]]):0),tp=bounce((dd-.75)/.4),b=dd?z.along([36+tp*2,mix(22,78,tp)],mix(.02,-1.560,tp)):z.along(H,sw),H2=mix2(a(-18,8),a(16,-6),g);
  const gx=z.R(b(82));if(!dd){orb(c,...gx,26+g*14+go*12,PINK,.4+g*.25+go*.3);if(MS)orb(c,...gx,40,'#ffb3d0',.5)}
  staff(dd?z.Bm:B,b,dd<.5);if(MS&&!dd)inkGlint(c,b(86,-3),12,t,0);
  z.limb(S2,elbow(...S2,...H2,22,1),H2,LL,14,GOLD,46);if(tp<.3)z.limb(S,elbow(...S,...H,23,1),H,LL,14,GOLD,50);else z.limb(S,elbow(...S,...a(18,2),20,1),a(18,2),LL,14,GOLD,50);z.tip=b(82);z.chest=a(16,-10)},
fx({c,t,at,ab,dd,g,T,tip,chest,B}){
  const hrt=(x,y,r,o)=>{c.globalAlpha=o;c.fillStyle=PINK;c.beginPath();heart(x,y,r).forEach(q=>c.lineTo(...q));c.fill();c.globalAlpha=o*.8;c.fillStyle='#ffe2ee';c.beginPath();heart(x-r*.25,y-r*.25,r*.35).forEach(q=>c.lineTo(...q));c.fill();c.globalAlpha=1};
  if(dd>=.5&&dd<1.700){const u=(dd-.5)/1.200,x=38+Math.sin(u*7)*6,y=-62-u*42,o=1-ss(.55,1,u);orb(c,x,y,24,PINK,.5*o);hrt(x,y,11*(1-u*.3),o)}
  if(at){const u=(t-.42)/.38;if(u>0&&u<1){const x=mix(tip[0],120,u),y=mix(tip[1],-10,u);orb(c,x,y,22,PINK,.6*(1-u));hrt(x,y,11,1-ss(.7,1,u))}spark(c,tip[0],tip[1],(t-.42)/.3,'#ffd0e2',8,26)}
  // Lifebond: a thread of light out of the heart to the one in front
  if(ab&&t>.28&&t<1.350){const o=ss(.28,.42,t)*(1-ss(1.100,1.350,t)),e=ss(.28,.6,t),pt=u=>[mix(chest[0],118,u),chest[1]-Math.sin(u*PI)*34+Math.sin(u*9-t*9)*3];c.save();c.lineCap='round';for(const[l,col,k]of[[9,PINK,.35],[3.500,'#ffe2ee',.95]]){c.globalAlpha=o*k;c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let i=0;i<=24;i++)c.lineTo(...pt(i/24*e));c.stroke()}c.restore();for(let i=0;i<3;i++){const u=(t*1.100+i/3)%1;if(u<e)hrt(...pt(u),6+2*Math.sin(u*PI),o)}orb(c,...chest,30,PINK,.5*o)}}});

// BEACON: a traveller in a deep green hood with a braided cord, carrying a lantern on a crook.
unit('inkBeacon',{gild:{[WOOD]:GP,[GOLD]:CR},size:1,wide:42,melt:[1.150,1.050],px:10,prx:68,seed:33,reach:118,tall:118,cols:(T,P,Q)=>[[TE,3],[TD,2.500],[T,3],[P,1.500],[GOLD,2],[WOOD,1.500]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.3],[.43,1],[.62,.9],[1.100,0]]):0,lit=dd?Math.max(0,(1-ss(.1,.6,dd))*(.7+.3*Math.sin(dd*50))):1;
  // the lantern: its own little swing, its own light
  const lamp=(q,an,on,M)=>{const f=(x,y)=>[q[0]+x*Math.cos(an)-y*Math.sin(an),q[1]+x*Math.sin(an)+y*Math.cos(an)],Z=M(f(0,17));if(on>0)orb(c,...Z,(MS?58:40)+g*26+go*14+Math.sin(t*9)*2,SUN,(.65+.2*g)*on);const D=(col,wd,P,s,pr)=>brush(c,col,wd,P.map(M),s,pr);
    D(N,4,[f(0,0),f(0,6)],1,'a');D(N,25,[f(0,5),f(0,30)],2,'r');D(on>.15?'#ffd75a':'#5a4a6a',19,[f(0,8),f(0,27)],3,'r');if(on>.15){D('#fff6dc',7,[f(0,24),f(0,18),f(0,11)],4,'t')}for(const x of[-9.500,0,9.500])D(x?WOOD:N,x?3:1.600,[f(x,8),f(x,28)],5+x,'r');D(WOOD,6,[f(-13,29),f(13,29)],8,'a');D(WOOD,8,[f(-11,7),f(0,3),f(11,7)],9,'m')};
  const fl=bounce((dd-.55)/.6);if(dd)topple(z,fl,1,30,80);z.lean=p.lean*.9+(dd?Math.sin(dd*10)*.1*(1-ss(.4,.6,dd)):-.05*g);z.down=-g*2;const a=z.a,h=(x,y)=>a(x+3,y);
  if(MS&&dd<.5){for(let i=0;i<12;i++){const e=i/12*TAU+t*.12,L=i%2?88:76;c.globalAlpha=.4*(1-dd*2);c.strokeStyle='#ffe58a';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(Math.cos(e)*62,-14+Math.sin(e)*62);c.lineTo(Math.cos(e)*L,-14+Math.sin(e)*L);c.stroke()}c.globalAlpha=1}
  const crook=(B,b)=>{B(N,10,[b(-64),b(44),b(60,3),b(68,13),b(62,25),b(54,27)],30,'a');B(WOOD,6.500,[b(-63),b(44),b(60,3),b(68,13),b(62,25),b(55,27)],31,'a')};
  if(dd){const u=clamp((dd-.1)/.4);crook(z.Bm,drop(z,u,[30,2],[-26,79],.03,-1.560));const v=clamp((dd-.1)/.42),e=clamp((dd-.52)/.6);lamp([mix(57,64,v)+ss(0,1,e)*18,mix(-58,58,v*v)-Math.abs(Math.sin(e*PI*2))*6*(1-e)],v*.5+ss(0,1,e)*1.100,lit,q=>q)}
  // cloak
  B(TD,36,[a(-8,-36),a(-23,0),a(-34+w*.5+lag*.7,36),a(-41+w+lag,68)],2,'c');
  robe(z,Q,T,T,P,{shoe:'#7a4a35',s:.92});B(P,9,[a(4,18),a(6,40),a(8+w*.2,62)],16,'a');B(WOOD,7,[a(-16,6),a(2,11),a(19,5)],17,'a');dab(a(4,9),4.500,N);dab(a(4,9),3.200,GOLD);
  B(TE,16,[a(-14,-37),a(-21,-8),a(-27+w*.4+lag*.5,34)],18,'c');B(TE,24,[a(-18,-33),a(2,-26),a(20,-32)],19,'m');
  z.face((x,y)=>h(x+1,y-53),1.050,{back:TD,rim:TE,trim:GOLD});
  // the braided cord, with a tassel
  for(let i=0;i<5;i++)dab(a(-14+Math.sin(i*1.500)*1.500+w*.15*i,-24+i*9),5.200-i*.35,N);for(let i=0;i<5;i++)dab(a(-14+Math.sin(i*1.500)*1.500+w*.15*i,-24+i*9),3.900-i*.3,i%2?GOLD:'#e8794a');B('#e8794a',7,[a(-14+w*.6,18),a(-15+w*.8+lag*.3,31)],25,'c');
  const S=a(11,-26),S2=a(-9,-26),H=[S[0]+mix(20,34,go)+g*2,S[1]+28-go*16-g*24],sw=.03+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.4],[.43,.55],[.62,.5],[1.100,0]]):0),b=z.along(H,sw),H2=a(-20,10-g*10);
  z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,13,P,46);
  if(!dd){crook(B,b);const q=b(54,27);lamp(q,-(at?keys(t-.06,[[0,0],[.3,-.4],[.43,1.100],[.62,.2],[.8,-.3],[1.100,0]]):Math.sin(t*2.6+.8)*.08),1,z.R);if(MS)inkGlint(c,[q[0]+5,q[1]+14],14,t,0)}
  z.limb(S,elbow(...S,...(dd?a(26,14):H),23,1),dd?a(26,14):H,T,13,P,50);const q=b(54,27);z.tip=[q[0],q[1]+17]},
fx({c,t,at,ab,T,tip}){
  if(at){const u=(t-.4)/.5;if(u>0&&u<1){c.globalAlpha=(1-u)*.8;const X=tip[0],Y=tip[1],q=c.createLinearGradient(X,0,X+60,0);q.addColorStop(0,'#ffe9a8');q.addColorStop(1,'#ffe9a800');c.fillStyle=q;c.beginPath();c.moveTo(X,Y-4);c.lineTo(X+70,Y-34);c.lineTo(X+70,Y+44);c.lineTo(X,Y+6);c.fill();c.globalAlpha=1}spark(c,...tip,(t-.4)/.34,'#fff6dc',10,36)}
  // Relay: a light comes in from behind, passes through the lantern and leaves bigger
  if(ab){const one=(x,y,r,o)=>{orb(c,x,y,r*2.600,SUN,.7*o);c.globalAlpha=o;c.fillStyle='#fff6dc';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=1},u=(t-.12)/.4,v=(t-.62)/.42;if(u>0&&u<1)one(mix(-116,tip[0],u),mix(-6,tip[1],u)-Math.sin(u*PI)*44,6,ss(0,.2,u));spark(c,...tip,(t-.5)/.34,'#fff6dc',10,38);if(v>0&&v<1)one(mix(tip[0],122,v),mix(tip[1],-8,v)-Math.sin(v*PI)*20,11,1-ss(.8,1,v))}}});
function mix2(a,b,k){return[mix(a[0],b[0],k),mix(a[1],b[1],k)]}
}

// The trade class in ink: Merchant, Hoarder, Bounty hunter, Tax collector, Golden golem.
Object.assign(DK,{'#f7c545':'#c07a1e','#e0a234':'#93591a','#ffd75a':'#d08a26','#ffd3df':'#d98aa4'});
{const{unit,swing,hand,spark,legs,robe,topple,drop,shape,orb,aura,coin,lump}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',BR='#7a4a35',FUR='#a9805c',PK='#f2a0b8',PD='#d9789a',PL='#ffd3df';
// a thing hanging from (x,y): an=0 hangs straight down
const hang=(x,y,an)=>(f,s=0)=>[x+Math.sin(an)*f+Math.cos(an)*s,y+Math.cos(an)*f-Math.sin(an)*s];
// coins thrown from one point to the floor. u: seconds since they left
const spill=(c,x,y,u,n,vx,vy,s=0)=>{if(u<=0)return;for(let i=0;i<n;i++){const X=vx*(.35+rnd(i+s)*.9),Y=-vy*(.5+rnd(i*3+s)*.7),T1=(-Y+Math.sqrt(Y*Y+4*150*Math.max(1,79-y)))/300,k=Math.min(u,T1);coin(c,x+X*k,y+Y*k+150*k*k,4.600,u<T1?u*14+i:1.250)}};

// MERCHANT: a headscarf knotted at the back, an apron with a full pocket, a pack taller than the shoulders, a bag of coins.
unit('inkMerchant',{gild:{[I]:GP,[WOOD]:GD,[GOLD]:CR},size:1,wide:46,melt:[1.150,1.050],px:-4,prx:78,seed:36,reach:134,tall:134,cols:(T,P,Q)=>[[T,3],[Q,2.500],[I,2.500],[WOOD,3],[P,1],[GOLD,1.200]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,TT=MS?(z.foe?'#ff4f45':'#4aa3ff'):T;
  const bag=(B,x,y,an)=>{const f=hang(x,y,an);B(N,29,[f(6),f(20),f(35)],30,'d');B(WOOD,25,[f(7),f(20),f(33)],31,'d');B(N,9,[f(-3),f(6)],32,'a');B(WOOD,7,[f(-5),f(5)],33,'t');B(GOLD,4,[f(5,-6),f(5,6)],34,'a');B(GOLD,8,[f(21,-3.500),f(21,3.500)],35,'d')};
  const pack=(B,q)=>{B(N,40,[q(0,-26),q(0,26)],20,'r');B(WOOD,35,[q(0,-24),q(0,24)],21,'r');B(BR,30,[q(-1,-17),q(-1,-4)],22,'a');B(GOLD,5,[q(-1,-8),q(-1,2)],23,'a');B(BR,20,[q(1,10),q(1,20)],24,'a');for(const x of[-13,12])B(BR,4,[q(x,-24),q(x,24)],25+x,'a');B(N,17,[q(-22,-32),q(22,-32)],26,'r');B(P,13,[q(-20,-32),q(20,-32)],27,'r');B(TT,8,[q(-20,-32),q(20,-32)],28,'a')};
  // the straps go: the pack drops off behind, the bag bursts, and down onto the seat
  const k=ss(.3,.75,dd),u=clamp((dd-.05)/.4);z.lean=p.lean*.9-k*.3-(ab?.05*g:0);z.down=k*40;const a=z.a,h=(x,y)=>a(x+4-k*4,y+k*2);
  if(dd){const A=[mix(-31,-66,u),mix(-10,54,u*u)],an=-u*.5;pack(z.Bm,(x,y)=>[A[0]+x*Math.cos(an)-y*Math.sin(an),A[1]+x*Math.sin(an)+y*Math.cos(an)])}else pack(B,(x,y)=>a(-31+x+lag*.15,-8+y));
  if(k>.3){B(Q,13,[a(-4,46),[22,70],[40,78]],3,'a');B(BR,11,[[38,80],[46,76],[48,64]],4,'t')}
  robe(z,Q,T,T,MS?GP:P,{shoe:BR,s:.96});B(WOOD,5,[a(-14,-34),a(-12,-14),a(-17,2)],15,'a');
  B(I,17,[a(5,-22),a(5,2)],16,'a');B(I,27,[a(5,6),a(5+w*.2,34),a(6+w*.3+lag*.1,55)],17,'c');B(G,5,[a(-12,7),a(5,11),a(21,6)],18,'a');B(G,17,[a(6+w*.2,25),a(6+w*.2,40)],19,'a');dab(a(3+w*.2,25),4.500,GOLD);dab(a(10+w*.2,24),4.500,MS?GP:GOLD);
  // headscarf: the knot and its two tails
  B(T,10,[h(-17,-58),h(-31,-54+w*.3),h(-43+lag*.7,-40+w)],40,'c');B(Q,9,[h(-17,-56),h(-26,-46),h(-33+lag*.7,-29+w)],41,'c');
  z.face((x,y)=>h(x+1,y-53),1.080,{back:Q,rim:T});dab(h(-18,-57),6.500,N);dab(h(-18,-57),4.800,T);
  for(const[x,y]of[[-9,-70],[-1,-76],[8,-77],[17,-72],[-14,-61]])dab(h(x,y),1.900,I);
  if(MS)for(let i=0;i<6;i++){const q=h(-10+i*6.800,-66+Math.abs(i-2.500)*2.300+Math.sin(t*2.6+i)*.6);coin(c,q[0],q[1],3.600,0)}
  const S=a(11,-26),S2=a(-9,-26),TR={ph:[[0,.75],[.3,2.700],[.43,1.500],[.6,1.150],[1.100,.75]],len:[[0,31],[.3,37],[.43,44],[.6,42],[1.100,31]],sw:[[0,0],[.3,3.900],[.43,1.600],[.6,.4],[1.100,0]]};
  const m=at?swing(TR,t):{ph:.75+g*.35,len:31,sw:Math.sin(t*2.6+.6)*.07},H=dd?a(28,8):hand(S,m),H2=ab?[mix(a(-17,8)[0],a(27,-24)[0],g),mix(a(-17,8)[1],-21,g)]:a(-17,8);
  if(!dd){if(MS){const f=hang(...H,m.sw)(20),q=z.R(f);orb(c,...q,30,'#ffd98a',.5)}bag(B,...H,m.sw);if(MS)inkGlint(c,hang(...H,m.sw)(16,4),12,t,0)}else{const v=clamp((dd-.02)/.3);bag(z.Bm,mix(34,48,v),mix(2,56,v*v),v*.5);spill(c,48,72,dd-.3,9,42,70,3)}
  z.limb(S2,elbow(...S2,...H2,21,1),H2,T,13,P,46);z.limb(S,elbow(...S,...H,23,1),H,T,13,P,50);z.palm=H2;z.bag=hang(...H,m.sw)(4)},
fx({c,t,at,ab,T,palm,bag}){
  if(at){spark(c,96,-18,(t-.42)/.3,'#fff6dc',9,28);if(t>.42&&t<1.050){c.globalAlpha=1-ss(.8,1.050,t);spill(c,92,-18,t-.42,7,34,80,1);c.globalAlpha=1}}
  // Trade: one coin up, three back
  if(ab){const u=(t-.3)/.4;if(u>0&&u<1)coin(c,palm[0]+u*6,palm[1]-8-Math.sin(u*PI/2)*58,6,t*16);spark(c,palm[0]+6,palm[1]-66,(t-.66)/.3,'#fff6dc',9,24);for(let i=0;i<3;i++){const v=(t-.7-i*.1)/.4;if(v>0&&v<1)coin(c,mix(palm[0]+6,bag[0],v)+Math.sin(v*PI)*(14-i*10),mix(palm[1]-66,bag[1],v*v),6,t*15+i)}}}});

// HOARDER: a round pig suit and a piggy bank held tight.
unit('inkHoarder',{gild:{[PK]:GP,[PD]:GD,[PL]:CR},size:.97,wide:48,melt:[1.200,1.050],px:16,prx:78,seed:39,reach:118,tall:134,cols:(T,P,Q)=>[[PK,5],[PD,3],[PL,1.500],[T,1.500],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const bank=(B,x,y,an,s=1)=>{const f=(X,Y)=>[x+(X*Math.cos(an)-Y*Math.sin(an))*s,y+(X*Math.sin(an)+Y*Math.cos(an))*s],D=(q,r,k)=>{q=B==z.Bm?q:z.R(q);c.fillStyle=k;c.beginPath();c.arc(q[0],q[1],r*s,0,TAU);c.fill()};
    for(const X of[-9,8]){B(N,11*s,[f(X,8),f(X,19)],1,'a');B(PD,7.500*s,[f(X,8),f(X,17)],2,'a')}B(N,34*s,[f(-22,0),f(0,0),f(19,0)],3,'d');B(PK,30*s,[f(-20,0),f(0,0),f(17,0)],4,'d');shape(z,[f(-2,-13),f(5,-22),f(9,-11)],PD,B==z.Bm,4);B(N,16*s,[f(17,-1),f(24,-1)],5,'r');B(PD,12*s,[f(17,-1),f(22.500,-1)],6,'r');D(f(10,-5),2.200,N);D(f(20.500,-3.500),1.200,N);D(f(20.500,1.500),1.200,N);B(N,3.500*s,[f(-10,-14),f(-1,-15)],7,'r');B(PL,4*s,[f(-13,-6),f(-6,-9),f(2,-9)],8,'t')};
  const fl=bounce((dd-.4)/.6);if(dd)topple(z,fl,1,27,72);
  const jig=ab?Math.sin(t*38)*g:0,go=at?keys(t,[[0,0],[.3,-1],[.43,1],[.6,.9],[1.100,0]]):0;z.lean=(at?go*.2:p.lean*.8);z.down=at?Math.max(0,go)*5-Math.max(0,-go)*3:ab?Math.abs(jig)*2:0;const a=z.a,h=(x,y)=>a(x+3+jig*.8,y);
  if(MS&&!dd)orb(c,0,-10,100,'#ffd98a',.32);
  B(N,8,[a(-32,16),a(-44,12),a(-46,2),a(-38,0),a(-38,9),a(-50,10+w)],1,'a');B(PD,5,[a(-32,16),a(-44,12),a(-46,2),a(-38,0),a(-38,9),a(-49,10+w)],2,'t');
  for(const[x,k]of[[-15,PD],[15,PK]]){B(k,19,[a(x,44),a(x,58),[x+(x<0?-2:2),77]],5+x,'a');B(BR,16,[[x-3,79],[x+7,79]],6+x,'r');B(N,1.800,[[x+3,75],[x+4,83]],7+x,'a')}
  // the suit
  lump(z,a,0,11,36,51,PK);lump(z,a,9,20,20,31,PL,0);for(const y of[-4,38])dab(a(9,y+w*.1),2.500,GOLD);
  // the hood is the pig's head
  const ear=(s)=>{shape(z,[h(s*10+2,-91),h(s*21+2,-108),h(s*33+2,-101+w*.3),h(s*31+2,-86),h(s*22+2,-78)],s<0?PD:PK,false,5);shape(z,[h(s*17+2,-93),h(s*22+2,-102),h(s*28+2,-97),h(s*26+2,-88)],PL,false,0)};ear(-1);
  lump(z,h,1,-66,31,33,PK);ear(1);
  B(N,21,[h(-4,-81),h(15,-81)],22,'d');B(PD,17,[h(-3,-81),h(14,-81)],23,'d');dab(h(1.500,-81),2.400,N);dab(h(9.500,-81),2.400,N);dab(h(-13,-79),2.600,N);dab(h(22,-79),2.600,N);
  B(N,27,[h(-7,-51),h(9,-50),h(27,-51)],24,'m');z.face((x,y)=>h(x*.95+6,y-52),1);
  B(T,11,[a(-19,-35),a(3,-27),a(24,-35)],25,'m');B(T,9,[a(-14,-31),a(-25,-22),a(-34+lag*.6,-8+w)],26,'c');
  if(MS)shape(z,[h(-13,-98),h(-17,-117),h(-6,-107),h(2,-121),h(10,-107),h(21,-117),h(17,-98)],GOLD,false,5);
  // both arms round the bank
  const C=a(27,4),q=at?[mix(C[0],go<0?6:66,Math.abs(go)),mix(C[1],go<0?-97:2,Math.abs(go))]:[C[0]+jig*3,C[1]-g*16+Math.cos(t*38)*2*g],an=at?(go<0?go*-.0-.5*-go:go*.5):jig*.22+Math.sin(t*2.6)*.03,S=a(17,-22),S2=a(-13,-22);
  const H=dd?a(38,2):[q[0]+10,q[1]+(go<0?14:9)],H2=dd?a(-34,2):[q[0]-15,q[1]+(go<0?14:5)];
  if(!dd||dd<.42){const u=dd?dd/.42:0,A=dd?[mix(27,72,u),4-Math.sin(u*PI)*34+u*u*66]:q;if(MS&&!dd)aura(z,[[A[0]-14,A[1]],[A[0]+14,A[1]]],'#ffe58a',52);z.limb(S2,elbow(...S2,...H2,29,1),H2,PD,16,GOLD,46);bank(dd?z.Bm:B,...A,dd?u*2.400:an);if(MS&&!dd)inkGlint(c,[A[0]+6,A[1]-8],13,t,0)}else z.limb(S2,elbow(...S2,...H2,29,1),H2,PD,16,GOLD,46);
  z.limb(S,elbow(...S,...H,29,1),H,PK,16,GOLD,50);
  if(dd>=.42){const u=Math.min(1,(dd-.42)/.4);for(let i=0;i<8;i++){const e=-PI*(.06+.88*i/7),d=u*(14+rnd(i)*24),x=74+Math.cos(e)*d,y=Math.min(80,68+Math.sin(e)*d*1.600+u*u*62),s=4+rnd(i*5)*5;shape(z,[[x-s,y+2],[x-s*.2,y-s],[x+s,y-s*.2],[x+s*.3,y+3]],i%2?PK:PD,true,3)}spill(c,74,66,dd-.42,9,16,95,7)}z.at0=q},
fx({c,t,at,ab,g,at0,T}){if(at){spark(c,88,8,(t-.42)/.32,'#fff6dc',10,32);if(t>.42&&t<1.000){c.globalAlpha=1-ss(.75,1,t);spill(c,82,-6,t-.42,4,26,85,2);c.globalAlpha=1}}
  // Hoard: it all goes in, and it all adds up
  if(ab){orb(c,at0[0],at0[1],54*g+1,'#ffd98a',.5*g);for(let i=0;i<7;i++){const u=(t-.12-i*.13)/.36;if(u<=0||u>=1)continue;const e=-PI*(.12+.76*((i*3)%7)/6),d=(1-u)*76;coin(c,at0[0]-4+Math.cos(e)*d,at0[1]-14+Math.sin(e)*d,5.500*(1-u*.3),t*13+i)}}}});

// BOUNTY HUNTER: a wide hat, a long duster, a team-coloured neckerchief over the lower face, a poster in one hand.
const DR={ph:[[0,.55],[.28,-.12],[.4,1.900],[.58,2.250],[1.100,.55]],len:[[0,34],[.28,27],[.4,45],[.58,44],[1.100,34]],sw:[[0,2.350],[.28,4.100],[.4,1.150],[.58,.55],[1.100,2.350]]};
unit('inkBounty',{gild:{[GOLD]:CR},size:1,wide:44,melt:[1.250,1.050],px:12,prx:72,seed:42,reach:136,tall:136,cols:(T,P,Q)=>[[BR,4],[WOOD,3],[T,3],[I,1.500],[ST2,1.200],[GOLD,.6]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const blade=(B,b)=>{B(N,13,[b(4),b(30,-1),b(62,7)],30,'b');B(MS?'#ffb35a':BLADE,8.500,[b(5),b(30,-1),b(58,6)],31,'b');B(MS?'#fff1c8':G,2,[b(12,-3),b(34,-3.500),b(50,2)],32,'t');B(BR,6.500,[b(-12),b(3)],33,'a');B(GOLD,5,[b(4,-7),b(4,7)],34,'a')};
  const hat=(B,q)=>{B(MS?GP:T,9,[q(-10,-16),q(-26,-30),q(-46+w*.3,-32+w*.6)],40,'s');B(N,18,[q(-46,3),q(-22,-5),q(6,-6),q(30,-3),q(51,6)],41,'m');shape(z,[q(-19,-4),q(-17,-21),q(-9,-30),q(1,-25),q(11,-30),q(19,-20),q(21,-4)],BR,B==z.Bm,5);shape(z,[q(-19,-4),q(-17,-21),q(-9,-30),q(-5,-26),q(-8,-4)],'#5c3427',B==z.Bm,0);B(WOOD,13,[q(-44,3),q(-22,-5),q(6,-6),q(30,-3),q(49,6)],43,'m');B(MS?GP:T,6,[q(-20,-8),q(1,-10),q(22,-8)],44,'a');B(GOLD,6,[q(9,-9.500),q(13,-9.500)],45,'d')};
  // the blade goes point down in the ground, both knees follow, and the hat settles on the hilt
  const kn=ss(.3,.75,dd);z.lean=(at?p.lean:ab?-.05*g:p.lean*.8)+kn*.16;z.down=kn*36;const a=z.a,h=(x,y)=>a(x+4+kn*3,y+kn*6);
  if(dd){const u=clamp(dd/.24);blade(z.Bm,z.along([mix(26,58,u),mix(-2,18,u*u)-Math.sin(u*PI)*14],mix(2.350,PI,u)))}
  // duster: back panel, legs, then the two fronts
  B(BR,30,[a(-10,-36),a(-20,4),a(-31+w*.5+lag*.7,42),a(-41+w+lag,69)],2,'c');legs(z,{c1:'#4b4470',c2:'#6b6296',b1:BR,b2:WOOD,kn:kn*.9,x:12});
  B(T,23,[a(5,-34),a(5,18)],11,'a');for(const y of[-14,-2])dab(a(7,y),2,I);B(BR,7,[a(-10,16),a(6,20),a(20,15)],12,'a');dab(a(7,18),5,N);dab(a(7,18),3.500,GOLD);
  B(WOOD,17,[a(-10,-36),a(-12,2),a(-16+w*.3+lag*.4,36),a(-21+w*.6+lag*.7,66)],13,'c');B(WOOD,12,[a(18,-34),a(20,2),a(23+w*.2+lag*.2,34),a(27+w*.4+lag*.4,62)],14,'c');
  if(MS){B(GP,4,[a(-33+w*.6+lag*.7,64),a(-21+w*.6+lag*.7,70),a(-9+w*.6+lag*.7,67)],15,'a');B(GP,4,[a(18+w*.4+lag*.4,61),a(27+w*.4+lag*.4,65),a(36+w*.4+lag*.4,60)],16,'a')}
  shape(z,[0,1,2,3,4,5,6,7,8,9].map(i=>{const e=i/10*TAU,r=i%2?2.800:6.500;return a(-10+Math.sin(e)*r,-15-Math.cos(e)*r)}),GOLD,false,3);
  // face, neckerchief over it, hat over that
  z.face((x,y)=>h(x+1,y-53),1,{back:'#4b4470',rim:BR});B(T,14,[h(-10,-41),h(7,-36),h(21,-43)],24,'m');B(T,12,[h(3,-34),h(7,-25),h(9+w*.1,-17)],25,'t');B(BR,9,[a(-19,-37),a(-15,-29),a(-6,-27)],26,'m');B(BR,9,[a(24,-36),a(21,-28),a(14,-26)],27,'m');
  if(dd>.3){const u=clamp((dd-.3)/.75),e=u*u*(3-2*u),x=mix(5,58,e),y=mix(-68,2,e)-Math.sin(u*PI)*26,r=Math.sin(u*PI*2)*.35*(1-u);hat(z.Bm,(X,Y)=>[x+X*Math.cos(r)-Y*Math.sin(r),y+X*Math.sin(r)+Y*Math.cos(r)])}else hat(B,(x,y)=>h(x,y-69));
  const M=u=>at?swing(DR,u):{ph:.55,len:34,sw:2.350+Math.sin(t*2.6)*.03},S=a(13,-26),S2=a(-11,-26),m=M(t),H=dd?a(28,14):hand(S,m),b=z.along(H,m.sw+z.lean),R0=a(-24,8),H2=dd?a(-22,16):[mix(R0[0],a(30,0)[0],g),mix(R0[1],-34,g)];
  // the poster
  if(!g||g<.02||dd){const u=clamp(dd/.6),q0=dd?[mix(-31,-58,u)+Math.sin(u*9)*7,mix(4,80,u)]:[H2[0]-6,H2[1]-3],an=dd?Math.sin(u*9)*.7*(1-u):-.12+w*.012,sq=dd?mix(1,.22,ss(.8,1,u)):1,f=(x,y)=>[q0[0]+x*Math.cos(an)-y*sq*Math.sin(an),q0[1]+x*Math.sin(an)+y*sq*Math.cos(an)],raw=!!dd;shape(z,[f(-12,-16),f(12,-16),f(12,16),f(-12,16)],I,raw,5);const BB=dd?z.Bm:B;BB(BR,3,[f(-8,-10.500),f(8,-10.500)],50,'r');if(sq>.6)BB(N,11,[f(-1,-2),f(1,4)],51,'d');BB(BR,2.400,[f(-6,12),f(6,12)],52,'r')}
  z.limb(S2,elbow(...S2,...H2,22,1),H2,BR,14,GOLD,46);
  z.trail(u=>{const n=M(u);return z.along(hand(S,n),n.sw)(56,5)},.27,.4);
  if(!dd){if(MS)aura(z,[b(12),b(34),b(56,5)],'#ff7a3a',30);blade(B,b);if(MS)inkGlint(c,b(46,1),13,t,0)}z.limb(S,elbow(...S,...H,23,1),H,WOOD,14,GOLD,53);z.tip=b(56,5);z.palm=H2},
fx({c,t,at,ab,T,palm}){spark(c,90,-20,at?(t-.38)/.32:-1,'#fff6dc',9,32);
  // Bounty: paid in full. A coin off the thumb, up and back
  if(ab&&t>.3&&t<1.300){const u=clamp((t-.36)/.62),x=palm[0]+3,y=palm[1]-10-Math.sin(u*PI)*62;coin(c,x,y,8,u<1?t*17:0);if(t<.36)return;spark(c,x,palm[1]-12,(t-.36)/.24,'#fff6dc',7,18);spark(c,x,palm[1]-12,(t-.98)/.3,'#ffd98a',10,30)}}});

// TAX COLLECTOR: all straight lines. A very tall hat, a tailcoat, a ledger, and a quill the size of a sword.
unit('inkTaxman',{gild:{[I]:GP,'#c3daf8':GP,'#f3c0b5':GP,[GOLD]:CR},size:.96,wide:40,melt:[1.200,1.050],px:-14,prx:80,seed:45,reach:116,tall:116,cols:(T,P,Q)=>[[T,4],[Q,3.500],[I,2.500],[P,1.500],[G,1.200],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,TT=z.foe?'#ff4f45':'#4aa3ff';
  const quill=(B,b)=>{const raw=B==z.Bm;shape(z,[b(12,-1),b(24,-9),b(42,-11),b(60,-7),b(76,5),b(58,8),b(38,8),b(20,6)],MS?GP:'#f4ead9',raw,5);shape(z,[b(12,1),b(40,1),b(76,5),b(58,8),b(38,8),b(20,6)],MS?GD:'#b9aac4',raw,0);for(const f of[30,46])B(N,2,[b(f,-11),b(f-6,-3)],30+f,'t');B(GOLD,3,[b(-12),b(30),b(70,4)],35,'t');B(N,6,[b(-10),b(-22)],36,'t')};
  const hat=(B,q)=>{B(N,43,[q(1,0),q(1,-47)],40,'r');B(T,38,[q(1,0),q(1,-45)],41,'r');B(Q,12,[q(-13,-2),q(-13,-44)],42,'r');B(I,2.500,[q(13,-14),q(13,-40)],43,'t');B(MS?GP:GOLD,8,[q(-17,-7),q(1,-5),q(20,-7)],44,'a');B(N,12,[q(-31,-1),q(1,3),q(34,-1)],45,'r');B(T,8,[q(-29,-1),q(1,3),q(32,-1)],46,'r')};
  const book=(B,q)=>{const raw=B==z.Bm;shape(z,[q(-15,-10),q(15,-10),q(15,11),q(-15,11)],BR,raw,5);shape(z,[q(-12.500,-8),q(-.5,-7),q(-.5,9),q(-12.500,8)],I,raw,0);shape(z,[q(.8,-7),q(12.500,-8),q(12.500,8),q(.8,9)],I,raw,0);for(const y of[-3,1,5]){B(G,1.700,[q(-10,y),q(-3,y)],50+y,'r');B(G,1.700,[q(3,y),q(10,y)],60+y,'r')}};
  // stiff to the end: straight over backwards like a plank, papers everywhere, the hat a moment behind
  const f0=clamp((dd-.42)/.46),fl=dd?f0*f0:0;if(dd)topple(z,fl,-1,22,74);z.lean=at?p.lean*.8:ab?.05*g:p.lean*.5;const a=z.a,h=(x,y)=>a(x+3,y-3);
  // tails, thin legs
  B(Q,17,[a(-9,0),a(-20+w*.3+lag*.4,34),a(-29+w*.6+lag*.8,62)],2,'c');B(Q,13,[a(-4,4),a(-11+w*.3+lag*.3,34),a(-15+w*.6+lag*.6,60)],3,'c');legs(z,{c1:ST2,c2:G,b1:BR,b2:BR,w:9,x:10});
  B(Q,24,[a(-7,-36),a(-8,20)],11,'a');B(T,29,[a(5,-36),a(5,22)],12,'a');B(P,14,[a(8,-34),a(8,16)],13,'a');for(const y of[-14,-4,6])dab(a(8,y),2,GOLD);B(T,11,[a(-2,14),a(-6+w*.1,30)],14,'t');B(GOLD,2.200,[a(8,-2),a(15,6),a(21,1)],15,'a');
  if(MS)for(let i=0;i<9;i++){const e=i/8,q=a(-14+e*36,-28+Math.sin(e*PI)*22);dab(q,4,N);dab(q,2.800,i%2?GP:GD);if(i==4){dab(q,7,N);dab(q,5.500,GP);dab(q,3,TT)}}
  z.face((x,y)=>h(x+1,y-49),1,{back:ST2,rim:G});
  // high collar and a cravat
  B(I,10,[h(-14,-35),h(-2,-28),h(7,-27)],25,'m');B(I,10,[h(22,-35),h(14,-28),h(7,-27)],26,'m');B(I,11,[a(7,-31),a(7,-22),a(9,-13)],27,'t');dab(a(7,-27),2.600,GOLD);
  // a monocle on a chain
  {const q=h(10,-51),L=[];for(let i=0;i<=12;i++)L.push([q[0]+Math.cos(i/12*TAU)*9,q[1]+Math.sin(i/12*TAU)*9]);B(GOLD,2.600,L,28,'r');B(GOLD,1.500,[h(17,-45),h(23,-36),a(18,-22)],29,'a')}
  const tip=ab?g*3:0;if(dd>.42){const u=clamp((dd-.42)/.62),x=mix(0,40,u),y=-73+(-Math.sin(Math.min(1,u*1.300)*PI)*24)*(1-u)+u*u*148,r=u*PI*2;hat(z.Bm,(X,Y)=>[x+X*Math.cos(r)-(Y+22)*Math.sin(r),Math.min(82,y+X*Math.sin(r)+(Y+22)*Math.cos(r)-22)])}else hat(B,(x,y)=>h(x,y-68-tip));
  const go=at?keys(t,[[0,0],[.28,-.5],[.4,1],[.6,.9],[1.100,0]]):0,S=a(12,-27),S2=a(-10,-27),H=dd?a(20,14):[S[0]+mix(19,46,Math.max(0,go))+Math.min(0,go)*30,S[1]+mix(26,10,Math.max(0,go))+Math.min(0,go)*26-g*8],H2=dd?a(-20,14):[mix(a(-22,8)[0],4,g),mix(a(-22,8)[1],-2,g)];
  // the nib leads when it strikes
  const sw=mix(.35+Math.sin(t*2.6)*.04+Math.sin(ab?t*26:0)*.12*g,-1.600,Math.max(0,go))+Math.min(0,go)*1.200,b=z.along(H,sw+z.lean);
  if(!dd){const bk=(x,y)=>[H2[0]-3+x,H2[1]-9+y*(1-.25*g)];book(B,bk);z.limb(S2,elbow(...S2,...H2,22,1),H2,Q,12,I,46);if(MS)aura(z,[b(10),b(66)],'#ffe58a',30);quill(B,b);if(MS)inkGlint(c,b(56,-3),13,t,0);z.limb(S,elbow(...S,...H,24,1),H,T,12,I,50)}
  else{const u=clamp(dd/.4);quill(z.Bm,drop(z,u,[31,-2],[50,79],.35,1.600+TAU*0));book(z.Bm,(x,y)=>{const e=u*.3;return[mix(-25,-6,u)+x*Math.cos(e)-y*Math.sin(e),mix(-1,72,u*u)+x*Math.sin(e)+y*Math.cos(e)*.8]});z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,12,I,46);z.limb(S,elbow(...S,...H,20,1),H,T,12,I,50);
    for(let i=0;i<7;i++){const v=clamp((dd-.12-i*.03)/(.9+rnd(i)*.3));if(v<=0)continue;const x=-20+(rnd(i*3)-.4)*120*v+Math.sin(v*11+i)*7,y=mix(-6,80,v*v)-Math.sin(v*PI)*(34+rnd(i)*34),e=Math.sin(v*10+i)*.9*(1-v),s=mix(1,.25,ss(.8,1,v));shape(z,[[-8,-10],[8,-10],[8,10],[-8,10]].map(([X,Y])=>[x+X*Math.cos(e)-Y*s*Math.sin(e),y+X*Math.sin(e)+Y*s*Math.cos(e)]),i%3?I:G,true,3)}}
  z.nib=b(-22);z.book=[H2[0]-3,H2[1]-10]},
fx({c,t,at,ab,T,nib,book,g}){
  if(at){const u=(t-.38)/.5;if(u>0&&u<1){c.globalAlpha=1-ss(.55,1,u);const e=Math.min(1,u*3.500),X=84,Y=-14;brush(c,'#2a2140',15,[[X-6,Y+14],[X+6,Y-8*e],[X+18,Y-26*e]],3,'m');brush(c,T,9,[[X-6,Y+14],[X+6,Y-8*e],[X+18,Y-26*e]],4,'m');for(let i=0;i<9;i++){const q=i/9*TAU,d=e*(14+rnd(i)*20);c.fillStyle=i%2?T:'#2a2140';c.beginPath();c.arc(X+6+Math.cos(q)*d,Y-6+Math.sin(q)*d+u*u*20,2+rnd(i*3)*3,0,TAU);c.fill()}c.globalAlpha=1}}
  // Collect: what was earned drops into the book, coin by coin, and is written down
  if(ab)for(let i=0;i<5;i++){const u=(t-.28-i*.15)/.34;if(u>0&&u<1)coin(c,book[0]-8+((i*2)%5)*4,mix(-108,book[1]-2,u*u),6,t*14+i);spark(c,book[0]-4+i*2,book[1]-4,(t-.6-i*.15)/.2,'#ffd98a',6,15)}}});

// GOLDEN GOLEM: big soft lumps of gold, a gem in the middle, and a very happy face.
const AU='#f7c545',AD='#e0a234';
unit('inkGolem',{gild:{[AU]:'#ffd75a',[AD]:AU},size:1,wide:56,melt:[1.300,1.050],px:6,prx:84,seed:48,reach:134,tall:134,cols:(T,P,Q)=>[[AU,7],[AD,3],[T,1.300]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const k=ss(.2,.8,dd),go=at?keys(t,[[0,0],[.32,-1],[.45,1],[.65,.9],[1.100,0]]):0;z.lean=at?go*.16:.015*Math.sin(t*2.6);z.down=k*26+(at?Math.max(0,go)*5:0)-g*3;const a=z.a;
  if(ab||MS&&dd<.5)orb(c,0,-6,MS?104:96,'#ffd98a',MS?.28*(1-ss(0,.5,dd))+.4*g:.6*g);
  // floating coins: half behind, half in front
  const ring=front=>{if(!MS)return;for(let i=0;i<8;i++){const e=i/8*TAU+t*.9,s=Math.sin(e);if(s>0!=front)continue;const f=ss(.1+i*.04,.5+i*.05,dd);coin(c,Math.cos(e)*74,mix(4+s*17+Math.sin(t*2+i)*2,79,f*f),5.500+s*1.200,f>=1?1.250:t*3+i)}};ring(false);
  for(const s of[-1,1]){const Z=(x,y)=>[x,y];lump(z,a,s*18,56,14,17,s<0?AD:AU);lump(z,Z,s*20+2,76,16,8.500,s<0?AD:AU)}
  // mastered: a pale shoulder plate with a gold edge and two studs, on each arm
  const plate=([x,y],s)=>{if(!MS)return;const L=[];for(let i=0;i<=14;i++){const e=PI+i/14*PI;L.push([x+s*2+Math.cos(e)*21,y+3+Math.sin(e)*20])}shape(z,[...L,[x+s*2+12,y+8],[x+s*2,y+10],[x+s*2-12,y+8]],CR,true,5);z.Bm('#e0a040',4,[[x+s*2-19,y+3],[x+s*2,y+8],[x+s*2+19,y+3]],26+s,'a');for(const X of[-8,8])z.dab([x+s*2+X,y-5],2.200,'#cf9638')};
  const arm=(S,E,H,col,s)=>{const M=[mix(S[0],E[0],.5),mix(S[1],E[1],.5)];const Z=(x,y)=>[x,y],V=[mix(E[0],H[0],.55),mix(E[1],H[1],.55)];lump(z,Z,...S,13,13,col);lump(z,Z,...M,12,12,col);lump(z,Z,...E,11.500,11.500,col);lump(z,Z,...V,11.500,11.500,col,0);lump(z,Z,...H,16,15,col)};
  // arms drop off at the shoulder when it breaks up
  const f1=bounce((dd-.35)/.5),S2=a(-33,-16),far=dd?[[mix(-33,-66,f1),mix(-16,58,f1)],[mix(-46,-60,f1),mix(8,72,f1)],[mix(-45,-76,f1),mix(30,74,f1)]]:[S2,null,a(-45+Math.sin(t*2.6)*1.500-g*8,28-g*44)];if(!far[1])far[1]=elbow(...far[0],...far[2],25,1);arm(...far,AD,20);plate(far[0],-1);
  lump(z,a,0,15,44,50,AU);B(N,2,[a(24,30),a(17,39),a(21,49)],14,'t');B(N,2,[a(-18,42),a(-11,48),a(-13,56)],15,'t');
  if(dd>.12){const e=ss(.12,.5,dd);B(N,3.500*e,[a(-8,-30),a(4,-8),a(-6,14),a(8,34),a(0,58)],16,'a');B(N,3*e,[a(4,-8),a(24,-2),a(32,10)],17,'t');B(N,3*e,[a(-6,14),a(-24,20),a(-34,32)],18,'t')}
  // the gem
  const gx=a(10,12),R=(MS?16:11)+g*2,GM=[a(10,12-R),a(10+R*.85,12-R*.2),a(10,12+R*1.100),a(10-R*.85,12-R*.2)];dab(gx,R+6,N);dab(gx,R+4,AD);orb(c,...z.R(gx),MS?36:22+g*14,T,(MS?.8:.45+g*.4)*(1-k));shape(z,GM,T,false,4);shape(z,[GM[0],GM[3],a(10,12-R*.2)],'#ffffff',false,0);if(MS)inkGlint(c,a(14,6),13,t,0);
  // the head comes loose and rolls to a stop, still smiling
  const f2=bounce((dd-.5)/.55),hx=mix(3,58,ss(.45,1.150,dd)),hy=dd?mix(-2,122,f2):Math.sin(t*2.6+.5)*.8-g*3,hr=ss(.45,1.150,dd)*TAU*.94,h=(x,y)=>{const X=x-2,Y=y+68,q=[X*Math.cos(hr)-Y*Math.sin(hr)+2,X*Math.sin(hr)+Y*Math.cos(hr)-68];return dd>.45?[q[0]+hx,q[1]+hy]:a(q[0]+3,q[1]+hy)};
  B(T,14,[a(-24,-32),a(3,-24),a(29,-32)],24,'m');B(T,12,[a(-20,-29),a(-34,-20),a(-44+w*.5+lag*.6,-6+w)],25,'c');
  lump(z,h,1,-68,30,31,AU);
  B(N,34,[h(-9,-64),h(7,-63),h(25,-64)],29,'m');{const q=h(8,-64);orb(c,...q,17,T,.75)}
  for(const x of[1,16])B('#ffffff',3.600,[h(x-4.500,-62),h(x-2.500,-67),h(x+2.500,-67),h(x+4.500,-62)],30+x,'a');
  const S=a(33,-14),hd=at?(go<0?[S[0]-6,S[1]-54]:[S[0]+36,S[1]+10]):[a(48,0)[0]+g*8,a(0,30)[1]-g*46],Q0=[a(48,8)[0],a(48,8)[1]],H=at?[mix(Q0[0],hd[0],Math.abs(go)),mix(Q0[1]+20,hd[1],Math.abs(go))]:hd,f3=bounce((dd-.42)/.5);
  arm(...(dd?[[mix(33,30,f3),mix(-14,66,f3)],[mix(34,44,f3),mix(10,76,f3)],[mix(48,22,f3),mix(30,75,f3)]]:[S,elbow(...S,...H,24,1),H]),AU,34);plate(dd?[mix(33,30,f3),mix(-14,66,f3)]:S,1);ring(true)},
fx({c,t,at,ab,g}){if(at)spark(c,94,-4,(t-.44)/.36,'#ffd98a',11,40);
  // Gilded: a richer shade of gold, from the feet up
  if(ab){const u=(t-.3)/.8;if(u>0&&u<1)for(let i=0;i<3;i++){const v=u*1.300-i*.16;if(v<=0||v>=1)continue;c.globalAlpha=Math.sin(v*PI);c.strokeStyle=i%2?'#fff6dc':'#ffd75a';c.lineWidth=5-i;c.beginPath();c.ellipse(0,82-v*170,62-v*16,11,0,0,TAU);c.stroke()}c.globalAlpha=1;for(let i=0;i<9;i++){const v=(t*.8+i/9)%1,s=Math.sin(v*PI)*g*(i%2?5:8);if(s<=0)continue;const x=(rnd(i)-.5)*150,y=70-v*150;c.fillStyle=i%2?'#ffd75a':'#fff6dc';c.beginPath();for(let j=0;j<8;j++){const e=j/8*TAU,r=j%2?s*.28:s;c.lineTo(x+Math.sin(e)*r,y-Math.cos(e)*r)}c.fill()}}}});
}

// Five looks for the Acolyte, to pick one from: acoA to acoE. The user picked C4, the Barrel friar: the last lines make it inkAcolyte.
// They share the moves (a throw, Lifebond's thread, a kneeling death); each has its own body, head, thing to hold and spark.
{const{unit,spark,legs,robe,shape,orb}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,PINK='#ff7fae',PALE='#ffe2ee';
const SF='#ea9a5c',SD='#b8643a',SL='#f8c48c',RO='#f290ae',RD='#c2557c',RL='#fbc0d0',GR='#5aa564',BR='#a9704e',BD='#7a4a35',MI='#86cdb6',MD='#4d9484',ML='#b9e8d8';
Object.assign(DK,{[SF]:'#a4532b',[SD]:'#6e3218',[SL]:'#c57a42',[RO]:'#b0466e',[RD]:'#7c2a4c',[RL]:'#d0708f',[GR]:'#2c6640',[BR]:'#68402a',[MI]:'#3f8272',[MD]:'#275a50',[ML]:'#5fa893'});
const heart=(x,y,r)=>{const o=[];for(let i=0;i<24;i++){const e=i/24*TAU;o.push([x+Math.sin(e)**3*r,y-(13*Math.cos(e)-5*Math.cos(2*e)-2*Math.cos(3*e)-Math.cos(4*e))/16*r])}return o};
// an oval petal or feather from p, pointing along an
const leaf=(p,an,l,w)=>{const o=[];for(let i=0;i<16;i++){const e=i/16*TAU,X=l/2-Math.cos(e)*l/2,Y=Math.sin(e)*w*(.55+.45*X/l);o.push([p[0]+X*Math.cos(an)-Y*Math.sin(an),p[1]+X*Math.sin(an)+Y*Math.cos(an)])}return o};
const fill=(c,P,col)=>{c.fillStyle=col;c.beginPath();P.forEach(q=>c.lineTo(...q));c.fill()};
const flame=(c,x,y,r,t,o=1)=>{if(r<.5)return;const s=Math.sin(t*9+x)*r*.14;orb(c,x,y,r*2.600,PINK,.45*o);c.globalAlpha=o;for(const[k,col]of[[1,PINK],[.52,PALE]]){c.fillStyle=col;c.beginPath();c.moveTo(x+s,y-r*1.500*k);c.quadraticCurveTo(x+r*.95*k,y,x,y+r*.8);c.quadraticCurveTo(x-r*.95*k,y,x+s,y-r*1.500*k);c.fill()}c.globalAlpha=1};
const love=(c,x,y,r,o=1)=>{c.globalAlpha=o;fill(c,heart(x,y,r),PINK);c.globalAlpha=o*.8;fill(c,heart(x-r*.25,y-r*.25,r*.35),PALE);c.globalAlpha=1};
const ball=(c,x,y,r,an)=>{dabs(c,x,y,r+2.500,N);dabs(c,x,y,r,PINK);c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.translate(x,y);c.rotate(an);c.lineWidth=r*.11;for(const[q,col]of[[0,'#c9447c'],[1.900,'#c9447c'],[.9,PALE]]){c.rotate(q);c.strokeStyle=col;for(let i=0;i<4;i++){c.beginPath();c.ellipse(0,-r*.9,r*(.4+i*.32),r*(.35+i*.34),0,0,TAU);c.stroke()}}c.restore()};
const dabs=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const rose=(c,x,y,r)=>{dabs(c,x,y,r+2.500,N);for(let i=0;i<5;i++){const e=i/5*TAU-.3;dabs(c,x+Math.cos(e)*r*.42,y+Math.sin(e)*r*.42,r*.6,i%2?RO:RD)}dabs(c,x,y,r*.56,RO);c.strokeStyle='#7c2a4c';c.lineWidth=r*.13;c.lineCap='round';c.beginPath();for(let i=0;i<=18;i++){const e=i*.62;c.lineTo(x+Math.cos(e)*r*.028*i,y+Math.sin(e)*r*.028*i)}c.stroke()};
function aco(K,o){unit('aco'+K,{gild:o.gild,tall:o.tall,size:1,wide:o.wide||42,melt:[1.250,1.050],px:o.prx?14:0,prx:o.prx||64,seed:o.seed,reach:o.reach,cols:o.cols,
draw(z){const{t,p,dd,at,ab,g,B}=z,go=at?keys(t,[[0,0],[.3,-.25],[.43,1],[.62,.9],[1.100,0]]):0,kn=ss(.15,.7,dd);
  z.lean=p.lean*.8+kn*.24+(ab?-.07*g:0);z.down=kn*34-g*2;const a=z.a,h=(x,y)=>a(x+3+kn*6,y+kn*9),k={...z,z,go,kn,a,h,out:1-ss(.3,.7,dd)};
  o.body(k);o.head(k);
  const S=a(11,-26),S2=a(-9,-26),[rx,ry]=o.rest,u=clamp((dd-.4)/.4),sl=o.slip||14,R=dd?a(rx,ry):[S[0]+rx-11+go*(o.push||12),S[1]+ry+26-go*(o.lift||12)-g*15];
  // in death it slips out of the hands, drops and lies there
  const C=[mix(R[0],R[0]+sl,u),mix(R[1],82-o.lie,u*u)],sw=(o.sw||0)+Math.sin(t*2.600)*.03+go*(o.dip||.12)+u*o.roll,b=z.along(C,sw);k.b=b;k.C=C;k.held=u<=0;
  const[H,H2]=o.hands(k),T1=dd?[mix(H[0],a(26,14)[0],ss(.35,.6,dd)),mix(H[1],a(26,14)[1],ss(.35,.6,dd))]:H,T2=dd?[mix(H2[0],a(-14,16)[0],ss(.35,.6,dd)),mix(H2[1],a(-14,16)[1],ss(.35,.6,dd))]:H2;
  const col=o.sleeve.call?o.sleeve(k):o.sleeve;z.limb(S2,elbow(...S2,...T2,22,1),T2,col,o.arm||14,GOLD,46);if(!o.over)o.item(k);z.limb(S,elbow(...S,...T1,23,1),T1,col,o.arm||14,GOLD,50);if(o.over)o.item(k);
  z.tip=o.tip(k);z.chest=a(12,-10)},
fx({c,t,at,ab,dd,tip,chest}){const M=(x,y,r,al,n)=>{orb(c,x,y,r*2.200,PINK,.5*al);o.mote(c,x,y,r,al,n,t)};
  if(dd>=.5&&dd<1.700){const u=(dd-.5)/1.200;M(34+Math.sin(u*7)*6,-50-u*48,11*(1-u*.3),1-ss(.55,1,u),0)}
  if(at){const u=(t-.42)/.38;if(u>0&&u<1)for(let i=0;i<3;i++){const v=u-i*.13;if(v>0)M(mix(tip[0],120,v),mix(tip[1],-10,v)+Math.sin(v*9+i*2)*3,11-i*2.500,(1-ss(.7,1,u))*(1-i*.25),i)}spark(c,tip[0],tip[1],(t-.42)/.3,'#ffd0e2',8,24)}
  // Lifebond: a thread of light to the one in front
  if(ab&&t>.28&&t<1.350){const al=ss(.28,.42,t)*(1-ss(1.100,1.350,t)),e=ss(.28,.6,t),pt=u=>[mix(chest[0],118,u),chest[1]-Math.sin(u*PI)*34+Math.sin(u*9-t*9)*3];c.save();c.lineCap='round';for(const[l,col,q]of[[9,PINK,.35],[3.500,PALE,.95]]){c.globalAlpha=al*q;c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let i=0;i<=24;i++)c.lineTo(...pt(i/24*e));c.stroke()}c.restore();for(let i=0;i<3;i++){const u=(t*1.100+i/3)%1;if(u<e)M(...pt(u),6+2*Math.sin(u*PI),al,i)}orb(c,...chest,30,PINK,.5*al)}}})}

// A. CANDLE KEEPER: an orange robe with a team-coloured cape, a crown of lit candles, and one great candle in both hands.
aco('A',{seed:41,reach:160,cols:(T,P,Q)=>[[SF,4],[SD,2],[T,2],[GOLD,1],[I,1]],sleeve:SF,rest:[41,3],lie:6,roll:1.570,push:16,
body(k){const{z,a,B,T,Q,w,lag,dab}=k;B(Q,22,[a(-10,-34),a(-22,0),a(-31+w*.6+lag,44)],2,'c');B(T,17,[a(-8,-34),a(-17,0),a(-24+w*.6+lag*.8,46)],3,'c');robe(k,SD,SF,SF,GOLD,{shoe:BD,s:.96});B(SL,8,[a(6,-8),a(8,24),a(11+w*.2,58)],16,'a');B(GOLD,5.500,[a(-14,2),a(3,6),a(18,1)],20,'a')},
head(k){const{z,h,a,B,T,t,c,dd}=k;z.face((x,y)=>h(x+1,y-53),1.050,{back:SD,rim:SF});B(T,13,[a(-17,-30),a(3,-23),a(21,-31)],29,'m');
  [-17,-5,8,20].forEach((x,i)=>{const y=-77-(i==1||i==2?5:0),L=i%2?17:13;B(N,10,[h(x+3,y),h(x+3,y-L)],30+i,'r');B(I,6.500,[h(x+3,y),h(x+3,y-L+1)],34+i,'r');flame(c,...h(x+3,y-L-6),5.500*(1-ss(.1+i*.12,.25+i*.12,dd)),t+i)});
  B(N,10,[h(-20,-70),h(3,-80),h(27,-69)],40,'a');B(GOLD,6.500,[h(-19,-70),h(3,-80),h(26,-69)],41,'a')},
item(k){const{b,B,c,t,g,go,out}=k;B(N,17,[b(2),b(33)],60,'r');B(I,13,[b(3),b(32)],61,'r');B('#fff6dc',4,[b(31,4),b(20,5)],62,'t');B(GOLD,6,[b(-1,-13),b(-3),b(-1,13)],63,'a');flame(c,...b(42),(9+g*4+go*3)*out,t)},
hands:({b,a})=>[b(6,3),b(-6,-4)],tip:k=>k.b(42),mote(c,x,y,r,o,n,t){flame(c,x,y,r*.75,t+n,o)}});

// B. ROSE PRIESTESS: the head is an open rose, the skirt is petals, and a rose grows on a thorny staff.
aco('B',{seed:42,reach:140,cols:(T,P,Q)=>[[RO,4],[RD,2.500],[T,2],[GR,1.500]],sleeve:GR,arm:12,rest:[44,2],lie:4,roll:1.570,push:6,dip:.95,sw:.04,
body(k){const{z,a,B,T,Q,w,lag}=k;B(Q,22,[a(-10,-34),a(-23,0),a(-34+w*.6+lag,46)],2,'c');B(T,16,[a(-8,-34),a(-18,0),a(-27+w*.6+lag*.8,49)],3,'c');robe(k,RD,RD,RD,RD,{shoe:GR,s:.9});
  for(const[row,y,l,n]of[[0,34,36,5],[1,14,34,4],[2,-2,28,3]])for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,x=u*(24-row*5);shape(k,leaf(a(x*.6+1,y),PI/2-u*(.5-row*.02)-(w*.004+lag*.012),l,11),i%2?RO:row==1?RL:RO,false,3.500)}
  B(GR,24,[a(1,-34),a(1,-16),a(1,0)],18,'r');B(GOLD,4.500,[a(-12,3),a(2,7),a(15,2)],20,'a')},
head(k){const{z,h,t,kn}=k;for(let i=0;i<9;i++){const e=i/9*TAU+.2;shape(k,leaf(h(4+Math.cos(e)*10,-54+Math.sin(e)*10),e+Math.sin(t*2.600+i)*.03,27-kn*4,12),i%2?RD:RO,false,4)}
  for(let i=0;i<7;i++){const e=i/7*TAU+.5;shape(k,leaf(h(4+Math.cos(e)*9,-54+Math.sin(e)*9),e,17,9),i%2?RO:RL,false,2.500)}z.face((x,y)=>h(x*.92+1,y*.92-54),.95,{back:RD,rim:RL,veil:1})},
item(k){const{b,B,c,g,go,out}=k;B(N,8,[b(-60),b(20,2),b(62)],60,'a');B(GR,5,[b(-59),b(20,2),b(61)],61,'a');for(const[d,s]of[[-40,1],[-18,-1],[22,1],[42,-1]])shape(k,[b(d-3,s*2),b(d+3,s*10),b(d+4,s*2)],GR,false,2);shape(k,leaf(b(48,-2),-2.500,16,6),GR,false,3);orb(c,...b(72),24+g*14+go*10,PINK,(.4+g*.3)*out);rose(c,...b(72),14)},
hands:({b,a,g})=>[b(0),mix2(a(-20,8),a(15,-6),g)],tip:k=>k.b(72),mote(c,x,y,r,o,n,t){c.globalAlpha=o;fill(c,leaf([x-r*.7,y],t*5+n*2,r*1.700,r*.6),n%2?RL:RO);c.globalAlpha=1}});

// C. CUP BEARER: a broad brown habit, a deep hood, a rope belt, and a gold cup full of light (the user's pick).
// C1 to C6 are variations on it. v: m, d the habit and its shade; hood, cup, back, trim, jug say what differs.
const STV='#7a4a36',CLAY='#dfe4ef',PL='#9474aa',PD='#644a7c',CH='#6f6888',CD='#454060';Object.assign(DK,{[STV]:'#43241a',[CLAY]:'#7f8aa8',[PL]:'#523a68',[PD]:'#37254a',[CH]:'#3a3450',[CD]:'#26223a'});
const cup=(k,v)=>{const{b:b0,B,c,t,g,go,out}=k,s=v.cs||1,b=(d,e=0)=>b0(d*s,e*s);orb(c,...b(34),(34+g*16+go*10)*Math.sqrt(s),PINK,(.55+g*.3)*out);
  if(v.cup=='mug'){B(N,7,[b(24,14),b(26,25),b(8,25),b(6,14)],60,'a');B(WOOD,3.800,[b(24,14),b(26,25),b(8,25),b(6,14)],61,'a');shape(k,[b(-4,-13),b(30,-14),b(30,14),b(-4,13)],WOOD,false,5);for(const e of[-5,5])B(STV,1.800,[b(-3,e),b(29,e)],62+e,'a');for(const d of[3,23])B(GOLD,4.500,[b(d,-13.500),b(d,13.500)],66+d,'a');
    if(out<1){c.save();c.globalAlpha=1-out;const q=b(30),e=b(30,1);c.translate(...q);c.rotate(Math.atan2(e[1]-q[1],e[0]-q[0]));for(const[x,y,f]of[[14,6.500,N],[11.500,4.500,'#8a5a3a'],[9,3,'#43241a']]){c.fillStyle=f;c.beginPath();c.ellipse(0,0,x,y,0,0,TAU);c.fill()}c.restore()}
    if(out>0){c.globalAlpha=out;for(const[d,e,r]of[[31,-10,6],[34,-1,7.500],[31,9,6.500]]){dabs(c,...b(d,e),r+2,N)}for(const[d,e,r]of[[31,-10,6],[34,-1,7.500],[31,9,6.500]]){dabs(c,...b(d,e),r,PINK);dabs(c,...b(d+2,e-2),r*.4,PALE)}c.globalAlpha=1}}
  else{if(v.cup=='great')for(const e of[-1,1]){const L=[b(27,e*13),b(31,e*23),b(20,e*25),b(12,e*13)];B(N,7.500,L,56+e,'a');B(GOLD,4,L,58+e,'a')}
    B(N,9*s,[b(-6),b(10)],60,'a');B(GOLD,5.500*s,[b(-6),b(10)],61,'a');shape(k,[b(-10,-11),b(-5,-9),b(-3,0),b(-5,9),b(-10,11)],GOLD,false,4);shape(k,[b(30,-16),b(20,-15),b(11,-9),b(7,0),b(11,9),b(20,15),b(30,16)],GOLD,false,5);B('#fff6dc',3,[b(26,-10),b(17,-8)],64,'t');
    if(v.cup=='fine'){B(I,3,[b(27,-14),b(27,14)],65,'a');shape(k,heart(...b(18,1),5.500),PINK,false,2.500);z0(k,b(2),4)}
    if(out>0){c.globalAlpha=out;fill(c,[b(30,-15),b(34+Math.sin(t*5)*1.500,-7),b(33,2),b(35-Math.sin(t*5)*1.500,9),b(30,15),b(27,0)],PINK);if(v.cup=='great')for(const[e,l]of[[-9,13],[5,18]]){B(PINK,5,[b(30,e),b(30-l*.5,e*1.350),b(30-l,e*1.200)],68+e,'t')}c.globalAlpha=1}}
  if(out>0){for(let i=0;i<4;i++){const u=(t*.7+i/4)%1,q=b(36+u*24,(i-1.500)*6+Math.sin(u*6+i)*3);c.globalAlpha=(1-u)*out;dabs(c,...q,3.200*(1-u*.6),i%2?PALE:PINK)}c.globalAlpha=1}};
const z0=(k,q,r)=>{k.z.dab(q,r+1.500,N);k.z.dab(q,r,GOLD)};
const jug=(k,[x,y],an)=>{const{B,T}=k,b=k.z.along([x,y],an);B(N,7,[b(14,-7),b(16,-19),b(0,-18),b(-4,-9)],80,'a');B(CLAY,4,[b(14,-7),b(16,-19),b(0,-18),b(-4,-9)],81,'a');shape(k,[b(-12,-7),b(-6,-12),b(3,-11),b(11,-6),b(18,-7),b(20,6),b(17,11),b(11,6),b(3,11),b(-6,12),b(-12,7)],CLAY,false,5);B(T,5,[b(-3,-11),b(-3,11)],82,'a');return b(20,9)};
function cupBearer(K,v0){let v=v0;const TR=k=>k.M?GP:GOLD;const team=v.m=='team',M=k=>team?k.T:v.m,D=k=>team?k.Q:v.d;
aco(K,{gild:v.gild,tall:v.tall,seed:43,wide:50,reach:v.reach||134,cols:(T,P,Q)=>[[team?T:v.m,4],[team?Q:v.d,2.500],[T,2],[GOLD,1.500],[I,.6]],sleeve:M,arm:16,rest:v.rest||[43,2],lie:v.lie||9,slip:v.slip,prx:v.prx,over:v.jug||v.cup=='mug',roll:v.roll||1.800,push:v.cs?8:14,dip:.5,
body(k){v=k.M?{...v0,trim:1}:v0;const{z,a,B,T,w,lag}=k,m=M(k),d=D(k),q=v.s||1.200,hem=v.trim?TR(k):d;
  if(k.M&&v.back=='barrel')INK.aura(k.z,[a(-37,-22),a(-37,14)],'#ffe58a',84);
  if(v.back=='barrel'){const F=(x,y)=>a(-37+x+y*.12,-4+y);B(N,46,[F(0,-24),F(0,24)],3,'r');B(WOOD,41,[F(0,-22),F(0,22)],4,'r');for(const x of[-11,0,11])B(STV,2,[F(x,-21),F(x*1.150,0),F(x,21)],5+x,'a');for(const y of[-15,14])B(GOLD,5.500,[F(-21,y),F(0,y+2),F(21,y)],6+y,'a');B(N,8,[F(-25,3),F(-19,3)],9,'r');B(GOLD,5,[F(-25,3),F(-19,3)],10,'r');dabs(k.c,...F(-25,11+(k.t*14)%12),2.600,PINK)}
  robe(k,d,m,m,hem,{shoe:BD,s:q});
  B(v.scap||T,19,[a(6,-30),a(8,14),a(11+w*.2+lag*.2,60)],16,'a');B(GOLD,4,[a(1+w*.2+lag*.2,54),a(21+w*.2+lag*.2,53)],17,'a');shape(k,heart(...a(9,32),7),v.scap?PINK:I,false,3);
  if(v.back=='barrel')B('#7a4a35',5.500,[a(16,-32),a(2,-10),a(-22,6)],19,'a');
  if(v.trim)B(TR(k),4,[a(-22*q+w*.3+lag*.5,46),a(-3,53),a(24*q+w*.2,47)],18,'a');
  B(N,8,[a(-22,8),a(3,14),a(26,7)],20,'a');B(I,5,[a(-21,8),a(3,14),a(25,7)],21,'a');B(I,4,[a(-8,12),a(-10+w*.4,30),a(-9+w*.6+lag*.4,46)],22,'a');z.dab(a(-9+w*.6+lag*.4,46),4.500,N);z.dab(a(-9+w*.6+lag*.4,46),3.200,I)},
head(k){const{z,h,a,B,w,lag}=k,m=v.hm||M(k),d=v.hd||D(k);
  if(v.hood=='collar'){const C=[];for(let i=0;i<=16;i++){const e=-PI*1.130+i/16*PI*1.260,q=38+(i%2?0:4);C.push(h(4+Math.cos(e)*q,-50+Math.sin(e)*q))}shape(k,C,k.T,false,5);for(let i=2;i<15;i+=2)B(k.Q,3,[h(4,-50),C[i]],30+i,'t');B(GOLD,4,C,37,'a')}
  if(v.hood=='tall'){const tip=h(-46+lag+w*.6,-92),P=[h(4,-70),h(-4,-98),h(-24+lag*.5,-112),tip];B(N,38,P,24,'t');B(d,33,P,25,'t');B(GOLD,3,[tip,[tip[0]-1+w*.3,tip[1]+10]],26,'a');z0(k,[tip[0]-1+w*.4,tip[1]+13],4.500)}
  else if(v.hood!='collar')B(d,24,[h(-6,-74),h(-24,-62),h(-32+lag*.5,-38)],26,'t');
  z.face((x,y)=>h(x+2,y-50),1.050,{back:d,rim:m});const R=v.hood=='collar'?[h(-12,-42),h(-14,-60),h(2,-73),h(20,-66),h(25,-54)]:[h(-13,-39),h(-15,-60),h(1,-74),h(21,-67),h(26,-56)];B(N,24,R,40,'m');B(m,19,R,41,'m');if(v.trim)B(TR(k),3.500,R.map(q=>[q[0]+3,q[1]+7]),43,'m');
  B(v.trim?d:m,19,[a(-23,-29),a(3,-20),a(27,-30)],42,'m');if(v.trim){B(TR(k),3.500,[a(-24,-22),a(3,-12),a(28,-23)],44,'m');shape(k,heart(...a(4,-15),5.500),PINK,false,3)}},
item(k){cup(k,v);if(k.M&&k.held)inkGlint(k.c,k.b(26,-9),12,k.t,0);if(k.held&&k.H1){k.z.dab(k.H1,7,N);k.z.dab(k.H1,5.300,I)}if(v.jug){const u=k.dd?clamp((k.dd-.4)/.4):0,J=[mix(k.J[0],-34,u),mix(k.J[1],74,u*u)],q=jug(k,J,k.tilt-u*2.800);if(!u){const e=k.b(30);k.c.globalAlpha=k.out;if(!k.at)k.B(PINK,5,[q,[mix(q[0],e[0],.7),q[1]+4],e],85,'a');k.c.globalAlpha=1;k.z.dab(k.J,7,N);k.z.dab(k.J,5.300,I)}}},
hands(k){const{b,a,go,g}=k;if(v.jug){k.J=a(19-go*20,-17-g*6+go*14);k.tilt=1.250-go*1.100;return[k.H1=b(1,3),k.J]}return v.cup=='mug'?[k.H1=b(15,25),b(-2,-8)]:v.cs?[b(9,9),b(6,-12)]:[b(1,3),b(-4,-7)]},tip:k=>k.b(34),mote(c,x,y,r,o){c.globalAlpha=o;dabs(c,x,y,r*.8,PINK);dabs(c,x-r*.2,y-r*.25,r*.32,PALE);c.globalAlpha=1}})}
cupBearer('C',{m:BR,d:BD});
cupBearer('C1',{m:PL,d:PD,hood:'tall',reach:176});
cupBearer('C2',{m:'team',hm:BR,hd:BD,scap:I});
cupBearer('C3',{m:BR,d:BD,cup:'great',cs:1.400,rest:[48,18],prx:88,lie:12});
cupBearer('C4',{gild:{[WOOD]:GP,[STV]:GD,[GOLD]:CR},lie:19,slip:36,roll:-1.600,m:BR,d:BD,cup:'mug',back:'barrel',s:1.300,rest:[40,2]});
cupBearer('C5',{m:BR,d:BD,jug:1,rest:[46,22]});
cupBearer('C6',{m:CH,d:CD,hood:'collar',trim:1,cup:'fine',reach:146});

// D. WINGED: feathered wings, a short tunic, bare legs in gold sandals, and a heart that floats between the hands.
aco('D',{seed:44,reach:140,cols:(T,P,Q)=>[[T,4],[Q,2],[I,3],[G,1.500],[GOLD,1.500]],sleeve:'#f4ead9',arm:11,rest:[41,-6],lie:10,roll:0,push:14,lift:4,
body(k){const{z,a,B,T,Q,w,lag,kn,g,go,t}=k,fl=Math.sin(t*2.600)*.08+g*.35+go*.25-kn*1.100;
  for(const s of[1,-1])for(let i=4;i>=0;i--){const an=s>0?-1.250+i*.27-fl:-PI+1.150-i*.36+fl,L=(s>0?52:70)-i*7;shape(k,leaf(a(s*7-2,-27+i*3),an+lag*.01,L,9),i%2||s>0?G:I,false,4)}
  legs(k,{c1:G,c2:I,b1:GOLD,b2:GOLD,kn:0,w:9,x:10});
  B(Q,23,[a(-7,-34),a(-10,8),a(-16+w*.3+lag*.4,44)],11,'c');B(T,27,[a(6,-34),a(7,8),a(10+w*.3+lag*.2,45)],12,'c');B(I,5,[a(-28+w*.3+lag*.4,44),a(-2+w*.3+lag*.3,50),a(26+w*.3+lag*.2,43)],14,'a');B(GOLD,7,[a(-14,2),a(2,7),a(18,1)],20,'a');B(GOLD,4,[a(-11,-30),a(4,-14),a(19,-31)],21,'m')},
head(k){const{z,h,B,T,Q,w}=k;z.face((x,y)=>h(x+1,y-53),1,{back:Q,rim:T});for(let i=2;i>=0;i--)shape(k,leaf(h(-13,-62+i*4),-2.500+i*.42+w*.01,30-i*6,6),i%2?G:I,false,3.500);
  B(N,8.500,[h(-16,-66),h(3,-76),h(24,-65)],40,'a');B(GOLD,5.500,[h(-15,-66),h(3,-76),h(23,-65)],41,'a');shape(k,heart(...h(8,-78),7),PINK,false,3.500)},
item(k){const{C,c,t,g,go,out}=k,q=[C[0],C[1]-4+Math.sin(t*2.600)*2.500];if(out<=0)return;orb(c,...q,30+g*14+go*8,PINK,.5*out);const r=(15+Math.sin(t*5.200)*1.200+g*4)*(.4+.6*out);c.globalAlpha=out;fill(c,heart(...q,r+3),N);love(c,...q,r,out)},
hands:({C})=>[[C[0]+3,C[1]+15],[C[0]-14,C[1]+7]],tip:k=>k.C,mote(c,x,y,r,o){love(c,x,y,r,o)}});

// E. THREAD SPINNER: a mint dress and a fringed shawl, a ball of pink yarn with needles for a hat, and a great spool.
aco('E',{seed:45,reach:150,cols:(T,P,Q)=>[[MI,4],[MD,2.500],[T,2.500],[PINK,1.500],[WOOD,.8]],sleeve:ML,rest:[36,0],lie:10,roll:1.570,push:13,
body(k){const{z,a,B,T,P,w,lag}=k;robe(k,MD,MI,MI,P,{shoe:WOOD,s:.98});for(const[x,y,q]of[[-10,30,PINK],[10,44,GOLD],[13,18,T]])B(q,11,[a(x-4+w*.2,y),a(x+5+w*.2,y+1)],16+x,'a');
  for(let i=0;i<7;i++){const x=-24+i*8;B(I,3,[a(x,-8+(3-Math.abs(i-3))*7),a(x+w*.2+lag*.3,2+(3-Math.abs(i-3))*7)],22+i,'a')}shape(k,[a(-27,-20),a(-10,-34),a(14,-34),a(29,-20),a(24,-9),a(1,13),a(-22,-8)],T,false,5);B(P,3,[a(-22,-13),a(1,7),a(24,-14)],30,'a')},
head(k){const{z,h,B,c,t,dd}=k;z.face((x,y)=>h(x+1,y-52),1.050,{back:MD,rim:MI});B(ML,11,[h(-20,-62),h(-2,-76),h(24,-66)],40,'m');B(MI,10,[h(-17,-70),h(2,-82),h(22,-73)],41,'m');
  const q=h(0,-94);for(const s of[-1,1]){const A=[q[0]-s*27,q[1]+13],Z=[q[0]+s*25,q[1]-19];B(N,6.500,[A,Z],42+s,'a');B(GOLD,3.600,[A,Z],44+s,'a');z.dab(Z,5,N);z.dab(Z,3.600,GOLD)}ball(c,...q,17,.4+Math.sin(t*2.600)*.03)},
item(k){const{b,B,c,t,g,go,held,out}=k;orb(c,...b(12),30+g*14+go*8,PINK,(.35+g*.3)*out);B(N,8,[b(-20),b(38)],60,'a');B(WOOD,5,[b(-19),b(37)],61,'a');B(N,27,[b(0),b(12),b(25)],62,'r');B(PINK,22,[b(2),b(12),b(23)],63,'r');for(let i=0;i<5;i++)B(i%2?PALE:'#c9447c',1.800,[b(4+i*4.500,-10),b(6+i*4.500,10)],64+i,'a');for(const d of[-1,26])B(WOOD,7,[b(d,-14),b(d,14)],70+d,'a');
  if(held&&k.pull){const A=b(22,-10),Z=k.pull;for(const[l,col]of[[4.500,N],[2.400,PINK]]){c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.beginPath();c.moveTo(...A);c.quadraticCurveTo((A[0]+Z[0])/2,(A[1]+Z[1])/2+7+Math.sin(t*2.600)*2,...Z);c.stroke()}}},
hands(k){k.pull=mix2(k.a(-17,-4+Math.sin(k.t*2.600)*3),k.a(4,-20),k.g);return[k.b(-9),k.pull]},tip:k=>k.b(14),mote(c,x,y,r,o,n,t){c.globalAlpha=o;ball(c,x,y,r*.72,t*6+n);c.globalAlpha=1}});
for(const M of['','M'])GUARDS.push({id:'inkAcolyte'+M,draw:GUARDS.find(g=>g.id=='acoC4'+M).draw});
}

/** Each drawing by its id (inkT5, inkT5M…). */
export const INK_UNITS = Object.fromEntries(GUARDS.map((g) => [g.id, g.draw]));
