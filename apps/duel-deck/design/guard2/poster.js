// Poster: flat planes, no outlines, five colours, long legs, a cape that trails the body.
GUARDS.push({id:'poster',draw(c,anim,t,foe){
  const [D,M,L,A]=foe?['#8c2434','#e2504a','#ff9b83','#ffd166']:['#2350a8','#3f86ee','#9fd0ff','#ff8a5c'],W='#fbeed3',S='#d9c4a4';
  const p=pose(anim,t),k=p.k,kn=ss(.05,.4,k),fl=ss(.45,.95,k);
  shadow(c,p.dx*.6-fl*14,34+fl*26);
  c.save();c.translate(p.dx,0);
  const hy=12+p.y*.5+p.cr*9+kn*38+fl*2, hx=-2-fl*10, lean=p.lean+kn*.12+fl*1.32;
  const leg=(x,f,col,b)=>{const hipx=hx+x*.35,kx=mix(hipx+(f-hipx)*.5+5+p.cr*7,f+18,kn),ky=mix((hy+82)/2,76,kn),fx=mix(f,f-22,kn);
    poly(c,col,hipx-8,hy,hipx+8,hy,kx+5.5,ky,kx-5.5,ky);poly(c,col,kx-5.5,ky,kx+5.5,ky,fx+4,82,fx-4,82);
    poly(c,b,fx-5,74,fx+5,72,fx+16,85,fx-6,85)};
  leg(-8,-24-p.r*5,D,S);
  c.save();c.translate(hx,hy);c.rotate(lean);
  // cape: each row down the cloth reads the pose a little further in the past
  const l=[],r=[];for(let i=0;i<=7;i++){const q=pose(anim,t-i*.045),u=i/7,w=Math.sin(t*2.6-i*.8)*5*u,dr=(q.dx-p.dx)*u*1.3-(q.lean-p.lean)*60*u;
    const y=-54+u*(112-kn*30);l.push([-12-u*42+w+dr-p.r*6*u,y-u*u*8]);r.push([10-u*18+w*.6+dr*.8,y+u*4])}
  const cape=(f,a,b)=>{c.fillStyle=f;c.beginPath();a.forEach(q=>c.lineTo(...q));b.slice().reverse().forEach(q=>c.lineTo(...q));c.fill()};
  cape(D,l,r);cape(M,l,l.map((q,i)=>[mix(q[0],r[i][0],.42+.1*Math.sin(t*2.6-i*.8)),mix(q[1],r[i][1],.4)]));
  c.restore();
  leg(8,20+p.cr*6+p.r*5,M,W);
  c.save();c.translate(hx,hy);c.rotate(lean);
  // sword arm, behind the body
  const HX=-34+p.r*(p.r>0?62:-4),HY=-16-(p.r<0?-p.r*24:p.r*12),[ex,ey]=elbow(-18,-46,HX,HY,24,p.r>0?-1:1);
  const arm=()=>{c.lineCap='round';c.lineJoin='round';c.strokeStyle=D;c.lineWidth=11;c.beginPath();c.moveTo(-18,-46);c.lineTo(ex,ey);c.lineTo(HX,HY);c.stroke();
    at(c,HX,HY,p.sw,()=>{poly(c,W,-4,-6,4,-6,3,-66,0,-76,-3,-66);poly(c,S,0,-6,4,-6,3,-66,0,-76);poly(c,A,-12,-8,12,-8,9,-2,-9,-2);poly(c,A,-2.5,-2,2.5,-2,2.5,11,-2.5,11);c.fillStyle=W;c.beginPath();c.arc(0,2,6,0,TAU);c.fill()})};
  if(p.r<=0)arm();
  poly(c,D,-10,-2,11,-2,20,34,-17,30);poly(c,L,2,-2,11,-2,20,34,5,33);
  poly(c,M,-26,-50,24,-50,10,4,-10,4);poly(c,L,4,-50,24,-50,10,4,3,4);
  poly(c,A,-11,-2,11,-2,12,5,-12,5);
  path(c,W,'M-31-40Q-30-57-14-56L-8-46Z');path(c,W,'M31-40Q30-57 14-56L8-46Z');
  // helm
  at(c,2+p.lean*10,-56,p.lean*.4+Math.sin(t*2.6)*.015,()=>{
    const q=pose(anim,t-.08),w=Math.sin(t*3)*3-(p.dx-q.dx)*1.6;
    path(c,A,`M2-46C${-14+w}-66 ${-40+w}-58 ${-46+w}-30C${-34+w}-42 -20-40 -6-34Z`);
    path(c,S,'M-15 2L-16-24Q-14-44 3-46Q19-42 19-22L20-4 10 6Z');path(c,W,'M3-46Q19-42 19-22L20-4 10 6 4 3Z');
    poly(c,'#1b1533',-4,-24,20,-24,20,-18,-3,-19);poly(c,'#1b1533',9,-19,13,-19,12,-3,10,-3)});
  if(p.r>0)arm();
  // shield
  at(c,24+p.sh*11,-14-p.sh*9+kn*14,-p.lean*.6-.04+fl*.3,()=>{path(c,W,'M-19-32Q0-40 19-32Q21 6 0 34Q-21 6-19-32Z');path(c,M,'M-15-28Q-7-32 0-33L0 27Q-16 4-15-28Z');path(c,L,'M15-28Q7-32 0-33L0 27Q16 4 15-28Z');
    c.fillStyle=W;c.beginPath();c.arc(0,-9,9,0,TAU);c.fill();c.fillStyle=A;c.beginPath();c.arc(0,-9,4.5,0,TAU);c.fill()});
  c.restore();c.restore();
}});
