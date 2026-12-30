// The End pick page: every version of every moment at the end of a round, drawn with the game's own ink units.
// A version is a function (s, u): u = seconds since it began (it runs on past its length, so it must settle).
// It changes the scene `s` before it is drawn; s.over holds effects drawn on top.
const W=360,H=300,HP=200,ATK=[8,14,9],SUM=31;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,io=v=>{v=cl(v);return v*v*(3-2*v)},out=v=>1-(1-cl(v))**3,inn=v=>cl(v)**3;
const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const TALL={guard:189,bulwark:187,squire:154,knight:204,sentinel:200,striker:206,berserker:207,lancer:212,skirmisher:150,archer:178,herald:213,medic:180,warden:212,acolyte:172,beacon:167,merchant:167,hoarder:192,bounty:191,taxman:196,golem:188,};
const MINE=['guard','berserker','archer'],FOES=['striker','knight','medic'];
const NAME={guard:'Guard',berserker:'Berserker',archer:'Archer',striker:'Striker',knight:'Knight',medic:'Medic'};
const COL={p:'#4f8fe6',e:'#e0525c',pd:'#29487f',ed:'#7f2f3b',red:'#ff5a4d',green:'#5fdc8c',orange:'#ffab3d',ink:'#1a1330',paper:'#f3e6cf',gold:'#ffc24a'};
let labels=true;

// ---- the scene -------------------------------------------------------------------------------------------------
function scene(kind,T){
  const s={T,kind,mid:kind=='lost'?142:58,hp:{p:120,e:96},lag:{p:120,e:96},jolt:{p:0,e:0},over:[],under:[],dim:0,units:[],mine:kind=='lost'?0:1,foes:kind=='lost'?1:0,fill:null};
  MINE.forEach((k,i)=>s.units.push({side:'p',i,key:k,state:kind=='won'?'up':i?'gone':'puddle',a:1,dx:0,dy:0}));
  FOES.forEach((k,i)=>s.units.push({side:'e',i,key:k,state:kind=='lost'?'up':i?'gone':'puddle',a:1,dx:0,dy:0}));
  if(kind=='draw')s.mine=1;
  return s;
}
const winner=s=>s.kind=='lost'?'e':'p',up=s=>s.units.filter(u=>u.state=='up'&&u.side==winner(s));
/** Where a unit's feet stand, and its middle. */
function spot(s,u){
  if(!u.i)return{x:u.side=='p'?95:265,y:s.mid+112,k:.5,cy:s.mid+66};
  const y=u.side=='p'?s.mid+136+(u.i-1)*44:s.mid-10-(u.i-1)*44-38;
  return{x:36,y:y+37,k:.2,cy:y+19,row:y};
}
const barAt=side=>side=='p'?{x:12,w:162,y:30}:{x:186,w:162,y:30};
/** The end of the filled part of a health bar: where a blow lands. */
function edge(side,hp){const b=barAt(side);return{x:side=='p'?b.x+b.w*hp/HP:b.x+b.w-b.w*hp/HP,y:b.y+5}}

function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function text(c,str,x,y,size,fill,o={}){
  c.save();c.font=`${o.w||800} ${size}px "Avenir Next",Avenir,system-ui,sans-serif`;c.textAlign=o.al||'center';c.textBaseline='middle';
  if(o.line!==0){c.lineJoin='round';c.lineWidth=o.line||size*.24;c.strokeStyle=COL.ink;c.strokeText(str,x,y)}
  c.fillStyle=fill;c.fillText(str,x,y);c.restore();
}
function unit(c,s,u){
  if(u.state=='gone'||u.a<=.01)return;
  const p=spot(s,u),id=IDS[u.key],k=u.i?Math.min(p.k,42/TALL[u.key]):p.k,foe=u.side=='e'?1:0;
  let mv=u.move||'idle',t=u.mt??s.T+u.i*.7+foe*.4;
  if(u.state=='puddle'){mv='death';t=u.mt??2.99}
  c.save();c.globalAlpha=u.a;c.translate(p.x+u.dx,p.y+u.dy);c.scale(foe?-k:k,k);c.translate(0,-85);if(u.vic!==undefined){victory(c,u.key,'ABC'.indexOf(picks['v-'+u.key]||'A'),u.vic,s.T+u.i*.7,foe,!u.i);c.restore();return}INK_UNITS[id](c,mv,t,foe);c.restore();
}
function drawScene(c,s){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2d1f42');g.addColorStop(1,'#1e1733');c.fillStyle=g;c.fillRect(0,0,W,H);
  // front pair
  for(const[side,x]of[['p',12],['e',182]]){rr(c,x,s.mid,166,124,13);const q=c.createLinearGradient(0,s.mid,0,s.mid+124);q.addColorStop(0,side=='p'?'#35589a':'#8a3a48');q.addColorStop(1,side=='p'?COL.pd:'#682733');c.fillStyle=q;c.fill()}
  // queue rows
  for(const u of s.units)if(u.i){const a=u.side=='p'?s.mine:s.foes;if(a<=.01)continue;const p=spot(s,u);c.globalAlpha=a*(u.state=='gone'&&s.kind=='draw'&&!u.row?.35:1);rr(c,12,p.row,336,38,9);c.fillStyle=u.side=='p'?'#29406f':'#5e2a38';c.fill();
    if(u.state!='gone'){c.globalAlpha=a*u.a;text(c,NAME[u.key],70,p.row+20,13,'#f4efff',{al:'left',line:0});text(c,'⚔ '+ATK[u.i],330,p.row+20,14,COL.gold,{al:'right',line:0})}c.globalAlpha=1}
  if(s.dim){c.fillStyle=`rgba(14,9,26,${s.dim})`;c.fillRect(0,46,W,H)}
  s.under.forEach(f=>f(c));
  for(const u of s.units){if(u.i&&(u.side=='p'?s.mine:s.foes)<=.01)continue;unit(c,s,u)}
  // health bars
  for(const side of['p','e']){
    const b=barAt(side),j=s.jolt[side],x=b.x+Math.sin(j*40)*j*5,y=b.y+j*2,w=v=>b.w*cl(v/HP);
    text(c,side=='p'?'You':'Enemy',side=='p'?x+1:x+b.w-34,18,12,'#d9d0ee',{al:side=='p'?'left':'right',line:0});
    text(c,String(Math.round(s.hp[side])),side=='p'?x+30:x+b.w,18,18,'#fff',{al:side=='p'?'left':'right',line:0,w:900});
    rr(c,x,y,b.w,10,5);c.fillStyle='#120d22';c.fill();c.save();c.clip();
    const seg=(v,col)=>{c.fillStyle=col;c.fillRect(side=='p'?x:x+b.w-w(v),y,w(v),10)};
    seg(s.lag[side],'#ffe9d6');seg(s.hp[side],side=='p'?COL.p:COL.e);if(s.fill&&s.fill.side==side)s.fill.draw(c,x,y,b.w);c.restore();
  }
  s.over.forEach(f=>f(c));
}

// ---- ink effects -----------------------------------------------------------------------------------------------
/** A brush stroke along a curve, from `tail` to `head` (0..1 of the way), thick at the head, dry at the tail. */
function stroke(c,a,m,b,w,col,tail,head,seed=1){
  if(head-tail<.01)return;const P=t=>[(1-t)*(1-t)*a.x+2*t*(1-t)*m.x+t*t*b.x,(1-t)*(1-t)*a.y+2*t*(1-t)*m.y+t*t*b.y],L=[],R=[],N=16;
  for(let i=0;i<=N;i++){const q=i/N,t=mx(tail,head,q),p=P(t),n=P(Math.min(1,t+.02)),o=P(Math.max(0,t-.02)),dx=n[0]-o[0],dy=n[1]-o[1],d=Math.hypot(dx,dy)||1,h=w*.5*Math.sin(Math.PI*Math.min(1,q*.93+.02)**1.7)*(.86+.28*rnd(seed+i));L.push([p[0]-dy/d*h,p[1]+dx/d*h]);R.unshift([p[0]+dy/d*h,p[1]-dx/d*h])}
  c.save();c.fillStyle=col;c.beginPath();[...L,...R].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();
  c.globalAlpha*=.55;c.strokeStyle='#fff';c.lineWidth=Math.max(1,w*.09);c.lineCap='round';c.beginPath();for(let i=6;i<L.length-2;i++){const x=mx(L[i][0],R[N-i][0],.32),y=mx(L[i][1],R[N-i][1],.32);i>6?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.restore();
}
/** A splat: one clear blob with drops thrown out, quick in and slow out. */
function splat(c,x,y,r,col,t,seed=1){
  if(t<=0||t>=1)return;const g=out(t*4),a=1-io((t-.3)/.7);c.save();c.globalAlpha*=a;c.fillStyle=col;c.beginPath();
  for(let i=0;i<=22;i++){const an=i/22*Math.PI*2,q=r*g*(.55+.5*rnd(seed+i%22)*(i%2?1:.45));i?c.lineTo(x+Math.cos(an)*q,y+Math.sin(an)*q*.8):c.moveTo(x+Math.cos(an)*q,y+Math.sin(an)*q*.8)}c.closePath();c.fill();
  for(let i=0;i<9;i++){const an=rnd(seed*3+i)*Math.PI*2,d=r*(.7+1.2*rnd(seed*5+i))*out(t*1.7);c.beginPath();c.arc(x+Math.cos(an)*d,y+Math.sin(an)*d*.8+t*t*16,r*(.05+.1*rnd(seed*7+i))*(1-t*.5),0,7);c.fill()}
  if(t<.22){c.globalAlpha=1-t/.22;c.fillStyle='#fff';c.beginPath();c.arc(x,y,r*.42,0,7);c.fill()}c.restore();
}
function pop(c,str,x,y,size,col,t){if(!labels||t<=0||t>=1)return;const k=t<.14?mx(1.7,1,out(t/.14)):1;c.save();c.globalAlpha=1-io((t-.65)/.35);c.translate(x,y-10*out(t));c.scale(k,k);text(c,str,0,0,size,col);c.restore()}
/** A rubber stamp slamming down. */
function stamp(c,str,x,y,col,t){
  if(t<=0)return;const k=mx(2,1,inn(t/.12)),a=cl(t/.07);c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(-.1);c.scale(k,k);
  c.font='900 34px "Avenir Next",Avenir,system-ui,sans-serif';const w=c.measureText(str).width+34;rr(c,-w/2,-27,w,54,8);c.fillStyle='rgba(20,13,36,.82)';c.fill();c.lineWidth=5;c.strokeStyle=col;c.stroke();rr(c,-w/2+7,-20,w-14,40,5);c.lineWidth=1.5;c.stroke();
  text(c,str,0,2,34,col,{w:900,line:0});c.fillStyle='rgba(20,13,36,.8)';for(let i=0;i<26;i++){c.fillRect((rnd(i)-.5)*w,(rnd(i+50)-.5)*50,1+rnd(i+9)*4,1)}c.restore();
}
/** A wide wash of ink brushed across the board. */
function wash(c,y,h,col,t,dir=1){
  const p=out(t);if(p<=0)return;c.save();if(dir<0){c.translate(W,0);c.scale(-1,1)}c.fillStyle=col;c.beginPath();c.moveTo(-5,y);
  const e=i=>p*(W+50)-34*rnd(i*3.3)-8*Math.sin(i);for(let i=0;i<=8;i++)c.lineTo(i/8*Math.min(W+5,e(0)),y+4*Math.sin(i*2.1));for(let i=0;i<=12;i++)c.lineTo(e(i),y+h*i/12);for(let i=8;i>=0;i--)c.lineTo(i/8*Math.min(W+5,e(12)),y+h+5*Math.sin(i*1.7+1));c.closePath();c.fill();c.restore();
}
function banner(c,s,str,col,t){if(t<=0||!labels)return;const a=cl(t/.12),y=s.mid+50,x=col==COL.p?265:col==COL.e?95:W/2,w=x==W/2?208:150;c.save();c.globalAlpha=a;c.translate(0,8*(1-out(t/.2)));rr(c,x-w/2,y-17,w,34,17);c.fillStyle='rgba(20,13,36,.88)';c.fill();c.lineWidth=2;c.strokeStyle=col;c.stroke();text(c,str,x,y+1,x==W/2?15:14,'#fff',{line:0});c.restore()}

/** Health lost so far, given [when, how much] blows. */
function hurt(s,side,blows,u){
  let lost=0,late=0,j=0;for(const[t,n]of blows){lost+=n*out((u-t)/.08);late+=n*io((u-t-.16)/.22);if(u>t&&u<t+.22)j=Math.max(j,1-(u-t)/.22)}
  s.hp[side]-=lost;s.lag[side]-=late;s.jolt[side]=j;
}
const swing=(q,u,at)=>{const t=.17+u-at;if(t>.17&&t<1.1){q.move='attack';q.mt=t}};

// ---- the versions ----------------------------------------------------------------------------------------------
const lead={won:'You held the row',lost:'They held the row',draw:'Both rows fell'};
/** The lost piece cracks off a side's health bar and falls, with the number at the break. */
const barBreaks=side=>(s,u)=>{
    const b=barAt(side),w=b.w*SUM/HP,x0=side=='p'?b.x+b.w*s.hp.p/HP:b.x+b.w-b.w*s.hp.e/HP-w,v=u/1.4;if(v>=1)return;s.jolt[side]=Math.max(s.jolt[side],cl(1-u/.4));
    s.over.push(c=>{c.save();for(let i=0;i<4;i++){const t=cl((v-.16-i*.025)/.5);c.save();c.globalAlpha=1-io((t-.65)/.35);c.translate(x0+w*(i+.5)/4+[-7,5,-3,10][i]*1.7*t,b.y+5+62*t*t);c.rotate([-1.1,.8,-.6,1.3][i]*t);c.fillStyle='#ff5a4a';c.beginPath();const q=w/8,h=8;c.moveTo(-q,-h);c.lineTo(q,-h);c.lineTo(q*.4,0);c.lineTo(q,h);c.lineTo(-q,h);c.lineTo(-q*.5,0);c.fill();c.restore()}c.restore();
      const z=v<.13?mx(2,1,io((v-.03)/.1)):1;c.save();c.globalAlpha=cl((v-.03)/.06)*(1-io((v-.8)/.2));text(c,'−'+SUM,x0+w/2,b.y+34,32*z,'#ff6a58',{w:900});c.restore()})};
const M={
damage:{name:'Damage to health',why:'Your survivors are what hurts the enemy. It should be plain who did it, and how much each one did.',kind:'won',v:{
  A:{name:'One by one',d:1.05,text:'Each survivor swings. Its stroke flies up and takes a bite out of the health bar.',ev:[[.25,'swish'],[.38,'strike',0],[.58,'strike',1],[.78,'strike',2]],
    f(s,u){const foe=winner(s)=='p'?'e':'p',bl=[];let hp=s.hp[foe];
      up(s).forEach((q,i)=>{const at=i*.2,go=at+.25,hit=at+.38,p=spot(s,q),b=edge(foe,hp),a={x:p.x+(q.i?6:26)*(q.side=='p'?1:-1),y:p.cy},m={x:mx(a.x,b.x,.35)+(q.side=='p'?50:-50),y:mx(a.y,b.y,.45)};hp-=ATK[i];swing(q,u,at);bl.push([hit,ATK[i]]);
        s.over.push(c=>{stroke(c,a,m,b,15,COL.red,io((u-go-.07)/.16),out((u-go)/.13),i+1);splat(c,b.x,b.y,17+ATK[i]*.5,COL.red,(u-hit)/.4,i+3);pop(c,'−'+ATK[i],mx(...(foe=='e'?[204,322]:[40,158]),i/2),62,22+ATK[i]*.35,COL.red,(u-hit)/.62)})});
      hurt(s,foe,bl,u)}},
  B:{name:'Charge together',d:1.15,text:'They all rush off the edge at once and land one big hit.',ev:[[.08,'swish'],[.46,'slam']],
    f(s,u){const foe=winner(s)=='p'?'e':'p',dir=foe=='e'?1:-1,b=edge(foe,s.hp[foe]),hit=.46;
      up(s).forEach((q,i)=>{const p=spot(s,q),g=inn((u-.06-i*.03)/.26),bk=io((u-.72-i*.04)/.28);if(u<.72){q.dx=dir*(g*380-10*io(u/.08)*(1-g));if(u<.6){q.move='attack';q.mt=.28}}else{q.dx=-dir*150*(1-bk);q.a=bk;q.dy=-Math.abs(Math.sin(bk*9))*4*(1-bk)}
        const a={x:dir>0?p.x:W-p.x,y:p.cy},e={x:dir>0?W+30:-30,y:p.cy-10},mm={x:(a.x+e.x)/2,y:p.cy};if(q.i&&dir<0){a.x=p.x+60}
        s.over.push(c=>{c.save();c.globalAlpha=.8;stroke(c,a,mm,e,q.i?13:30,foe=='e'?'#7fb2f5':'#f08a90',io((u-.2)/.22),out((u-.1-i*.03)/.22),i+4);c.restore();stroke(c,{x:dir>0?W+10:-10,y:p.cy},{x:dir>0?W-4:4,y:80},b,17,COL.red,io((u-.4)/.14),out((u-.34)/.12),i+8)})});
      s.over.push(c=>{splat(c,b.x,b.y,46,COL.red,(u-hit)/.6,5);pop(c,'−'+SUM,cl(b.x,40,W-40),66,38,COL.red,(u-hit)/.7)});hurt(s,foe,[[hit,SUM]],u)}},
  C:{name:'Numbers add up',d:1.2,text:'Each attack number lifts off its unit. They add into one total, and the total hits the bar.',ev:[[.3,'count',0],[.42,'count',1],[.54,'count',2],[.82,'slam']],
    f(s,u){const foe=winner(s)=='p'?'e':'p',b=edge(foe,s.hp[foe]),hit=.82,mt={x:W/2,y:s.mid-(s.mid>100?46:-34)};let sum=0;const chip=(c,x,y,str,z,col)=>{c.save();c.translate(x,y);c.scale(z,z);const w=str.length*8+28;rr(c,-w/2,-13,w,26,13);c.fillStyle=col;c.fill();c.lineWidth=3;c.strokeStyle=COL.ink;c.stroke();text(c,'⚔'+str,0,1,15,COL.ink,{line:0,w:900});c.restore()};
      up(s).forEach((q,i)=>{const p=spot(s,q),at=.02+i*.05,la=.3+i*.12;if(u>=la)sum+=ATK[i];if(u<.3)q.dy=-6*Math.sin(Math.PI*cl(u/.3));s.over.push(c=>{if(u<at||u>=la)return;const t=io((u-at-.06)/(la-at-.06)),pp=out((u-at)/.1);chip(c,mx(p.x+(q.i?250:0),mt.x,t),mx(p.cy-(q.i?0:40),mt.y,t)-22*Math.sin(Math.PI*t),String(ATK[i]),pp,COL.orange)})});
      s.over.push(c=>{if(sum&&u<hit){const t=inn((u-.62)/.2),z=1.35+sum/60+.35*Math.max(0,1-((u-.3)%.12)/.09)*(u<.62?1:0);chip(c,mx(mt.x,b.x,t),mx(mt.y,b.y,t),String(sum),z*mx(1,.8,t),t>.05?COL.red:COL.orange)}splat(c,b.x,b.y,42,COL.red,(u-hit)/.55,9);pop(c,'−'+SUM,cl(b.x,40,W-40),66,36,COL.red,(u-hit)/.65)});hurt(s,foe,[[hit,SUM]],u)}}}},
won:{name:'You won the round',why:'Glad, but quick: you may see it ten times in a match.',kind:'won',v:{
  A:{name:'Their own victory moves',d:1.15,text:'Each survivor does its own move (the Victory moves tab), front to back.',ev:[[.05,'cheer']],f(s,u){up(s).forEach((q,i)=>{q.vic=(u-i*.08)/VD});s.over.push(c=>u<1.3&&banner(c,s,lead.won,COL.p,u-.05))}},
  B:{name:'Blue wash and stamp',d:.7,text:'A blue stroke sweeps the row and a stamp comes down.',ev:[[0,'swish'],[.32,'stamp']],f(s,u){const f=1-io((u-.75)/.25);s.under.push(c=>{c.globalAlpha=.75*f;wash(c,s.mid+8,108,COL.p,u/.3);c.globalAlpha=1});s.over.push(c=>{if(f<=0)return;c.save();c.globalAlpha=f;if(f==1)stamp(c,'WON',W*.72,s.mid+62,'#bcd9ff',u-.2);else stamp2(c,f,()=>stamp(c,'WON',W*.72,s.mid+62,'#bcd9ff',1));c.restore()})}},
  C:{name:'Banner only',d:.6,text:'A small line of text. The quietest one.',ev:[[0,'cheer']],f(s,u){s.over.push(c=>u<1&&banner(c,s,lead.won,COL.p,u))}},
  D:{name:'Health bar breaks',d:1.4,text:'No text. The piece the enemy lost cracks off their bar and falls. This is the one in the game.',ev:[[0,'slam'],[.1,'cheer']],f:barBreaks('e')}}},
lost:{name:'You lost the round',why:'Clear, but not a punishment. You still have a match to win.',kind:'lost',v:{
  A:{name:'Your puddle darkens',d:.8,text:'The light goes out of your side and your puddle spreads.',ev:[[0,'lost']],f(s,u){const g=io(u/.45)*(1-io((u-.9)/.2));const q=s.units[0],p=spot(s,q);s.under.push(c=>{c.save();rr(c,12,s.mid,166,124,13);c.clip();c.fillStyle=`rgba(12,8,24,${.62*g})`;c.fillRect(0,s.mid,180,130);c.globalAlpha=.85*g;c.fillStyle='#16264a';c.beginPath();for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,r=mx(30,66,g)*(.9+.16*Math.sin(i*2.6));c.lineTo(p.x+Math.cos(a)*r,p.y+2+Math.sin(a)*r*.2)}c.fill();c.restore()});s.over.push(c=>u<1.1&&banner(c,s,lead.lost,COL.e,u-.1))}},
  B:{name:'Red wash and stamp',d:.7,text:'The enemy\'s stroke sweeps over from their side, then the stamp.',ev:[[0,'swish'],[.32,'lost']],f(s,u){const f=1-io((u-.75)/.25);s.under.push(c=>{c.globalAlpha=.75*f;wash(c,s.mid+8,108,COL.e,u/.3,-1);c.globalAlpha=1});s.over.push(c=>{if(f>0)stamp2(c,f,()=>stamp(c,'LOST',W*.28,s.mid+62,'#ffc4c4',f==1?u-.2:1))})}},
  C:{name:'Banner only',d:.6,text:'A small line of text.',ev:[[0,'lost']],f(s,u){s.over.push(c=>u<1&&banner(c,s,lead.lost,COL.e,u))}},
  D:{name:'Health bar breaks',d:1.4,text:'No text. The piece you lost cracks off your bar and falls. This is the one in the game.',ev:[[0,'slam'],[.1,'lost']],f:barBreaks('p')}}},
draw:{name:'Draw',why:'Nobody is left and nobody loses health.',kind:'draw',v:{
  A:{name:'Puddles mix',d:.95,text:'Both puddles run to the middle and swirl into purple.',ev:[[.1,'drop',0],[.45,'draw']],f(s,u){const g=io(u/.45),f=1-io((u-1)/.2);if(f>0)s.units.forEach(q=>{q.a=1-f});s.over.push(c=>{if(f<=0)return;const y=s.mid+112;c.save();c.globalAlpha=f;for(const[x0,col]of[[95,COL.p],[265,COL.e]]){c.fillStyle=col;c.beginPath();for(let i=0;i<=26;i++){const a=i/26*Math.PI*2,r=40*(.9+.14*Math.sin(i*2.3+x0));c.lineTo(mx(x0,180,g)+Math.cos(a)*r*(1+.5*Math.sin(Math.PI*g)),y+Math.sin(a)*r*.24)}c.fill()}const m=io((u-.32)/.25);if(m>0){c.globalAlpha=f*m;c.fillStyle='#8a5bc4';c.beginPath();c.ellipse(180,y,50*mx(.6,1.2,m),13*mx(.6,1.1,m),0,0,7);c.fill();c.lineWidth=3;c.lineCap='round';for(const[col,o]of[['#8fbcff',0],['#ff9aa0',Math.PI]]){c.strokeStyle=col;c.beginPath();for(let i=0;i<22;i++){const a=o+i*.24+u*5,r=4+i*1.9;c.lineTo(180+Math.cos(a)*r,y+Math.sin(a)*r*.24)}c.stroke()}}c.restore();if(f==1)banner(c,s,lead.draw,'#b48be0',u-.35)})}},
  B:{name:'Grey stamp',d:.65,text:'One plain stamp across the middle.',ev:[[.12,'stamp']],f(s,u){const f=1-io((u-.75)/.25);s.over.push(c=>{if(f>0)stamp2(c,f,()=>stamp(c,'DRAW',W/2,s.mid+58,'#d6cfe4',f==1?u:1))})}},
  C:{name:'Banner only',d:.6,text:'A small line of text.',ev:[[0,'draw']],f(s,u){s.over.push(c=>u<1&&banner(c,s,lead.draw,'#b48be0',u))}}}},
heal:{name:'Health back',why:'War chest and Field medic give you health after a round. It should be clear that yours went up.',kind:'won',v:{
  A:{name:'Drops rise',d:.85,text:'Green drops rise from your row into your bar.',ev:[[.3,'heal',0],[.42,'heal',1],[.54,'heal',2]],f(s,u){const b=edge('p',s.hp.p);s.hp.p+=12*io((u-.32)/.3);s.lag.p=s.hp.p;s.over.push(c=>{for(let i=0;i<7;i++){const at=i*.05,t=io((u-at)/.34);if(u<at||t>=1)continue;const x=mx(50+i*17,b.x,t)+18*Math.sin(t*3+i)*(1-t),y=mx(s.mid+104,b.y,t);c.save();c.translate(x,y);c.fillStyle=COL.green;c.strokeStyle=COL.ink;c.lineWidth=2;c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(8,0,7,8,0,8);c.bezierCurveTo(-7,8,-8,0,0,-9);c.stroke();c.fill();c.restore()}pop(c,'+12',b.x,62,24,COL.green,(u-.38)/.6)})}},
  B:{name:'Bar fills with a wash',d:.7,text:'A green wash runs along your bar and leaves it longer.',ev:[[.05,'heal',0],[.3,'heal',2]],f(s,u){const from=s.hp.p;s.hp.p+=12*io((u-.18)/.25);s.lag.p=s.hp.p;const t=io(u/.42),f=1-io((u-.42)/.3);if(f>0)s.fill={side:'p',draw(c,x,y,w){const e=w*(from+12)/HP;c.globalAlpha=f;c.fillStyle=COL.green;c.beginPath();c.moveTo(x,y);c.lineTo(x+e*t,y);c.lineTo(x+e*t+5,y+5);c.lineTo(x+e*t,y+10);c.lineTo(x,y+10);c.fill();c.globalAlpha=1}};const b=edge('p',from+12);s.over.push(c=>pop(c,'+12',b.x,62,24,COL.green,(u-.2)/.6))}},
  C:{name:'Number only',d:.6,text:'Just the number over your bar.',ev:[[0,'heal',1]],f(s,u){s.hp.p+=12*io(u/.2);s.lag.p=s.hp.p;const b=edge('p',s.hp.p);s.over.push(c=>pop(c,'+12',b.x,62,24,COL.green,u/.6))}}}},
back:{name:'Back to planning',why:'Everyone comes back for the next round. New players often think their fallen units are gone for good.',kind:'draw',v:{
  A:{name:'Puddles run backwards',d:.8,text:'Each puddle pulls itself up into its unit again.',ev:[[0,'rise']],f(s,u){plan(s,u);s.units.forEach(q=>{if(q.was=='up'||q.side=='e'&&q.i)return;const t=cl((u-q.i*.08)/.62);if(t<=0){q.state=q.i?'gone':'puddle';return}if(t<1){q.state='up';q.move='death';q.mt=mx(2.95,0,io(t))}else q.state='up'})}},
  B:{name:'Walk back in',d:.85,text:'Units walk in from their own side and take their places.',ev:[[.1,'step'],[.28,'step'],[.46,'step'],[.62,'step']],f(s,u){plan(s,u);s.units.forEach(q=>{if(q.was=='up'||q.side=='e'&&q.i)return;const t=cl((u-q.i*.08)/.62),dir=q.side=='p'?-1:1;q.state='up';q.a=cl(t*6);q.dx=dir*(q.i?90:140)*(1-out(t));q.dy=-Math.abs(Math.sin(t*12))*(q.i?3:6)*(1-t);if(!q.i&&u<.5){const p={...q,state:'puddle',mt:undefined,dx:0,dy:0,a:1-io(u/.35)};s.under.push(c=>unit(c,s,p))}})}},
  C:{name:'Page turn',d:.75,text:'The page turns over and the next round is on the other side.',ev:[[0,'page']],f(s,u){s.page=io(u/.6)}}}}};
function stamp2(c,f,draw){c.save();if(f<1){const o=document.createElement('canvas'),m=c.getTransform();o.width=c.canvas.width;o.height=c.canvas.height;const k=o.getContext('2d');k.setTransform(m);const real=c;stampOn(k,draw);real.setTransform(1,0,0,1,0,0);real.globalAlpha=f;real.drawImage(o,0,0)}else draw();c.restore()}
function stampOn(k,draw){/* fade by redrawing on a spare canvas */const s=stamp;STAMP_CTX=k;draw();STAMP_CTX=null}
let STAMP_CTX=null;{const base=stamp;stamp=(c,...a)=>base(STAMP_CTX||c,...a)}
/** Ease the board back to its planning layout, everyone's place made ready. */
function plan(s,u){const t=io(u/.4);s.units.forEach(q=>{q.was=q.state;q.row=1});if(s.kind=='lost'){s.mid=mx(142,58,t);s.foes=1-cl(t*2);s.mine=cl(t*2-1)}}
function restored(s){const n=scene('won',s.T);n.hp={...s.hp};n.lag={...s.hp};n.units[3].state='up';return n}

function render(c,s){
  drawScene(c,s);
  if(s.page>0){const n=restored(s),x=mx(W+44,-44,s.page);c.save();c.beginPath();c.rect(x,0,W-x+50,H);c.clip();if(x<W)drawScene(c,n);c.restore();if(s.page<1){const g=c.createLinearGradient(x-34,0,x+12,0);g.addColorStop(0,'#cdbb98');g.addColorStop(.35,COL.paper);g.addColorStop(.8,'#b9a57f');g.addColorStop(1,'rgba(20,12,34,0)');c.fillStyle=g;c.beginPath();c.moveTo(x-34,0);c.quadraticCurveTo(x-16,H/2,x-34,H);c.lineTo(x+12,H);c.lineTo(x+12,0);c.fill()}}
}
/** Steps to play in order: [{m,v}], each starting as the last one ends. */
function frame(c,kind,steps,u,T){const s=scene(kind,T);let at=0;for(const[m,v]of steps){if(u<at)break;M[m].v[v].f(s,u-at);at+=M[m].v[v].d}render(c,s)}
const lengthOf=steps=>steps.reduce((n,[m,v])=>n+M[m].v[v].d,0);

// ---- sound: made in code, like the game's ----------------------------------------------------------------------
let ac=null,bus,nz;
function audio(){if(ac){if(ac.state!='running')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();k.threshold.value=-20;bus=ac.createGain();bus.connect(k).connect(ac.destination);nz=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{ac=null}}
const B=(at,f,to,q,g,d,type='bandpass')=>{const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to||f,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(a).connect(bus);s.start(t);s.stop(t+d+.02)};
const O=(at,f,to,g,d,type='sine')=>{const t=ac.currentTime+at,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to||f,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(bus);o.start(t);o.stop(t+d+.02)};
const step3=[1,1.26,1.5],bell=(at,f,g=.14,d=.6)=>{O(at,f,0,g,d);O(at,f*2.76,0,g*.3,d*.5)};
const both={swish:()=>B(0,900,3200,1,.13,.16),page:()=>{B(0,1800,5200,.7,.12,.32);B(.3,700,300,.8,.14,.12)},step:()=>B(0,260,140,1,.3,.07,'lowpass'),rise:()=>{B(0,300,1500,2,.13,.5);O(.05,180,520,.09,.5)},drop:()=>O(0,900,320,.1,.14)};
const KITS={
Drums:{...both,strike:i=>{O(0,120*step3[i],55*step3[i],.5,.24);B(0,1900,700,1,.2,.06)},slam:()=>{O(0,130,38,.7,.5);B(0,1500,250,.7,.4,.2);B(.04,160,80,.8,.4,.3,'lowpass')},stamp:()=>{O(0,150,60,.55,.2);B(0,900,300,1,.35,.09)},count:i=>B(0,500*step3[i],0,5,.5,.07),cheer:()=>[0,.12,.24].forEach((a,i)=>O(a,140*step3[i],90*step3[i],.4,.2)),lost:()=>{O(0,110,50,.5,.4);O(.18,82,36,.5,.6)},draw:()=>{O(0,110,70,.4,.25);O(.16,110,70,.3,.3)},heal:i=>O(0,392*step3[i],0,.12,.2,'triangle')},
Steel:{...both,strike:i=>{B(0,2300*step3[i],0,9,.6,.13);O(0,1150*step3[i],0,.06,.28,'triangle');B(0,200,90,.8,.35,.1,'lowpass')},slam:()=>{B(0,2600,1200,5,.5,.25);O(0,880,860,.07,.55,'triangle');O(0,1310,1290,.05,.45,'triangle');O(0,120,45,.5,.3)},stamp:()=>{B(0,1700,700,4,.5,.1);O(0,140,60,.4,.15)},count:i=>B(0,3000*step3[i],0,14,.5,.08),cheer:()=>{B(0,1500,4800,3,.2,.3);O(.18,1175,0,.07,.5,'triangle');O(.18,1760,0,.05,.4,'triangle')},lost:()=>{B(0,2200,500,4,.35,.3);O(.1,196,130,.14,.5,'triangle')},draw:()=>{B(0,2000,0,8,.35,.15);B(.14,1600,0,8,.35,.2)},heal:i=>O(0,1046*step3[i],0,.06,.3,'triangle')},
Bells:{...both,strike:i=>{bell(0,523*step3[i]);B(0,900,300,1,.2,.06)},slam:()=>{bell(0,262,.22,1);bell(0,392,.14,.8);O(0,110,45,.4,.3)},stamp:()=>{B(0,600,250,1,.4,.1);bell(.02,330,.14,.5)},count:i=>bell(0,784*step3[i],.09,.25),cheer:()=>{bell(0,784,.12);bell(.13,1175,.13,.9)},lost:()=>{bell(0,392,.12,.5);bell(.16,262,.13,.8)},draw:()=>{bell(0,392,.1,.4);bell(.16,392,.1,.6)},heal:i=>bell(0,659*step3[i],.08,.4)}};

// ---- the page --------------------------------------------------------------------------------------------------
const $=q=>document.querySelector(q),ORDER=['damage','won','lost','draw','heal','back'],still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEFAULT={damage:'A',won:'D',lost:'D',draw:'A',heal:'A',back:'A'};
let picks={},tab='damage',cls='Defense',speed=1,kit='Drums',whole='won',tiles=[];
try{picks=JSON.parse(localStorage['duel-end-picks']||'{}')}catch{}
const chosen=m=>picks[m]||DEFAULT[m];
const endSteps=k=>[...(k=='draw'?[]:[['damage',chosen('damage')]]),[k,chosen(k)],...(k=='won'?[['heal',chosen('heal')]]:[]),['back',chosen('back')]];
function seg(el,list,get,set){el.replaceChildren(...list.map(([v,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',get()==v);b.onclick=()=>{set(v);[...el.children].forEach(x=>x.setAttribute('aria-pressed',x==b))};return b}))}
function tile(kind,steps,o){
  const el=document.createElement('article');el.className='tile';el.innerHTML='<button class="view"><canvas></canvas></button><div class="cap"><h3></h3><p></p></div>';
  el.querySelector('h3').textContent=o.title;el.querySelector('p').textContent=o.text;const cv=el.querySelector('canvas'),t={el,cv,kind,steps,vic:o.vic,u:-.6,len:0,loud:false,next:0,evs:[]};
  t.set=(k,st)=>{if(o.vic){t.len=VD;t.evs=VIC[o.vic[0]][o.vic[1]][5].map(e=>[e[0],e[1],e[2]||0]);return}t.kind=k;t.steps=st;t.len=lengthOf(st);t.evs=[];let at=0;for(const[m,v]of st){for(const e of M[m].v[v].ev)t.evs.push([at+e[0],e[1],e[2]||0]);at+=M[m].v[v].d}t.evs.sort((a,b)=>a[0]-b[0])};t.set(kind,steps);
  el.querySelector('.view').setAttribute('aria-label','Play '+o.title+' with sound');el.querySelector('.view').onclick=()=>{audio();tiles.forEach(x=>{x.loud=false;x.el.classList.remove('on')});t.u=-.12;t.next=0;t.loud=true;t.go=true;el.classList.add('on')};
  if(o.pick){const b=document.createElement('button');b.className='pick';const show=()=>{const on=picks[o.m]==o.pick;b.textContent=on?'✓ Picked '+o.pick:'Pick '+o.pick;b.setAttribute('aria-pressed',on);el.classList.toggle('picked',on)};t.show=show;show();b.onclick=()=>{if(picks[o.m]==o.pick)delete picks[o.m];else picks[o.m]=o.pick;try{localStorage['duel-end-picks']=JSON.stringify(picks)}catch{}tiles.forEach(x=>x.show&&x.show());tabs();summary()};el.querySelector('.cap').append(b)}
  return t;
}
function summary(){$('#sum').textContent='My picks: '+ORDER.map(m=>M[m].name+' '+(picks[m]||'–')).join(' · ')+' · Victory moves: '+(Object.values(CLASSES).flat().filter(k=>picks['v-'+k]).map(k=>NAME[k]+' '+picks['v-'+k]).join(', ')||'–')}
function tabs(){const el=$('#tabs');el.replaceChildren(...[...ORDER,'moves','all'].map(m=>{const b=document.createElement('button');b.textContent=(m=='all'?'▶ Whole ending':m=='moves'?'Victory moves':M[m].name)+(picks[m]?' '+picks[m]+' ✓':'');b.setAttribute('aria-pressed',m==tab);b.onclick=()=>{tab=m;tabs();show()};return b}))}
function show(){
  const g=$('#grid');g.className=tab=='all'?'one':tab=='moves'?'moves':'';$('#cls').hidden=tab!='moves';
  if(tab=='moves'){$('#why').textContent='What each unit does when your side wins. Pick one letter for each unit.';tiles=[];g.replaceChildren(...CLASSES[cls].map(k=>{const r=document.createElement('section');r.className='unit';r.innerHTML='<h2></h2><div class="three"></div>';r.firstChild.textContent=NAME[k];
    const t3=VIC[k].map((v,n)=>tile('won',[],{title:'ABC'[n]+'. '+v[0],text:v[1],pick:'ABC'[n],m:'v-'+k,vic:[k,n]}));tiles.push(...t3);r.lastChild.append(...t3.map(t=>t.el));return r}));if(still)tiles.forEach(t=>{t.u=.5});return}
  if(tab=='all'){
    $('#why').textContent='The whole end of a round with your picks, in order. Moments you haven\'t picked use my suggestion.';const t=tile(whole,endSteps(whole),{title:'',text:''});
    const tell=()=>{t.el.querySelector('h3').textContent={won:'You win the round',lost:'You lose the round',draw:'A draw'}[whole];t.el.querySelector('p').textContent=endSteps(whole).map(([m,v])=>M[m].name+' '+v).join(' → ')+' · '+lengthOf(endSteps(whole)).toFixed(1)+' s'};
    const s=document.createElement('div');s.className='seg';seg(s,[['won','Win'],['lost','Loss'],['draw','Draw']],()=>whole,v=>{whole=v;t.set(v,endSteps(v));t.u=-.4;t.next=0;tell()});t.el.querySelector('.cap').append(s);tell();tiles=[t];
  }else{const q=M[tab];$('#why').textContent=q.why;tiles=Object.entries(q.v).map(([k,v])=>tile(q.kind,[[tab,k]],{title:k+'. '+v.name,text:v.text+' ('+v.d.toFixed(1)+' s)',pick:k,m:tab}))}
  g.replaceChildren(...tiles.map(t=>t.el));if(still)tiles.forEach(t=>{t.u=t.len*.6});
}
function paint(t,T){const d=Math.min(2,devicePixelRatio||1),w=Math.round(t.cv.clientWidth*d),h=Math.round(w*H/W);if(!w)return;if(t.cv.width!=w){t.cv.width=w;t.cv.height=h}const c=t.cv.getContext('2d');c.setTransform(w/W,0,0,w/W,0,0);c.globalAlpha=1;t.vic?vicFrame(c,...t.vic,t.u,T):frame(c,t.kind,t.steps,t.u,T)}
let last=0,clock=0;
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;clock+=still?0:dt;
  for(const t of tiles){if(!still||t.go)t.u+=dt*speed;while(t.next<t.evs.length&&t.u>=t.evs[t.next][0]){const e=t.evs[t.next++];if(t.loud&&ac&&kit!='Off'&&KITS[kit][e[1]])KITS[kit][e[1]](e[2])}if(t.u>t.len+1.1){if(still){t.go=false;t.u=t.len*.6}else t.u=-.6;t.next=0;if(t.loud){t.loud=false;t.el.classList.remove('on')}}paint(t,clock+5)}}
seg($('#speed'),[[.25,'¼×'],[.5,'½×'],[1,'1×'],[2,'2×']],()=>speed,v=>speed=v);
seg($('#kit'),['Drums','Steel','Bells','Off'].map(k=>[k,k]),()=>kit,v=>kit=v);
seg($('#lab'),[[true,'Shown'],[false,'Hidden']],()=>labels,v=>labels=v);
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#sum').textContent+' · Sound '+kit);$('#copy').textContent='Copied'}catch{$('#copy').textContent='Select the text to copy it'}setTimeout(()=>$('#copy').textContent='Copy picks',1500)};
seg($('#cls'),Object.keys(CLASSES).map(k=>[k,k]),()=>cls,v=>{cls=v;show()});
tabs();summary();show();requestAnimationFrame(loop);
window.PAGE={VIC,vicFrame,VD,CLASSES,M,frame,ORDER,lengthOf,setLabels:v=>labels=v,W,H,KITS,endSteps};
