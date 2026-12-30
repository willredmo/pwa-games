// Totem: three carved, painted logs stacked up. Each log follows the one below it, so the whole stack wobbles.
GUARDS.push({id:'totem',draw(c,anim,t,foe){
  const [A,B]=foe?['#e2483f','#8e2230']:['#3d8bea','#1f4a9e'],W=['#7d4327','#c98247','#efb274','#a65f33'],I='#fbeccb',N='#2b1526',Y='#f5bd45';
  const p=pose(anim,t),k=p.k;shadow(c,p.dx*.5,40+ss(.2,.7,k)*18);c.save();c.translate(0,85);c.scale(1.05,1.05);c.translate(0,-85);
  const wood=w=>{const g=c.createLinearGradient(-w,0,w,0);W.forEach((v,i)=>g.addColorStop([0,.42,.72,1][i],v));return g},sag=6;
  // a log: curved top and bottom so it reads as round, with grain
  const log=(w,h,top)=>{c.fillStyle=wood(w);c.beginPath();c.moveTo(-w,-h);c.quadraticCurveTo(0,-h+sag*2,w,-h);c.lineTo(w,h);c.quadraticCurveTo(0,h+sag*2,-w,h);c.closePath();c.fill();
    c.fillStyle=top||'#f3c78f';c.beginPath();c.ellipse(0,-h,w,sag,0,0,TAU);c.fill();c.strokeStyle='#b9743f';c.lineWidth=1.2;[.7,.4].forEach(r=>{c.beginPath();c.ellipse(0,-h,w*r,sag*r,0,0,TAU);c.stroke()});
    c.strokeStyle='rgba(80,34,20,.28)';c.lineWidth=1.4;[-.78,-.5,.55,.84].forEach((x,i)=>{c.beginPath();c.moveTo(w*x,-h+sag*1.300);c.lineTo(w*x+(i%2?2:-1),h*(.2+i*.2));c.stroke()})};
  const band=(w,y,h,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(0,y+sag*2,w,y);c.lineTo(w,y+h);c.quadraticCurveTo(0,y+h+sag*2,-w,y+h);c.fill();c.fillStyle='rgba(43,21,38,.28)';c.fillRect(-w,y,w*.42,h+2)};
  const mir=(f,d)=>{[1,-1].forEach(s=>{c.save();c.scale(s,1);path(c,f,d);c.restore()})};
  // stack positions: y of each log's middle, with lag up the stack; in death each rolls to its own spot
  const hop=(d)=>anim=='attack'?-Math.sin(clamp((t-.22-d)/.26)*PI)*9:0,q1=pose(anim,t-.05),q2=pose(anim,t-.1);
  const wob=Math.sin(t*2.6)*.02,sq=p.cr*4;
  const place=(d,x,y,r,X,Yy,rr,f)=>{const u=clamp((k-d)/.55),m=ss(0,1,u);at(c,mix(x,X,m),mix(y,Yy,bounce(u)),mix(r,rr,m),f)};
  const s1=Math.sin(q1.lean+wob),s2=Math.sin(q2.lean+wob*2);
  const base=()=>place(.3,p.dx,64+hop(0),0,14,62,1.57,()=>{log(33,20);band(33,-10,5,Y);band(33,8,6,A);mir(I,'M4 3L14-1 14 14 4 18Z');path(c,N,'M-4 5h8v14h-8z')});
  const mid=()=>place(.16,p.dx+s1*36,21+hop(.03)+p.y*.5+sq,q1.lean*.7+wob,-40,58,-1.500,()=>{log(28,22);band(28,-18,6,A);band(28,-9,2.500,I);
    // a carved belly face, gritting its teeth
    mir(I,'M5-4Q14-8 21-3Q18 5 8 3Z');mir(N,'M9-3.500Q14-5 17-1Q13 3 9 1Z');path(c,N,'M-15 10Q0 17 15 10L13 21Q0 28-13 21Z');[-9,-3,3,9].forEach(x=>path(c,I,`M${x-2.500} ${14.500-Math.abs(x)*.12}h5v8h-5z`))});
  const head=()=>place(.04,p.dx+s2*78,-27+hop(.06)+p.y+sq*2,q2.lean*1.100+wob*2,44,58,1.9,()=>{
    mir(B,'M22-14Q48-34 44-4Q36 2 24 6Z');mir(Y,'M25-9Q38-20 37-4Q32 0 26 1Z');
    log(26,25,A);band(26,-25,9,A);band(26,-15,3,Y);
    path(c,A,'M-7-30L0-54 7-30Q0-26-7-30Z');path(c,Y,'M-3-32L0-44 3-32Q0-30-3-32Z');mir(A,'M9-30L20-46 20-28Q14-26 9-30Z');
    const bl=k>.05?1:Math.sin(t*1.3)>.985?1:0;mir(I,'M4-3Q14-12 23-4Q20 7 8 6Z');if(bl)mir(N,'M7 0h13v3h-13z');else mir(N,'M10-3Q15-7 19-2Q15 5 10 3Z');mir(N,'M2-6Q12-15 24-8L23-4Q12-11 4-2Z');
    path(c,W[0],'M-5 0L5 0 8 13Q0 18-8 13Z');path(c,W[2],'M0 0L5 0 8 13 1 15Z');path(c,A,'M-16 18Q0 25 16 18L13 26Q0 33-13 26Z');[-8,0,8].forEach(x=>path(c,I,`M${x-3} ${21.500-Math.abs(x)*.1}h6l-3 7z`))});
  const hx=-42+p.r*(p.r>0?66:-1),hy=16-Math.abs(p.r)*22+p.y*.5+sq;
  const club=()=>{const u=ss(0,1,(k-.1)/.4);at(c,mix(p.dx+s1*30+hx,-66,u),mix(hy,78,bounce((k-.1)/.4)),mix(p.sw,-1.500,u),()=>{c.fillStyle=W[3];c.fillRect(-4,-10,8,28);path(c,W[1],'M-6-8L-12-50Q0-74 12-50L6-8Z');path(c,W[2],'M1-8L2-66Q12-60 12-50L6-8Z');path(c,A,'M-9-28H9L10-37H-10Z');path(c,I,'M-12-46l-7 3 7 5zM12-46l7 3-7 5zM-9-28l-7 3 6 5zM9-28l7 3-6 5z');path(c,Y,'M-7-12H7L6-6H-6Z')})};
  if(p.r<=0)club();
  base();mid();head();if(p.r>0)club();
  const u=ss(0,1,(k-.12)/.5);at(c,mix(p.dx+s1*34+40+p.sh*12,58,u*.4),mix(20-p.sh*12+sq,50,bounce((k-.12)/.5)),-p.lean*.5+u*.5,()=>{
    path(c,W[0],'M-21-36Q0-48 21-36Q29 0 16 32Q0 46-16 32Q-29 0-21-36Z');path(c,W[2],'M-17-33Q0-43 17-33Q24 0 13 29Q0 40-13 29Q-24 0-17-33Z');path(c,A,'M-17-33Q0-43 17-33L20-16 0-6-20-16Z');path(c,B,'M0-6L20-10Q21 12 13 29Q0 40-13 29Q-21 12-20-10Z');
    mir(I,'M3-22Q9-27 15-22Q12-16 4-17Z');path(c,I,'M0 2L10 10 0 26-10 10Z');path(c,Y,'M0 7L5 11 0 19-5 11Z')});
  c.restore();
}});
