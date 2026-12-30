// Five looks for the Acolyte, to pick one from: acoA to acoE. The user picked C4, the Barrel friar: the last lines make it inkAcolyte.
// They share the moves (a throw, Lifebond's thread, a kneeling death); each has its own body, head, thing to hold and spark.
{const{unit,spark,legs,robe,shape,orb}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,PINK='#ff7fae',PALE='#ffe2ee';
const SF='#ea9a5c',SD='#b8643a',SL='#f8c48c',RO='#f290ae',RD='#c2557c',RL='#fbc0d0',GR='#5aa564',BR='#a9704e',BD='#7a4a35',MI='#86cdb6',MD='#4d9484',ML='#b9e8d8';
Object.assign(DK,{[SF]:'#a4532b',[SD]:'#6e3218',[SL]:'#c57a42',[RO]:'#b0466e',[RD]:'#7c2a4c',[RL]:'#d0708f',[GR]:'#2c6640',[BR]:'#68402a',[MI]:'#3f8272',[MD]:'#275a50',[ML]:'#5fa893'});
const heart=(x,y,r)=>{const o=[];for(let i=0;i<24;i++){const e=i/24*TAU;o.push([x+Math.sin(e)**3*r,y-(13*Math.cos(e)-5*Math.cos(2*e)-2*Math.cos(3*e)-Math.cos(4*e))/16*r])}return o};
// an oval petal or feather from p, pointing along an
const leaf=(p,an,l,w)=>{const o=[];for(let i=0;i<16;i++){const e=i/16*TAU,X=l/2-Math.cos(e)*l/2,Y=Math.sin(e)*w*(.55+.45*X/l);o.push([p[0]+X*Math.cos(an)-Y*Math.sin(an),p[1]+X*Math.sin(an)+Y*Math.cos(an)])}return o};
const fill=(c,P,col)=>{c.fillStyle=col;c.beginPath();P.forEach(q=>c.lineTo(...q));c.fill()};
const flame=(c,x,y,r,t,o=1)=>{if(r<.5)return;const s=Math.sin(t*9+x)*r*.14;orb(c,x,y,r*2.600,PINK,.45*o);c.globalAlpha=o;for(const[k,col]of[[1,PINK],[.52,PALE]]){c.fillStyle=col;c.beginPath();c.moveTo(x+s,y-r*1.500*k);c.quadraticCurveTo(x+r*.95*k,y,x,y+r*.8);c.quadraticCurveTo(x-r*.95*k,y,x+s,y-r*1.500*k);c.fill()}c.globalAlpha=1};
const love=(c,x,y,r,o=1)=>{c.globalAlpha=o;fill(c,heart(x,y,r),PINK);c.globalAlpha=o*.8;fill(c,heart(x-r*.25,y-r*.25,r*.35),PALE);c.globalAlpha=1};
const ball=(c,x,y,r,an)=>{dabs(c,x,y,r+2.500,N);dabs(c,x,y,r,PINK);c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.translate(x,y);c.rotate(an);c.lineWidth=r*.11;for(const[q,col]of[[0,'#c9447c'],[1.900,'#c9447c'],[.9,PALE]]){c.rotate(q);c.strokeStyle=col;for(let i=0;i<4;i++){c.beginPath();c.ellipse(0,-r*.9,r*(.4+i*.32),r*(.35+i*.34),0,0,TAU);c.stroke()}}c.restore()};
const dabs=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const rose=(c,x,y,r)=>{dabs(c,x,y,r+2.500,N);for(let i=0;i<5;i++){const e=i/5*TAU-.3;dabs(c,x+Math.cos(e)*r*.42,y+Math.sin(e)*r*.42,r*.6,i%2?RO:RD)}dabs(c,x,y,r*.56,RO);c.strokeStyle='#7c2a4c';c.lineWidth=r*.13;c.lineCap='round';c.beginPath();for(let i=0;i<=18;i++){const e=i*.62;c.lineTo(x+Math.cos(e)*r*.028*i,y+Math.sin(e)*r*.028*i)}c.stroke()};
function aco(K,o){unit('aco'+K,{gild:o.gild,tall:o.tall,size:1,wide:o.wide||42,melt:[1.250,1.050],px:o.prx?14:0,prx:o.prx||64,seed:o.seed,reach:o.reach,cols:o.cols,
draw(z){const{t,p,dd,at,ab,g,B}=z,go=at?keys(t,[[0,0],[.3,-.25],[.43,1],[.62,.9],[1.100,0]]):0,kn=ss(.15,.7,dd);
  z.lean=p.lean*.8+kn*.24+(ab?-.07*g:0);z.down=kn*34-g*2;const a=z.a,h=(x,y)=>a(x+3+kn*6,y+kn*9),k={...z,z,go,kn,a,h,out:1-ss(.3,.7,dd)};
  o.body(k);o.head(k);
  const S=a(11,-26),S2=a(-9,-26),[rx,ry]=o.rest,u=clamp((dd-.4)/.4),sl=o.slip||14,R=dd?a(rx,ry):[S[0]+rx-11+go*(o.push||12),S[1]+ry+26-go*(o.lift||12)-g*15];
  // in death it slips out of the hands, drops and lies there
  const C=[mix(R[0],R[0]+sl,u),mix(R[1],82-o.lie,u*u)],sw=(o.sw||0)+Math.sin(t*2.600)*.03+go*(o.dip||.12)+u*o.roll,b=z.along(C,sw);k.b=b;k.C=C;k.held=u<=0;
  const[H,H2]=o.hands(k),T1=dd?[mix(H[0],a(26,14)[0],ss(.35,.6,dd)),mix(H[1],a(26,14)[1],ss(.35,.6,dd))]:H,T2=dd?[mix(H2[0],a(-14,16)[0],ss(.35,.6,dd)),mix(H2[1],a(-14,16)[1],ss(.35,.6,dd))]:H2;
  const col=o.sleeve.call?o.sleeve(k):o.sleeve;z.limb(S2,elbow(...S2,...T2,22,1),T2,col,o.arm||14,GOLD,46);if(!o.over)o.item(k);z.limb(S,elbow(...S,...T1,23,1),T1,col,o.arm||14,GOLD,50);if(o.over)o.item(k);
  z.tip=o.tip(k);z.chest=a(12,-10)},
fx({c,t,at,ab,dd,tip,chest}){const M=(x,y,r,al,n)=>{orb(c,x,y,r*2.200,PINK,.5*al);o.mote(c,x,y,r,al,n,t)};
  if(dd>=.5&&dd<1.700){const u=(dd-.5)/1.200;M(34+Math.sin(u*7)*6,-50-u*48,11*(1-u*.3),1-ss(.55,1,u),0)}
  if(at){const u=(t-.42)/.38;if(u>0&&u<1)for(let i=0;i<3;i++){const v=u-i*.13;if(v>0)M(mix(tip[0],120,v),mix(tip[1],-10,v)+Math.sin(v*9+i*2)*3,11-i*2.500,(1-ss(.7,1,u))*(1-i*.25),i)}spark(c,tip[0],tip[1],(t-.42)/.3,'#ffd0e2',8,24)}
  // Lifebond: a thread of light to the one in front
  if(ab&&t>.28&&t<1.350){const al=ss(.28,.42,t)*(1-ss(1.100,1.350,t)),e=ss(.28,.6,t),pt=u=>[mix(chest[0],118,u),chest[1]-Math.sin(u*PI)*34+Math.sin(u*9-t*9)*3];c.save();c.lineCap='round';for(const[l,col,q]of[[9,PINK,.35],[3.500,PALE,.95]]){c.globalAlpha=al*q;c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let i=0;i<=24;i++)c.lineTo(...pt(i/24*e));c.stroke()}c.restore();for(let i=0;i<3;i++){const u=(t*1.100+i/3)%1;if(u<e)M(...pt(u),6+2*Math.sin(u*PI),al,i)}orb(c,...chest,30,PINK,.5*al)}}})}

// A. CANDLE KEEPER: an orange robe with a team-coloured cape, a crown of lit candles, and one great candle in both hands.
aco('A',{seed:41,reach:160,cols:(T,P,Q)=>[[SF,4],[SD,2],[T,2],[GOLD,1],[I,1]],sleeve:SF,rest:[41,3],lie:6,roll:1.570,push:16,
body(k){const{z,a,B,T,Q,w,lag,dab}=k;B(Q,22,[a(-10,-34),a(-22,0),a(-31+w*.6+lag,44)],2,'c');B(T,17,[a(-8,-34),a(-17,0),a(-24+w*.6+lag*.8,46)],3,'c');robe(k,SD,SF,SF,GOLD,{shoe:BD,s:.96});B(SL,8,[a(6,-8),a(8,24),a(11+w*.2,58)],16,'a');B(GOLD,5.500,[a(-14,2),a(3,6),a(18,1)],20,'a')},
head(k){const{z,h,a,B,T,t,c,dd}=k;z.face((x,y)=>h(x+1,y-53),1.050,{back:SD,rim:SF});B(T,13,[a(-17,-30),a(3,-23),a(21,-31)],29,'m');
  [-17,-5,8,20].forEach((x,i)=>{const y=-77-(i==1||i==2?5:0),L=i%2?17:13;B(N,10,[h(x+3,y),h(x+3,y-L)],30+i,'r');B(I,6.500,[h(x+3,y),h(x+3,y-L+1)],34+i,'r');flame(c,...h(x+3,y-L-6),5.500*(1-ss(.1+i*.12,.25+i*.12,dd)),t+i)});
  B(N,10,[h(-20,-70),h(3,-80),h(27,-69)],40,'a');B(GOLD,6.500,[h(-19,-70),h(3,-80),h(26,-69)],41,'a')},
item(k){const{b,B,c,t,g,go,out}=k;B(N,17,[b(2),b(33)],60,'r');B(I,13,[b(3),b(32)],61,'r');B('#fff6dc',4,[b(31,4),b(20,5)],62,'t');B(GOLD,6,[b(-1,-13),b(-3),b(-1,13)],63,'a');flame(c,...b(42),(9+g*4+go*3)*out,t)},
hands:({b,a})=>[b(6,3),b(-6,-4)],tip:k=>k.b(42),mote(c,x,y,r,o,n,t){flame(c,x,y,r*.75,t+n,o)}});

// B. ROSE PRIESTESS: the head is an open rose, the skirt is petals, and a rose grows on a thorny staff.
aco('B',{seed:42,reach:140,cols:(T,P,Q)=>[[RO,4],[RD,2.500],[T,2],[GR,1.500]],sleeve:GR,arm:12,rest:[44,2],lie:4,roll:1.570,push:6,dip:.95,sw:.04,
body(k){const{z,a,B,T,Q,w,lag}=k;B(Q,22,[a(-10,-34),a(-23,0),a(-34+w*.6+lag,46)],2,'c');B(T,16,[a(-8,-34),a(-18,0),a(-27+w*.6+lag*.8,49)],3,'c');robe(k,RD,RD,RD,RD,{shoe:GR,s:.9});
  for(const[row,y,l,n]of[[0,34,36,5],[1,14,34,4],[2,-2,28,3]])for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,x=u*(24-row*5);shape(k,leaf(a(x*.6+1,y),PI/2-u*(.5-row*.02)-(w*.004+lag*.012),l,11),i%2?RO:row==1?RL:RO,false,3.500)}
  B(GR,24,[a(1,-34),a(1,-16),a(1,0)],18,'r');B(GOLD,4.500,[a(-12,3),a(2,7),a(15,2)],20,'a')},
head(k){const{z,h,t,kn}=k;for(let i=0;i<9;i++){const e=i/9*TAU+.2;shape(k,leaf(h(4+Math.cos(e)*10,-54+Math.sin(e)*10),e+Math.sin(t*2.600+i)*.03,27-kn*4,12),i%2?RD:RO,false,4)}
  for(let i=0;i<7;i++){const e=i/7*TAU+.5;shape(k,leaf(h(4+Math.cos(e)*9,-54+Math.sin(e)*9),e,17,9),i%2?RO:RL,false,2.500)}z.face((x,y)=>h(x*.92+1,y*.92-54),.95,{back:RD,rim:RL,veil:1})},
item(k){const{b,B,c,g,go,out}=k;B(N,8,[b(-60),b(20,2),b(62)],60,'a');B(GR,5,[b(-59),b(20,2),b(61)],61,'a');for(const[d,s]of[[-40,1],[-18,-1],[22,1],[42,-1]])shape(k,[b(d-3,s*2),b(d+3,s*10),b(d+4,s*2)],GR,false,2);shape(k,leaf(b(48,-2),-2.500,16,6),GR,false,3);orb(c,...b(72),24+g*14+go*10,PINK,(.4+g*.3)*out);rose(c,...b(72),14)},
hands:({b,a,g})=>[b(0),mix2(a(-20,8),a(15,-6),g)],tip:k=>k.b(72),mote(c,x,y,r,o,n,t){c.globalAlpha=o;fill(c,leaf([x-r*.7,y],t*5+n*2,r*1.700,r*.6),n%2?RL:RO);c.globalAlpha=1}});

// C. CUP BEARER: a broad brown habit, a deep hood, a rope belt, and a gold cup full of light (the user's pick).
// C1 to C6 are variations on it. v: m, d the habit and its shade; hood, cup, back, trim, jug say what differs.
const STV='#7a4a36',CLAY='#dfe4ef',PL='#9474aa',PD='#644a7c',CH='#6f6888',CD='#454060';Object.assign(DK,{[STV]:'#43241a',[CLAY]:'#7f8aa8',[PL]:'#523a68',[PD]:'#37254a',[CH]:'#3a3450',[CD]:'#26223a'});
const cup=(k,v)=>{const{b:b0,B,c,t,g,go,out}=k,s=v.cs||1,b=(d,e=0)=>b0(d*s,e*s);orb(c,...b(34),(34+g*16+go*10)*Math.sqrt(s),PINK,(.55+g*.3)*out);
  if(v.cup=='mug'){B(N,7,[b(24,14),b(26,25),b(8,25),b(6,14)],60,'a');B(WOOD,3.800,[b(24,14),b(26,25),b(8,25),b(6,14)],61,'a');shape(k,[b(-4,-13),b(30,-14),b(30,14),b(-4,13)],WOOD,false,5);for(const e of[-5,5])B(STV,1.800,[b(-3,e),b(29,e)],62+e,'a');for(const d of[3,23])B(GOLD,4.500,[b(d,-13.500),b(d,13.500)],66+d,'a');
    if(out<1){c.save();c.globalAlpha=1-out;const q=b(30),e=b(30,1);c.translate(...q);c.rotate(Math.atan2(e[1]-q[1],e[0]-q[0]));for(const[x,y,f]of[[14,6.500,N],[11.500,4.500,'#8a5a3a'],[9,3,'#43241a']]){c.fillStyle=f;c.beginPath();c.ellipse(0,0,x,y,0,0,TAU);c.fill()}c.restore()}
    if(out>0){c.globalAlpha=out;for(const[d,e,r]of[[31,-10,6],[34,-1,7.500],[31,9,6.500]]){dabs(c,...b(d,e),r+2,N)}for(const[d,e,r]of[[31,-10,6],[34,-1,7.500],[31,9,6.500]]){dabs(c,...b(d,e),r,PINK);dabs(c,...b(d+2,e-2),r*.4,PALE)}c.globalAlpha=1}}
  else{if(v.cup=='great')for(const e of[-1,1]){const L=[b(27,e*13),b(31,e*23),b(20,e*25),b(12,e*13)];B(N,7.500,L,56+e,'a');B(GOLD,4,L,58+e,'a')}
    B(N,9*s,[b(-6),b(10)],60,'a');B(GOLD,5.500*s,[b(-6),b(10)],61,'a');shape(k,[b(-10,-11),b(-5,-9),b(-3,0),b(-5,9),b(-10,11)],GOLD,false,4);shape(k,[b(30,-16),b(20,-15),b(11,-9),b(7,0),b(11,9),b(20,15),b(30,16)],GOLD,false,5);B('#fff6dc',3,[b(26,-10),b(17,-8)],64,'t');
    if(v.cup=='fine'){B(I,3,[b(27,-14),b(27,14)],65,'a');shape(k,heart(...b(18,1),5.500),PINK,false,2.500);z0(k,b(2),4)}
    if(out>0){c.globalAlpha=out;fill(c,[b(30,-15),b(34+Math.sin(t*5)*1.500,-7),b(33,2),b(35-Math.sin(t*5)*1.500,9),b(30,15),b(27,0)],PINK);if(v.cup=='great')for(const[e,l]of[[-9,13],[5,18]]){B(PINK,5,[b(30,e),b(30-l*.5,e*1.350),b(30-l,e*1.200)],68+e,'t')}c.globalAlpha=1}}
  if(out>0){for(let i=0;i<4;i++){const u=(t*.7+i/4)%1,q=b(36+u*24,(i-1.500)*6+Math.sin(u*6+i)*3);c.globalAlpha=(1-u)*out;dabs(c,...q,3.200*(1-u*.6),i%2?PALE:PINK)}c.globalAlpha=1}};
const z0=(k,q,r)=>{k.z.dab(q,r+1.500,N);k.z.dab(q,r,GOLD)};
const jug=(k,[x,y],an)=>{const{B,T}=k,b=k.z.along([x,y],an);B(N,7,[b(14,-7),b(16,-19),b(0,-18),b(-4,-9)],80,'a');B(CLAY,4,[b(14,-7),b(16,-19),b(0,-18),b(-4,-9)],81,'a');shape(k,[b(-12,-7),b(-6,-12),b(3,-11),b(11,-6),b(18,-7),b(20,6),b(17,11),b(11,6),b(3,11),b(-6,12),b(-12,7)],CLAY,false,5);B(T,5,[b(-3,-11),b(-3,11)],82,'a');return b(20,9)};
function cupBearer(K,v0){let v=v0;const TR=k=>k.M?GP:GOLD;const team=v.m=='team',M=k=>team?k.T:v.m,D=k=>team?k.Q:v.d;
aco(K,{gild:v.gild,tall:v.tall,seed:43,wide:50,reach:v.reach||134,cols:(T,P,Q)=>[[team?T:v.m,4],[team?Q:v.d,2.500],[T,2],[GOLD,1.500],[I,.6]],sleeve:M,arm:16,rest:v.rest||[43,2],lie:v.lie||9,slip:v.slip,prx:v.prx,over:v.jug||v.cup=='mug',roll:v.roll||1.800,push:v.cs?8:14,dip:.5,
body(k){v=k.M?{...v0,trim:1}:v0;const{z,a,B,T,w,lag}=k,m=M(k),d=D(k),q=v.s||1.200,hem=v.trim?TR(k):d;
  if(k.M&&v.back=='barrel')INK.aura(k.z,[a(-37,-22),a(-37,14)],'#ffe58a',84);
  if(v.back=='barrel'){const F=(x,y)=>a(-37+x+y*.12,-4+y);B(N,46,[F(0,-24),F(0,24)],3,'r');B(WOOD,41,[F(0,-22),F(0,22)],4,'r');for(const x of[-11,0,11])B(STV,2,[F(x,-21),F(x*1.150,0),F(x,21)],5+x,'a');for(const y of[-15,14])B(GOLD,5.500,[F(-21,y),F(0,y+2),F(21,y)],6+y,'a');B(N,8,[F(-25,3),F(-19,3)],9,'r');B(GOLD,5,[F(-25,3),F(-19,3)],10,'r');dabs(k.c,...F(-25,11+(k.t*14)%12),2.600,PINK)}
  robe(k,d,m,m,hem,{shoe:BD,s:q});
  B(v.scap||T,19,[a(6,-30),a(8,14),a(11+w*.2+lag*.2,60)],16,'a');B(GOLD,4,[a(1+w*.2+lag*.2,54),a(21+w*.2+lag*.2,53)],17,'a');shape(k,heart(...a(9,32),7),v.scap?PINK:I,false,3);
  if(v.back=='barrel')B('#7a4a35',5.500,[a(16,-32),a(2,-10),a(-22,6)],19,'a');
  if(v.trim)B(TR(k),4,[a(-22*q+w*.3+lag*.5,46),a(-3,53),a(24*q+w*.2,47)],18,'a');
  B(N,8,[a(-22,8),a(3,14),a(26,7)],20,'a');B(I,5,[a(-21,8),a(3,14),a(25,7)],21,'a');B(I,4,[a(-8,12),a(-10+w*.4,30),a(-9+w*.6+lag*.4,46)],22,'a');z.dab(a(-9+w*.6+lag*.4,46),4.500,N);z.dab(a(-9+w*.6+lag*.4,46),3.200,I)},
head(k){const{z,h,a,B,w,lag}=k,m=v.hm||M(k),d=v.hd||D(k);
  if(v.hood=='collar'){const C=[];for(let i=0;i<=16;i++){const e=-PI*1.130+i/16*PI*1.260,q=38+(i%2?0:4);C.push(h(4+Math.cos(e)*q,-50+Math.sin(e)*q))}shape(k,C,k.T,false,5);for(let i=2;i<15;i+=2)B(k.Q,3,[h(4,-50),C[i]],30+i,'t');B(GOLD,4,C,37,'a')}
  if(v.hood=='tall'){const tip=h(-46+lag+w*.6,-92),P=[h(4,-70),h(-4,-98),h(-24+lag*.5,-112),tip];B(N,38,P,24,'t');B(d,33,P,25,'t');B(GOLD,3,[tip,[tip[0]-1+w*.3,tip[1]+10]],26,'a');z0(k,[tip[0]-1+w*.4,tip[1]+13],4.500)}
  else if(v.hood!='collar')B(d,24,[h(-6,-74),h(-24,-62),h(-32+lag*.5,-38)],26,'t');
  z.face((x,y)=>h(x+2,y-50),1.050,{back:d,rim:m});const R=v.hood=='collar'?[h(-12,-42),h(-14,-60),h(2,-73),h(20,-66),h(25,-54)]:[h(-13,-39),h(-15,-60),h(1,-74),h(21,-67),h(26,-56)];B(N,24,R,40,'m');B(m,19,R,41,'m');if(v.trim)B(TR(k),3.500,R.map(q=>[q[0]+3,q[1]+7]),43,'m');
  B(v.trim?d:m,19,[a(-23,-29),a(3,-20),a(27,-30)],42,'m');if(v.trim){B(TR(k),3.500,[a(-24,-22),a(3,-12),a(28,-23)],44,'m');shape(k,heart(...a(4,-15),5.500),PINK,false,3)}},
item(k){cup(k,v);if(k.M&&k.held)inkGlint(k.c,k.b(26,-9),12,k.t,0);if(k.held&&k.H1){k.z.dab(k.H1,7,N);k.z.dab(k.H1,5.300,I)}if(v.jug){const u=k.dd?clamp((k.dd-.4)/.4):0,J=[mix(k.J[0],-34,u),mix(k.J[1],74,u*u)],q=jug(k,J,k.tilt-u*2.800);if(!u){const e=k.b(30);k.c.globalAlpha=k.out;if(!k.at)k.B(PINK,5,[q,[mix(q[0],e[0],.7),q[1]+4],e],85,'a');k.c.globalAlpha=1;k.z.dab(k.J,7,N);k.z.dab(k.J,5.300,I)}}},
hands(k){const{b,a,go,g}=k;if(v.jug){k.J=a(19-go*20,-17-g*6+go*14);k.tilt=1.250-go*1.100;return[k.H1=b(1,3),k.J]}return v.cup=='mug'?[k.H1=b(15,25),b(-2,-8)]:v.cs?[b(9,9),b(6,-12)]:[b(1,3),b(-4,-7)]},tip:k=>k.b(34),mote(c,x,y,r,o){c.globalAlpha=o;dabs(c,x,y,r*.8,PINK);dabs(c,x-r*.2,y-r*.25,r*.32,PALE);c.globalAlpha=1}})}
cupBearer('C',{m:BR,d:BD});
cupBearer('C1',{m:PL,d:PD,hood:'tall',reach:176});
cupBearer('C2',{m:'team',hm:BR,hd:BD,scap:I});
cupBearer('C3',{m:BR,d:BD,cup:'great',cs:1.400,rest:[48,18],prx:88,lie:12});
cupBearer('C4',{gild:{[WOOD]:GP,[STV]:GD,[GOLD]:CR},lie:19,slip:36,roll:-1.600,m:BR,d:BD,cup:'mug',back:'barrel',s:1.300,rest:[40,2]});
cupBearer('C5',{m:BR,d:BD,jug:1,rest:[46,22]});
cupBearer('C6',{m:CH,d:CD,hood:'collar',trim:1,cup:'fine',reach:146});

// D. WINGED: feathered wings, a short tunic, bare legs in gold sandals, and a heart that floats between the hands.
aco('D',{seed:44,reach:140,cols:(T,P,Q)=>[[T,4],[Q,2],[I,3],[G,1.500],[GOLD,1.500]],sleeve:'#f4ead9',arm:11,rest:[41,-6],lie:10,roll:0,push:14,lift:4,
body(k){const{z,a,B,T,Q,w,lag,kn,g,go,t}=k,fl=Math.sin(t*2.600)*.08+g*.35+go*.25-kn*1.100;
  for(const s of[1,-1])for(let i=4;i>=0;i--){const an=s>0?-1.250+i*.27-fl:-PI+1.150-i*.36+fl,L=(s>0?52:70)-i*7;shape(k,leaf(a(s*7-2,-27+i*3),an+lag*.01,L,9),i%2||s>0?G:I,false,4)}
  legs(k,{c1:G,c2:I,b1:GOLD,b2:GOLD,kn:0,w:9,x:10});
  B(Q,23,[a(-7,-34),a(-10,8),a(-16+w*.3+lag*.4,44)],11,'c');B(T,27,[a(6,-34),a(7,8),a(10+w*.3+lag*.2,45)],12,'c');B(I,5,[a(-28+w*.3+lag*.4,44),a(-2+w*.3+lag*.3,50),a(26+w*.3+lag*.2,43)],14,'a');B(GOLD,7,[a(-14,2),a(2,7),a(18,1)],20,'a');B(GOLD,4,[a(-11,-30),a(4,-14),a(19,-31)],21,'m')},
head(k){const{z,h,B,T,Q,w}=k;z.face((x,y)=>h(x+1,y-53),1,{back:Q,rim:T});for(let i=2;i>=0;i--)shape(k,leaf(h(-13,-62+i*4),-2.500+i*.42+w*.01,30-i*6,6),i%2?G:I,false,3.500);
  B(N,8.500,[h(-16,-66),h(3,-76),h(24,-65)],40,'a');B(GOLD,5.500,[h(-15,-66),h(3,-76),h(23,-65)],41,'a');shape(k,heart(...h(8,-78),7),PINK,false,3.500)},
item(k){const{C,c,t,g,go,out}=k,q=[C[0],C[1]-4+Math.sin(t*2.600)*2.500];if(out<=0)return;orb(c,...q,30+g*14+go*8,PINK,.5*out);const r=(15+Math.sin(t*5.200)*1.200+g*4)*(.4+.6*out);c.globalAlpha=out;fill(c,heart(...q,r+3),N);love(c,...q,r,out)},
hands:({C})=>[[C[0]+3,C[1]+15],[C[0]-14,C[1]+7]],tip:k=>k.C,mote(c,x,y,r,o){love(c,x,y,r,o)}});

// E. THREAD SPINNER: a mint dress and a fringed shawl, a ball of pink yarn with needles for a hat, and a great spool.
aco('E',{seed:45,reach:150,cols:(T,P,Q)=>[[MI,4],[MD,2.500],[T,2.500],[PINK,1.500],[WOOD,.8]],sleeve:ML,rest:[36,0],lie:10,roll:1.570,push:13,
body(k){const{z,a,B,T,P,w,lag}=k;robe(k,MD,MI,MI,P,{shoe:WOOD,s:.98});for(const[x,y,q]of[[-10,30,PINK],[10,44,GOLD],[13,18,T]])B(q,11,[a(x-4+w*.2,y),a(x+5+w*.2,y+1)],16+x,'a');
  for(let i=0;i<7;i++){const x=-24+i*8;B(I,3,[a(x,-8+(3-Math.abs(i-3))*7),a(x+w*.2+lag*.3,2+(3-Math.abs(i-3))*7)],22+i,'a')}shape(k,[a(-27,-20),a(-10,-34),a(14,-34),a(29,-20),a(24,-9),a(1,13),a(-22,-8)],T,false,5);B(P,3,[a(-22,-13),a(1,7),a(24,-14)],30,'a')},
head(k){const{z,h,B,c,t,dd}=k;z.face((x,y)=>h(x+1,y-52),1.050,{back:MD,rim:MI});B(ML,11,[h(-20,-62),h(-2,-76),h(24,-66)],40,'m');B(MI,10,[h(-17,-70),h(2,-82),h(22,-73)],41,'m');
  const q=h(0,-94);for(const s of[-1,1]){const A=[q[0]-s*27,q[1]+13],Z=[q[0]+s*25,q[1]-19];B(N,6.500,[A,Z],42+s,'a');B(GOLD,3.600,[A,Z],44+s,'a');z.dab(Z,5,N);z.dab(Z,3.600,GOLD)}ball(c,...q,17,.4+Math.sin(t*2.600)*.03)},
item(k){const{b,B,c,t,g,go,held,out}=k;orb(c,...b(12),30+g*14+go*8,PINK,(.35+g*.3)*out);B(N,8,[b(-20),b(38)],60,'a');B(WOOD,5,[b(-19),b(37)],61,'a');B(N,27,[b(0),b(12),b(25)],62,'r');B(PINK,22,[b(2),b(12),b(23)],63,'r');for(let i=0;i<5;i++)B(i%2?PALE:'#c9447c',1.800,[b(4+i*4.500,-10),b(6+i*4.500,10)],64+i,'a');for(const d of[-1,26])B(WOOD,7,[b(d,-14),b(d,14)],70+d,'a');
  if(held&&k.pull){const A=b(22,-10),Z=k.pull;for(const[l,col]of[[4.500,N],[2.400,PINK]]){c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.beginPath();c.moveTo(...A);c.quadraticCurveTo((A[0]+Z[0])/2,(A[1]+Z[1])/2+7+Math.sin(t*2.600)*2,...Z);c.stroke()}}},
hands(k){k.pull=mix2(k.a(-17,-4+Math.sin(k.t*2.600)*3),k.a(4,-20),k.g);return[k.b(-9),k.pull]},tip:k=>k.b(14),mote(c,x,y,r,o,n,t){c.globalAlpha=o;ball(c,x,y,r*.72,t*6+n);c.globalAlpha=1}});
for(const M of['','M'])GUARDS.push({id:'inkAcolyte'+M,draw:GUARDS.find(g=>g.id=='acoC4'+M).draw});
}
