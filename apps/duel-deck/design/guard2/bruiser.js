// Bruiser: tiny head, enormous shoulders, a shield like a castle door. Soft gradients with two coloured rim lights.
GUARDS.push({id:'bruiser',draw(c,anim,t,foe){
  const [A,B,C]=foe?['#ff8b6e','#c9343f','#5a1331']:['#74b4ff','#2f62cf','#1b2268'],R='#ffb35c',V='#8a6bff';
  const p=pose(anim,t),k=p.k,q=pose(anim,t-.07),kn=ss(.05,.35,k),fl=bounce((k-.35)/.5),br=Math.sin(t/2.4*TAU);
  const lin=(x,y,X,Y,...s)=>{const g=c.createLinearGradient(x,y,X,Y);s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g};
  // fill a shape, then light its two edges from inside
  const vol=(d,f,rim=3)=>{const P=new Path2D(d);c.save();c.fillStyle=f;c.fill(P);c.clip(P);c.lineWidth=rim*2;c.globalAlpha=.85;c.strokeStyle=R;c.translate(-rim*.9,rim*.5);c.globalCompositeOperation='lighter';c.globalAlpha=.32;c.stroke(P);c.strokeStyle=V;c.translate(rim*2.2,-rim*.3);c.globalAlpha=.3;c.stroke(P);c.restore()};
  shadow(c,p.dx*.6,52,.36);
  c.save();c.translate(p.dx-fl*14,0);
  const steel=lin(-14,0,14,0,'#5d6592','#aab4d8','#eef2ff');
  const boot=(x,f)=>at(c,x,0,0,()=>{vol(`M-12 ${44+kn*22}L12 ${44+kn*22}L13 72 22 78V85H-13Z`,f,2)});
  boot(-22-p.r*4,lin(0,40,0,85,C,foe?'#3a1030':'#2b2f7a'));boot(20+p.r*5,lin(0,40,0,85,B,C));
  c.translate(0,p.y+p.cr*7+kn*20);c.translate(0,46-fl*30);c.rotate(p.lean*.8+kn*.1+fl*1.12);c.translate(0,-46);
  const hx=-56+p.r*(p.r>0?90:4),hy=22-Math.abs(p.r)*34,[ex,ey]=elbow(-40,-34,hx,hy,36,p.r>0?-1:1);
  const arm=()=>{c.lineCap='round';c.strokeStyle=lin(-60,-40,-20,20,B,C);c.lineWidth=22;c.beginPath();c.moveTo(-40,-34);c.lineTo(ex,ey);c.stroke();
    at(c,hx,hy,p.sw*.92-.05,()=>{vol('M-9-8L-10-56 2-72 10-60 9-8Z',lin(-10,0,10,0,'#7f88b4','#dfe5fa','#ffffff'),2);vol('M-17-12H17L14-3H-14Z','#e8a640',1.5);c.fillStyle='#4a2a3a';c.fillRect(-3.5,-3,7,18);c.fillStyle='#e8a640';c.beginPath();c.arc(0,17,5,0,TAU);c.fill()});
    at(c,(ex+hx*2)/3,(ey+hy*2)/3,Math.atan2(hy-ey,hx-ex)-PI/2,()=>vol('M-13-22Q0-28 13-22L17 8Q14 24 0 24Q-14 24-17 8Z',steel,2.5));};
  if(p.r<=0)arm();
  vol('M-24 26H26L32 54 12 50 2 58-10 50-30 54Z',lin(0,26,0,58,B,C),2);
  const w=1+br*.012;c.save();c.translate(0,-10);c.scale(w,w);c.translate(0,10);
  vol('M-54-44Q-40-66-6-64H16Q48-64 56-42Q52-4 30 30Q2 40-26 30Q-50-2-54-44Z',lin(-40,-60,36,36,A,B,C));
  vol('M-30-40Q2-52 34-40L22 6Q2 16-18 6Z',lin(-20,-46,24,10,'#8d97c4','#dfe5fa','#8d97c4'),2);path(c,foe?'#ffd36b':'#ffd36b','M2-32L14-17 2-1-10-17Z');path(c,B,'M2-25L8.500-17 2-8-4.500-17Z');
  c.restore();vol('M-30 20Q2 32 32 20L31 31Q2 43-28 31Z',lin(0,20,0,40,'#7a4a3a','#3d2030'),1.5);vol('M-6 23H12V39H-6Z','#e8a640',1.5);
  // the small head, sunk between the shoulders
  at(c,5,-58,-p.lean*.6+(q.lean-p.lean)+fl*.25,()=>{const wv=Math.sin(t*3)*2+(q.dx-p.dx);path(c,foe?'#ffd36b':'#ff8a4a',`M-2-26C-6-44 ${-24+wv}-46 ${-30+wv}-28C-20-34-12-28-8-20Z`);vol('M-15 6L-16-14Q-12-30 2-30Q16-29 18-13L18 6Q2 14-15 6Z',steel,2);path(c,'#140e2b','M-8-13H19V-6H-8Z');
    c.fillStyle='#ffe9a8';if(k<.4){c.fillRect(1,-11.500,5,3.500);c.fillRect(11,-11.500,5,3.500)}c.fillStyle='rgba(20,14,43,.55)';[0,1,2].forEach(i=>c.fillRect(3+i*5,-2,2,8))});
  // pauldrons
  at(c,-42,-44,-(p.r<0?-p.r*.3:0),()=>{vol('M-24 14Q-30-20 2-24Q26-20 22 12Q0 2-24 14Z',lin(-20,-24,16,14,A,B,C));path(c,'#e8a640','M-25 9Q0-3 22 7L22 13Q0 3-24 15Z')});
  if(p.r>0)arm();
  at(c,48,-42,p.sh*-.15,()=>{vol('M-22 12Q-26-20 0-24Q28-20 24 14Q0 2-22 12Z',lin(-20,-24,20,14,A,B,C));path(c,'#e8a640','M-23 7Q0-3 24 9L24 15Q0 3-22 13Z')});
  // the door
  at(c,46+p.sh*12,16-p.sh*12,-p.lean*.7-.03,()=>{vol('M-25-46Q0-58 27-46V46Q0 58-25 46Z',lin(-24,-40,26,46,'#e9b45a','#b3702f','#5c2f2c'));vol('M-19-40Q0-49 21-40V40Q0 49-19 40Z',lin(-20,-40,22,40,A,B,C),2);
    c.strokeStyle='rgba(10,8,40,.35)';c.lineWidth=2;c.beginPath();c.moveTo(-6,-44);c.lineTo(-6,44);c.moveTo(8,-44);c.lineTo(8,44);c.stroke();
    vol('M-19-22H21V-12H-19Z',steel,1);vol('M-19 14H21V24H-19Z',steel,1);c.fillStyle='#fff';[-13,1,15].forEach(x=>[-17,19].forEach(y=>{c.beginPath();c.arc(x,y,2.4,0,TAU);c.fill()}));
    path(c,'#ffd36b','M-9-7H-4V-3H-1V-7H4V-3H7V-7H11V9H-9Z')});
  c.restore();
}});
