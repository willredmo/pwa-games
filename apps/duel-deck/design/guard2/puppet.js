// Shadow puppet: jointed side-on leather shapes, light shining through punched holes, moved by rods.
GUARDS.push({id:'puppet',draw(c,anim,t,foe){
  const [M,D,E]=foe?['#b8323a','#7c1c33','#ff9a7a']:['#2c62c4','#1b3a86','#8cc4ff'];
  const p=pose(anim,t),k=p.k,q=pose(anim,t-.12),lim=ss(.1,.6,k),lit=1-ss(.45,.95,k),H=`rgb(${mix(70,255,lit)|0},${mix(45,226,lit)|0},${mix(80,150,lit)|0})`;
  shadow(c,p.dx*.6,36);
  const g=c.createRadialGradient(0,-8,6,0,-8,98);g.addColorStop(0,`rgba(255,196,96,${.5*lit})`);g.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=g;c.fillRect(-100,-108,200,200);
  const leather=(d,f=M)=>{const P=new Path2D(d);c.fillStyle=f;c.fill(P);c.strokeStyle=E;c.lineWidth=1.6;c.lineJoin='round';c.stroke(P)};
  const drop=(x,y,r,a=0)=>at(c,x,y,a,()=>{c.fillStyle=H;c.beginPath();c.moveTo(0,-r*1.7);c.quadraticCurveTo(r*1.3,r*.2,0,r);c.quadraticCurveTo(-r*1.3,r*.2,0,-r*1.7);c.fill()});
  const dot=(x,y,r,f=H)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
  const pin=(x,y)=>{dot(x,y,3.2,'#f4c668');dot(x,y,1.2,'#5b3414')};
  const rod=(x,y,X)=>{if(lim<1){c.globalAlpha=1-lim;c.strokeStyle='#c99a5a';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(X,88);c.stroke();c.globalAlpha=1}};
  c.save();c.translate(p.dx,p.y*.8+p.cr*7+lim*lim*lim*42);
  const lean=p.lean+Math.sin(t*2.6)*.025+lim*.5;
  const leg=(x,a,kn,f)=>at(c,x,18,a,()=>{at(c,0,31,kn,()=>{leather('M-6-3Q8-2 6 10L4 26Q18 27 25 34L-8 34Q-9 14-6-3Z',f);drop(0,13,2.6);dot(8,30,1.4);pin(0,0)});leather('M-10-8Q12-10 10 6L6 32-6 32Q-12 12-10-8Z',f);drop(0,12,3.4)});
  leg(-7,.3-p.r*.1-p.cr*.25-lim*1.5,-.12+p.cr*.5+lim*1.9,D);
  at(c,0,18,lean,()=>{
    const hx=-36+p.r*(p.r>0?68:-3),hy=-44-Math.abs(p.r)*12+lim*38,[ex,ey]=elbow(-8,-58,hx,hy,24,p.r>0?-1:1);
    const arm=()=>{at(c,-8,-58,Math.atan2(ey+58,ex+8)-PI/2,()=>{leather('M-7-6Q8-8 7 6L4 25-4 25Q-9 8-7-6Z',D);drop(0,10,2.4)});
      at(c,hx,hy,p.sw+lim*1.6,()=>{leather('M-5-10Q-9-40 3-74Q10-44 5-10Z','#d9973c');[-22,-34,-46,-56].forEach((y,i)=>drop(0,y,2.6-i*.3));leather('M-13-11Q0-4 13-11L10-4Q0 0-10-4Z');leather('M-3-4H3V12H-3Z')});
      at(c,ex,ey,Math.atan2(hy-ey,hx-ex)-PI/2,()=>{const l=Math.hypot(hx-ex,hy-ey);leather(`M-5-3H5L3 ${l}Q0 ${l+7}-3 ${l}Z`);pin(0,0)})};
    if(p.r<=0)arm();
    leather('M-13-66Q4-74 15-62Q18-36 9-14L22 14Q8 22-2 15Q-14 23-26 13L-9-14Q-20-38-13-66Z');
    [-52,-40,-28].forEach((y,i)=>{drop(-5,y,2.8);drop(6,y,2.8)});leather('M-13-17Q0-11 13-17L14-9Q0-3-14-9Z','#d9973c');
    for(let i=-2;i<3;i++)drop(i*8-1,8-Math.abs(i),2.7,i*-.18);
    // head in profile: long nose, almond eye, a tall fan crest
    at(c,2,-68,-lean*.5+(q.lean-p.lean)*1.4+lim*.7,()=>{
      leather('M-6-14C-34-12-46-26-40-46C-34-34-28-36-26-52C-18-42-12-46-8-60C0-46 8-44 12-34Z',D);
      drop(-31,-28,3.2,-.9);drop(-20,-34,3.2,-.5);drop(-8,-41,3.4,-.05);dot(-22,-21,1.8);dot(-10,-27,1.8);
      leather('M-6 4Q-20-10-12-26Q0-38 13-27L15-20 28-12Q29-9 18-7L17-3 13 3Q4 8-6 4Z');
      leather('M-14-20Q0-31 15-22L16-27Q0-38-13-27Z','#d9973c');c.fillStyle=H;c.beginPath();c.moveTo(3,-15);c.quadraticCurveTo(10,-20,17,-14);c.quadraticCurveTo(10,-11,3,-15);c.fill();dot(11,-15.4,1.7,'#1b1030');drop(-6,-9,2.6)});
    if(p.r>0)arm();
    at(c,27+p.sh*14,-40-p.sh*8+lim*22,-lean*.5+lim*.6,()=>{leather('M0-31A31 31 0 1 1-.1-31Z');for(let i=0;i<10;i++)drop(Math.sin(i/10*TAU)*22,-Math.cos(i/10*TAU)*22,3.1,i/10*TAU);leather('M0-12A12 12 0 1 1-.1-12Z','#d9973c');for(let i=0;i<5;i++)drop(Math.sin(i/5*TAU)*5.5,-Math.cos(i/5*TAU)*5.5,1.8,i/5*TAU)});
  });
  leg(6,-.28+p.r*-.08-p.cr*.3-lim*1.1,.16+p.cr*.55+lim*1.9,M);
  c.restore();
  rod(p.dx-1,24,p.dx-8);if(p.r<=0)rod(p.dx-36,-24,p.dx-50);rod(p.dx+27+p.sh*14,-6,p.dx+40);
}});
