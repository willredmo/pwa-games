// Beetle: a rhinoceros beetle standing up. Its armour is its own shell, which opens into wings to cover an ally.
GUARDS.push({id:'beetle',draw(c,anim,t,foe){
  const [A,B,C,K]=foe?['#ffb27a','#d63a4c','#6a1440','#2c0d25']:['#7ff0e0','#2f7be0','#2a2b8f','#141440'],U='#e9b878',UD='#a86a42';
  const p=pose(anim,t),k=p.k,q=pose(anim,t-.08),fl=bounce((k-.1)/.55),tw=k>=1?0:Math.sin(t*38)*.12*ss(.5,.6,k)*(1-ss(.8,1,k)),op=Math.max(0,p.cr);
  const sh=(x,y,r,a=1)=>{const g=c.createRadialGradient(x,y,2,x+4,y+6,r);g.addColorStop(0,A);g.addColorStop(.35,B);g.addColorStop(1,C);return g};
  const limb=(w,col,...a)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.stroke()};
  shadow(c,p.dx*.6,40+fl*10);
  c.save();c.translate(p.dx+fl*46,85-fl*38);c.rotate(-fl*1.75);c.translate(0,-85+p.y+p.cr*5);
  const s=Math.sin(p.lean)*40;
  // legs
  const curl=fl*22;
  limb(9,K,-8,34,-24-p.r*4,54-curl*.4,-20-p.r*4+curl,78-p.y-p.cr*5-curl);limb(9,K,-20-p.r*4+curl,79-p.y-p.cr*5-curl,-9-p.r*4+curl,81-p.y-p.cr*5-curl);
  limb(10,C,10,34,24+p.r*4,54-curl*.3,18+p.r*4+curl*.6,78-p.y-p.cr*5-curl);limb(9,C,18+p.r*4+curl*.6,79-p.y-p.cr*5-curl,32+p.r*4+curl*.4,81-p.y-p.cr*5-curl);
  c.translate(0,20);c.rotate(p.lean+tw);c.translate(0,-20);
  // see-through wings, only when the shell opens
  if(op>.02)for(let i=0;i<2;i++)at(c,-8,-34,-.5-op*(.75+i*.5)+Math.sin(t*50+i)*.05*op,()=>{c.fillStyle=foe?'rgba(255,190,150,.38)':'rgba(170,240,255,.38)';c.strokeStyle=foe?'rgba(255,220,190,.8)':'rgba(215,250,255,.8)';c.lineWidth=1.2;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-26,-20,-30,-66,-6,-84);c.bezierCurveTo(16,-66,16,-24,0,0);c.fill();c.stroke();c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-10,-40,-6,-80);c.moveTo(-3,-26);c.lineTo(-19,-50);c.moveTo(-4,-34);c.lineTo(8,-58);c.stroke()});
  const HX=-38+p.r*(p.r>0?72:-1),HY=-14-Math.abs(p.r)*18+fl*6,[ex,ey]=elbow(-12,-28,HX,HY,24,p.r>0?-1:1);
  const arm=()=>{limb(9,K,-12,-28,ex,ey,HX,HY);at(c,HX,HY,p.sw,()=>{ // a long thorn
      const g=c.createLinearGradient(-6,0,6,0);g.addColorStop(0,'#fff3d6');g.addColorStop(1,'#c98f5c');c.fillStyle=g;c.beginPath();c.moveTo(-7,-4);c.quadraticCurveTo(-7,-46,6,-80);c.quadraticCurveTo(11,-40,7,-4);c.fill();path(c,B,'M-10-8Q0-3 10-8L9-1Q0 4-9-1Z');limb(6,K,0,0,0,10)});c.fillStyle=C;c.beginPath();c.arc(HX,HY,6.5,0,TAU);c.fill()};
  if(p.r<=0)arm();
  // back shell
  at(c,-6,-34,op*.5,()=>{c.fillStyle=sh(-18,14,62);c.beginPath();c.moveTo(4,-6);c.bezierCurveTo(-36,-14,-46,36,-24,78);c.bezierCurveTo(-4,76,8,50,8,10);c.fill();c.strokeStyle=K;c.lineWidth=1.6;c.globalAlpha=.45;c.beginPath();c.moveTo(-8,-6);c.quadraticCurveTo(-28,28,-19,72);c.moveTo(0,0);c.quadraticCurveTo(-12,30,-8,64);c.stroke();c.globalAlpha=.75;c.strokeStyle='#fff';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-26,16);c.quadraticCurveTo(-31,32,-27,46);c.stroke();c.globalAlpha=1});
  // ringed belly
  path(c,UD,'M-8-36Q22-40 24-8Q26 26 8 44Q-10 40-14 10Z');for(let i=0;i<4;i++){const y=-8+i*13;c.fillStyle=U;c.beginPath();c.ellipse(9-i*1.6,y,14-i*1.8,5.4,.08,0,TAU);c.fill()}
  // chest plate
  c.fillStyle=sh(-2,-42,42);c.beginPath();c.moveTo(-24,-26);c.bezierCurveTo(-26,-56,24,-60,30,-28);c.bezierCurveTo(18,-16,-10,-14,-24,-26);c.fill();
  // head and horn
  at(c,12,-48,-p.lean*.4+(q.lean-p.lean)*.8+Math.sin(t*2.6-.5)*.03+(anim=='attack'&&p.r<0?p.r*.15:0),()=>{
    limb(2.4,K,14,-14,26,-26+Math.sin(t*5)*2,37,-24+Math.sin(t*5)*4);
    c.fillStyle=sh(2,-12,38);c.beginPath();c.moveTo(-8,-12);c.bezierCurveTo(2,-26,8,-46,-6,-64);c.bezierCurveTo(20,-56,28,-34,22,-14);c.fill();
    c.fillStyle=sh(0,-12,30);c.beginPath();c.moveTo(-16,-2);c.bezierCurveTo(-18,-26,20,-30,26,-8);c.bezierCurveTo(27,6,4,12,-16,-2);c.fill();
    path(c,K,'M16 1Q28-2 27 7Q20 9 15 5Z');
    c.fillStyle='#fff6da';c.beginPath();c.ellipse(11,-8,8,8.6,0,0,TAU);c.fill();c.fillStyle=K;c.beginPath();if(k>.6){c.strokeStyle=K;c.lineWidth=2.4;c.moveTo(7,-12);c.lineTo(15,-4);c.moveTo(15,-12);c.lineTo(7,-4);c.stroke()}else{c.ellipse(13.4,-7.6,4.6,5.6,0,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(15,-10,1.8,0,TAU);c.fill()}
    path(c,C,'M0-17Q12-22 22-13L20-9Q11-16 1-12Z');c.globalAlpha=.8;c.strokeStyle='#fff';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(16,-30);c.quadraticCurveTo(17,-42,9,-51);c.stroke();c.globalAlpha=1});
  if(p.r>0)arm();
  // shield: a second shell case
  const X=36+p.sh*12,Y=0-p.sh*10;limb(9,C,16,-28,28,-10,X,Y);
  at(c,X,Y,-.06-p.lean*.5,()=>{c.fillStyle=K;c.beginPath();c.ellipse(0,0,25,35,0,0,TAU);c.fill();c.fillStyle=sh(-8,-14,46);c.beginPath();c.ellipse(0,0,22,32,0,0,TAU);c.fill();c.strokeStyle=K;c.lineWidth=2;c.beginPath();c.moveTo(0,-32);c.lineTo(0,32);c.stroke();c.fillStyle='#ffe2a0';[[-10,-10],[10,-10],[-10,10],[10,10]].forEach(([x,y])=>{c.beginPath();c.ellipse(x,y,4,5,0,0,TAU);c.fill()});c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.arc(0,0,17,-2.7,-1.95);c.stroke()});
  c.restore();
}});
