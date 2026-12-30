// Empty armour: eight plates held in place by a small flame. Nothing is jointed, each plate follows the pose with its own delay.
GUARDS.push({id:'armour',draw(c,anim,t,foe){
  const [T,TD,TL,F,FG]=foe?['#d9403f','#8f1f35','#ff8a76','#ffd27a','255,150,60']:['#2f73e6','#1c3f9c','#86bdff','#a8f4ff','80,200,255'],S='#dfe6f5',SD='#8f9cc0',SH='#ffffff',Y='#f4c25a',V='#171029';
  const p0=pose(anim,t),k=p0.k,T0=t*2.6;
  // a plate: delay, rest place, how far it floats, where it lands when the flame goes out
  const pl=(d,x,y,fl,land,turn,f)=>{const p=pose(anim,t-d),u=bounce((k-.12-d*.6)/.6),fy=y+Math.sin(T0-d*30)*fl+p.cr*8,s=Math.sin(p.lean),X=x+p.dx+(60-y)*s*.8;
    at(c,mix(X,x*1.5+land*.2,ss(.1,.6,k)),mix(fy,land,u),p.lean*.8+turn*u,()=>f(p))};
  const glow=(x,y,r,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${FG},${a})`);g.addColorStop(1,`rgba(${FG},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
  shadow(c,p0.dx*.6,38,.3);
  const live=1-ss(.02,.3,k),x0=p0.dx;
  glow(x0,-2,62,.3*live+.12*p0.cr);
  const sword=()=>pl(.03,-40+p0.r*(p0.r>0?80:-2),-14-Math.abs(p0.r)*16,2.2,78,-1.2,p=>{c.rotate(p.sw);
    poly(c,S,-6,-8,0,-8,0,-80,-6,-68);poly(c,SD,6,-8,0,-8,0,-80,6,-68);poly(c,T,-1.5,-12,1.5,-12,1.5,-58,-1.5,-58);path(c,Y,'M-16-12Q0-6 16-12L14-4Q0 0-14-4Z');poly(c,TD,-3,-3,3,-3,3,14,-3,14);path(c,Y,'M-5 14h10l-5 7z');
    path(c,SD,'M-10-5h19l2 10-6 7h-13l-5-7z');path(c,S,'M-10-5h13l-2 17h-7l-5-7z')});
  if(p0.r<=0)sword();
  pl(.09,-16,72,1.2,77,-.5,()=>{path(c,SD,'M-11-16h15l3 12 12 6v7h-32z');path(c,TD,'M-11-16h15l1 5h-17z')});
  pl(.07,16,74,1.2,77,.3,()=>{path(c,S,'M-11-16h15l3 12 12 6v7h-32z');path(c,SD,'M-13 3h32v6h-32z');path(c,T,'M-11-16h15l1 5h-17z')});
  pl(.07,-29,-34,1.8,70,-1.4,()=>{path(c,SD,'M-15 12Q-20-14 4-15Q14-12 13 8Z');path(c,TD,'M-15 12l28-4 0 5-28 5z')});
  // the flame that wears it
  if(live>0){for(let i=0;i<3;i++){const s=(1-i*.28)*live,w=Math.sin(t*7+i)*3;c.fillStyle=[`rgba(${FG},.55)`,F,'#fff'][i];c.beginPath();c.moveTo(x0-15*s,34);c.quadraticCurveTo(x0-22*s,10,x0+w*.5,34-62*s);c.quadraticCurveTo(x0+22*s,10,x0+15*s,34);c.quadraticCurveTo(x0,46,x0-15*s,34);c.fill()}}
  if(k>.05){const u=ss(.05,.8,k);c.globalAlpha=1-u;glow(0,-20-u*70,26,.9);c.fillStyle=F;c.beginPath();c.ellipse(Math.sin(u*9)*8,-20-u*70,7*(1-u*.5),12*(1-u*.4),0,0,TAU);c.fill();c.globalAlpha=1}
  pl(.05,0,40,1.4,72,.25,()=>{path(c,TD,'M-22-10h44l5 22-14-4-13 9-13-9-14 4z');path(c,T,'M0-10h22l5 22-14-4-13 9z');path(c,Y,'M-23-13h46v6h-46z')});
  pl(.02,0,-14,1.6,58,-.35,()=>{path(c,SD,'M-27-22L-10-28H12L28-22 24 8 0 20-24 8Z');path(c,S,'M2-28H12L28-22 24 8 2 19Z');path(c,TD,'M-9-28 0-16 0 20-10 15Z');path(c,T,'M11-28 0-16 0 20 11 14Z');path(c,Y,'M0-10l6 8-6 9-6-9z');path(c,SH,'M23-19l3-1-3 24-3 2z')});
  pl(.12,2,-50,2.4,64,.9,p=>{
    const q=pose(anim,t-.2),w=Math.sin(T0)*4+(q.dx-p.dx)*1.4;
    path(c,TD,`M2-42C-10-62 ${-38+w}-58 ${-44+w}-26C${-34+w}-34-20-30-10-24Z`);path(c,T,`M2-42C-8-54 ${-28+w}-54 ${-36+w}-36C-22-42-14-36-8-28Z`);
    path(c,SD,'M-20 4Q-24-40 2-44Q26-40 24-4L14 10-6 10Z');path(c,S,'M2-44Q26-40 24-4L14 10 6 10Z');
    path(c,V,'M-6-20Q8-26 25-20L24-11 14-10 12 8 5 8 4-10-6-11Z');path(c,Y,'M-22-24l3-5Q4-36 25-28v5Q4-30-22-24z');
    if(live>0){c.fillStyle=F;c.globalAlpha=live;glow(9,-15,18,.6);c.fillStyle=F;c.beginPath();c.ellipse(1,-15.5,3.4,2.4,0,0,TAU);c.ellipse(18,-15.5,3.4,2.4,0,0,TAU);c.fill();c.globalAlpha=1}});
  if(p0.r>0)sword();
  pl(.08,25,-36,1.8,72,1.3,()=>{path(c,S,'M-14 9Q-14-14 6-15Q19-11 18 10Z');path(c,T,'M-14 9l32 1v5l-31-1z');path(c,SH,'M-8-3Q-5-12 5-12l0 2Q-3-9-6-2z')});
  pl(.05,37+p0.sh*13,8-p0.sh*10,2.4,64,.7,()=>{path(c,Y,'M-23-36H23V6Q20 30 0 42Q-20 30-23 6Z');path(c,TD,'M-19-32H0V37Q-17 27-19 5Z');path(c,T,'M19-32H0V37Q17 27 19 5Z');path(c,S,'M-19-14L0-2 19-14V-5L0 8-19-5Z');path(c,TL,'M14-29h3v24h-3z');
    if(p0.cr>0){c.globalAlpha=clamp(p0.cr)*live;glow(0,0,60,.45);c.globalAlpha=1}});
}});
