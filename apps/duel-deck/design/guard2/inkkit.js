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
