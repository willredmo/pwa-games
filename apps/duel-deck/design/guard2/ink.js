// Ink: about twenty brush strokes. A stroke is a few points and a width; the brush makes the shape.
{const rnd=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
const spline=(P,n=9)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],d=P[i+1],e=P[i+2]||d;for(let j=0;j<n;j++){const t=j/n,f=q=>.5*(2*b[q]+(d[q]-a[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t*t+(3*b[q]-a[q]-3*d[q]+e[q])*t*t*t);o.push([f(0),f(1)])}}o.push(P[P.length-1]);return o};
function brush(c,col,w,P,seed,prof='s',melt=0){
  const s=spline(P),n=s.length-1,l=[],r=[];
  s.forEach((q,i)=>{const u=i/n;const d=ss(0,1,melt*1.7-.35*rnd(seed%31)-.17*(1+Math.sin(u*7+seed)));q[1]=Math.min(mix(q[1],83,d*d),84);q[0]*=1+.25*d});
  s.forEach((q,i)=>{const u=i/n,a=s[Math.max(0,i-1)],b=s[Math.min(n,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,
    W=w*(1-melt*.45)*(prof=='s'?Math.min(1,.35+u*5)*(1-u**3*.92):prof=='c'?(.62+.5*u)*Math.min(1,.5+u*6):prof=='o'?.55+.45*Math.sin(u*PI*1.1+.5):Math.sin(PI*Math.min(1,u*.9+.1))**.6),
    j=(rnd(seed+i*1.7)-.5)*Math.min(w*.07,1),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;l.push([q[0]+nx*(W/2+j),q[1]+ny*(W/2+j)]);r.push([q[0]-nx*(W/2-j),q[1]-ny*(W/2-j)])});
  c.fillStyle=col;c.beginPath();l.concat(r.reverse()).forEach(q=>c.lineTo(...q));c.fill();
  // dry bristles leaving the stroke's tail
  if(w>6&&!melt&&prof!='m'){const m=s[n],a=s[n-3],dx=m[0]-a[0],dy=m[1]-a[1];c.strokeStyle=col;c.lineWidth=w*.09;c.lineCap='round';for(let i=0;i<5;i++){const o=(i/4-.5)*w*.8,d=Math.hypot(dx,dy)||1,x=a[0]-dy/d*o,y=a[1]+dx/d*o,g=.7+rnd(seed+i)*.9;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*g,y+dy*g);c.stroke()}}
}
GUARDS.push({id:'ink',draw(c,anim,t,foe){
  const I='#f4ead9',G='#b9aac4',T=foe?'#ff4f45':'#4aa3ff',p=pose(anim,t),k=p.k,m=ss(.12,1,k),sd=Math.floor(t*6)%4*31;
  const q=pose(anim,t-.09),lag=(q.dx-p.dx)*1.2-(q.lean-p.lean)*50,w=Math.sin(t*2.6)*4;
  c.fillStyle=`rgba(8,4,20,.32)`;c.beginPath();c.ellipse(p.dx*.6,85,44,6,0,0,TAU);c.fill();
  c.save();c.translate(p.dx,0);c.globalAlpha=1-ss(.85,1,k)*.25;
  const b=p.y+p.cr*9,X=y=>(60-y)*Math.sin(p.lean)*.8,a=(x,y)=>[x+X(y),y+b*clamp((80-y)/70)];
  const B=(col,wd,P,s,pr)=>brush(c,col,wd,P,s+sd,pr,m);
  // scarf, legs, coat
  B(T,11,[a(-6,-38),[-34+lag*.5+X(-38),-40+b+w*.4],[-58+lag+w,-26+b+w],[-80+lag*1.6,-34+b-w]],3,'s');
  B(G,11,[a(-8,30),a(-22,54),[-28-p.r*4,83]],5,'m');B(I,12,[a(8,30),a(22,54),[20+p.r*5,83]],6,'m');
  B(I,8,[[14+p.r*5,82],[24+p.r*5,81],[36+p.r*5,84]],8,'s');B(G,8,[[-34-p.r*4,82],[-26-p.r*4,81],[-14-p.r*4,84]],9,'s');
  // a long coat: three wide pulls of the brush, flaring at the hem
  B(G,26,[a(-10,-36),a(-17,0),a(-27+w*.4+lag*.3,40),a(-42+w+lag*.6,66)],11,'c');
  B(I,30,[a(4,-38),a(1,-2),a(-3,36),a(-8+w*.5+lag*.3,62)],12,'c');B(I,20,[a(10,-20),a(14,14),a(24+w*.3,50)],13,'c');
  B('#2a2140',2.6,[a(2,4),a(0,34),a(-2+w*.4,60)],10,'s');
  B(T,8,[a(-22,2),a(0,7),a(22,1)],14,'m');
  // sword arm and the blade, one slash
  const hx=-34+p.r*(p.r>0?70:-2),hy=-18-Math.abs(p.r)*16,[H0,H1]=a(hx,hy),sw=p.sw+p.lean,s=Math.sin(sw),o=-Math.cos(sw);
  if(anim=='attack'&&t>.32&&t<.66){c.globalAlpha=1-ss(.45,.66,t);const A=[];for(let i=0;i<=6;i++){const z=pose(anim,.3+(Math.min(t,.44)-.3)*i/6),zx=-34+z.r*(z.r>0?70:-2);A.push([zx+Math.sin(z.sw)*66,-18-Math.abs(z.r)*16-Math.cos(z.sw)*66])}brush(c,T,17,A,2+sd,'m');c.globalAlpha=1}
  B(G,12,[a(-10,-32),[...elbow(...a(-10,-32),H0,H1,21,p.r>0?-1:1)],[H0,H1]],15,'m');
  B(I,7.5,[[H0-s*10,H1-o*10],[H0+s*30,H1+o*30],[H0+s*78-o*4,H1+o*78+s*4]],16,'s');
  B(T,6,[[H0+s*9-o*10,H1+o*9+s*10],[H0+s*9+o*10,H1+o*9-s*10]],17,'m');
  // head: helm in two sweeps, horsetail, one eye
  const h=(x,y)=>a(x+4,y);
  B(T,10,[h(0,-88),[-24+lag*.7+X(-80),-98+b],[-44+lag+w*.6,-78+b],[-46+lag*1.3+w,-50+b]],18,'s');
  B('#2a2140',24,[h(-6,-52),h(4,-50),h(14,-51)],19,'m');
  // pointed helm: two pulls down from the tip, a brim, a nose guard
  B(G,17,[h(0,-90),h(-9,-76),h(-15,-56),h(-16,-44)],20,'c');B(I,20,[h(1,-92),h(6,-80),h(10,-66)],21,'c');
  B(I,7,[h(-23,-60),h(2,-63),h(28,-57)],22,'m');B(I,5,[h(13,-62),h(15,-52),h(14,-43)],23,'s');
  if(m<.3){c.fillStyle=T;c.beginPath();c.arc(...h(6,-53),2.8,0,TAU);c.fill()}
  // shield: one brushed circle with a wash of colour
  const cx=30+p.sh*12+X(-2),cy=0+b-p.sh*8+m*m*40,R=30-m*8+p.sh*2;
  c.globalAlpha=.92*(1-m);c.fillStyle='#2a2140';c.beginPath();c.ellipse(cx,cy,R*.86,R,0,0,TAU);c.fill();c.globalAlpha=(.55+.35*p.cr)*(1-m);c.fillStyle=T;c.beginPath();for(let i=0;i<22;i++){const an=i/22*TAU,rr=R*(.8+.1*rnd(i+sd));c.lineTo(cx+Math.cos(an)*rr*.86,cy+Math.sin(an)*rr)}c.fill();c.globalAlpha=1;
  const C=[];for(let i=0;i<=9;i++){const an=-2.2+i/9*TAU*.955,rr=R+i*.35;C.push([cx+Math.cos(an)*rr*.88,cy+Math.sin(an)*rr])}B(I,10,C,25,'o');
  B(I,6,[[cx-9,cy+8],[cx,cy-9],[cx+9,cy+8]],26,'m');
  if(m>.2)for(let i=0;i<14;i++){const u=ss(.2+rnd(i)*.3,.95,k),r=(2+rnd(i*3)*5)*u;c.fillStyle=i%3?I:T;c.beginPath();c.ellipse((rnd(i*5)-.5)*130*u,84-rnd(i*9)*3,r*1.7,r*.5,0,0,TAU);c.fill()}
  c.restore();
}});}
