// Constellation: a handful of star positions joined by faint lines, each star trailing the pose by its own delay.
{const rn=n=>{const x=Math.sin(n*91.7)*4375.85;return x-Math.floor(x)};
// [name, closed, points]
const P=[['cape',1,[-14,-48,-34,-14,-52,34,-40,60,-18,46,-8,4]],['leg',1,[-10,16,-2,20,-14,50,-14,78,-2,84,-28,84,-25,50]],['leg2',1,[2,18,14,16,28,50,26,78,40,84,14,84,16,52]],
  ['body',1,[-22,-46,0,-54,24,-46,18,-14,15,18,0,28,-13,18,-14,-14]],['head',1,[-14,-56,-17,-76,-4,-94,14,-88,20,-72,18,-58,4,-50]],['crest',0,[-4,-94,-18,-106,-36,-100,-46,-82,-48,-64]],['visor',0,[-4,-74,8,-72,20,-73]]];
GUARDS.push({id:'stars',draw(c,anim,t,foe){
  const [T,G,W]=foe?['255,92,84','255,170,90','#fff0df']:['86,150,255','120,230,255','#f2f8ff'];
  const L=[0,.05,.1,.15].map(d=>pose(anim,t-d)),p=L[0],k=p.k,bl=ss(.12,.9,k);
  const fr=q=>{const s=Math.sin(q.lean),b=q.y*1.2+q.cr*8;return(x,y)=>[x+q.dx+(60-y)*s*.8,y+b*clamp((84-y)/50)]};
  const F=L.map(fr);let n=0;
  // where a star is: its lagged place, then drifting off once the figure lets go
  const st=(x,y,lag=0)=>{const i=n++,[X,Y]=F[lag](x,y),a=rn(i)*TAU,r=bl*(30+rn(i+50)*60);return[X+Math.cos(a+bl*2)*r*.9,Y+Math.sin(a+bl*2)*r*.7-bl*bl*34,i]};
  const star=([x,y,i],r=1)=>{const tw=.75+.35*Math.sin(t*3+i*2.4),R=(1.5+rn(i+9)*1.5)*tw*r*(1-ss(.75,1,k));if(R<=0)return;c.fillStyle=`rgba(${G},.22)`;c.beginPath();c.arc(x,y,R*3,0,TAU);c.fill();c.fillStyle=W;c.beginPath();c.arc(x,y,R,0,TAU);c.fill();if(rn(i+9)>.62){c.globalAlpha=.8;c.fillRect(x-R*3.4,y-.45,R*6.8,.9);c.fillRect(x-.45,y-R*3.4,.9,R*6.8);c.globalAlpha=1}};
  const shape=(S,close,fill,r)=>{if(close){c.fillStyle=`rgba(${T},${fill*(1-bl)})`;c.beginPath();S.forEach(s=>c.lineTo(s[0],s[1]));c.fill()}c.strokeStyle=`rgba(${G},${.75*(1-bl)})`;c.lineWidth=1.5;c.beginPath();S.forEach(s=>c.lineTo(s[0],s[1]));if(close)c.closePath();c.stroke();S.forEach(s=>star(s,r))};
  const g=c.createRadialGradient(p.dx,-6,4,p.dx,-6,96);g.addColorStop(0,`rgba(${T},${.34*(1-bl)})`);g.addColorStop(1,`rgba(${T},0)`);c.fillStyle=g;c.fillRect(-110,-110,220,220);shadow(c,p.dx*.6,34,.2*(1-bl));
  // dust turning slowly around the figure
  for(let i=0;i<26;i++){const a=rn(i+200)*TAU+t*(.12+rn(i)*.2),r=30+rn(i+300)*56;c.fillStyle=`rgba(${G},${(.2+rn(i+400)*.4)*(1-bl*.7)})`;c.beginPath();c.arc(p.dx*.7+Math.cos(a)*r*(1+bl*.4),-8+Math.sin(a)*r*.9-bl*20,.6+rn(i+7)*.8,0,TAU);c.fill()}
  const pts=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o};
  const HX=-36+p.r*(p.r>0?70:-2),HY=-16-Math.abs(p.r)*16;
  const sword=()=>{const o=(q,l,s)=>{const X=-36+q.r*(q.r>0?70:-2),Y=-16-Math.abs(q.r)*16,S=Math.sin(q.sw),C=-Math.cos(q.sw);return[X+S*l-C*s,Y+C*l+S*s]};
    if(anim=='attack'&&t>.3&&t<.75){const a=1-ss(.48,.75,t);c.lineCap='round';for(let i=0;i<9;i++){const z=pose(anim,Math.min(t,.46)-i*.014),y=pose(anim,Math.min(t,.46)-(i+1)*.014);c.strokeStyle=`rgba(${G},${a*(1-i/9)*.7})`;c.lineWidth=(9-i)*1.500;c.beginPath();c.moveTo(...F[0](...o(z,70,0)));c.lineTo(...F[0](...o(y,70,0)));c.stroke()}}
    shape([[-18,-44],[...elbow(-18,-44,HX,HY,23,p.r>0?-1:1)],[HX,HY]].map(a=>st(...a)),0,0,1);
    shape([[4,-5],[62,-5],[78,0],[62,5],[4,5]].map(a=>st(...o(p,...a))),1,.75,1);shape([[4,-13],[4,13]].map(a=>st(...o(p,...a))),0,0,1.2)};
  P.forEach(([nm,cl,a],i)=>{const S=pts(a).map(([x,y],j)=>{if(nm=='leg')x-=p.r*4*clamp((y-20)/60);if(nm=='leg2')x+=p.r*5*clamp((y-20)/60);let lag=nm=='cape'?Math.min(3,Math.max(0,3-Math.abs(j-2.5)|0)):nm=='crest'?Math.min(3,j):nm=='head'?1:0;if(nm=='cape'&&j>0&&j<5){x+=Math.sin(t*2.6-j*.7)*3-p.r*4}if(nm=='crest')x+=Math.sin(t*2.8-j*.6)*j*.8;const q=st(x,y,lag);if(lag&&(nm=='cape'||nm=='crest'))q[0]+=(L[lag].dx-p.dx)*.1;return q});
    if(i==3&&p.r<=0)sword();shape(S,cl,nm=='body'?.55:nm=='head'?.62:nm=='cape'?.22:.38,nm=='visor'?1.15:.9)});
  if(p.r>0)sword();
  const sx=30+p.sh*13,sy=-6-p.sh*9,z=1+p.cr*.12,S=pts([-19,-32,0,-37,19,-32,21,-4,12,20,0,34,-12,20,-21,-4]).map(([x,y])=>st(sx+x*z,sy+y*z));
  c.fillStyle=`rgba(20,14,52,${.7*(1-bl)})`;c.beginPath();S.forEach(s=>c.lineTo(s[0],s[1]));c.fill();shape(S,1,.6+.2*p.cr,1);
  shape([[-12,-6],[0,-18],[12,-6]].map(([x,y])=>st(sx+x,sy+y)),0,0,1);star(st(sx,sy+5),1.9);
  if(p.cr>.05&&anim=='guard')for(let i=0;i<3;i++){c.strokeStyle=`rgba(${G},${.5*p.cr*(1-i*.3)})`;c.lineWidth=2-i*.5;c.beginPath();c.arc(p.dx+6,-4,72+i*6+Math.sin(t*6+i)*1.500,-1.25,1.05);c.stroke()}
}});}
