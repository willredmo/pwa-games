// The attack class in ink: Striker, Berserker, Lancer, Skirmisher. The Archer is in ink-units.js. unit() is in ink-defense.js.
Object.assign(DK,{'#a9805c':'#553723','#4b4470':'#2c2648','#6b6296':'#423a68','#7a4a35':'#43241a','#f2a0b8':'#b0567a','#d9789a':'#8c3d60','#3f9a94':'#1f5c5e','#2b6f72':'#154245','#9fe0ff':'#3f8fc4','#ff7fae':'#b03468','#8a5fd6':'#4d2f8c','#5b3a9c':'#35205f','#3f56b0':'#202c68','#a32c4a':'#5a1428','#29366f':'#161d42','#6b1f38':'#3a0d1c','#5f7cf0':'#2b3a94','#4257b8':'#202c68','#e0406a':'#7a1a38','#9c2f52':'#4a1024','#ffb35a':'#b8501e'});
Object.assign(INK,{
  // two legs in boots. kn: 0 standing, 1 down on the back knee
  legs(z,{c1=G0,c2=I0,b1=W0,b2=W0,kn=0,w=11,x=13}={}){const{p,a,B}=z,k1=[mix(-x,-x-1,kn),mix(56,78,kn)],f1=[mix(-x-5,-x-26,kn)-p.r*4,79],k2=[mix(x+1,x+16,kn),mix(56,53,kn)],f2=[mix(x+3,x+13,kn)+p.r*6,79];
    B(c1,w,[a(-7,32),k1,f1],5,'a');B(c2,w+1,[a(8,32),k2,f2],6,'a');B(b1,w+1,[[mix(k1[0],f1[0],.4),mix(k1[1],f1[1],.4)],f1],7,'a');B(b2,w+2,[[mix(k2[0],f2[0],.35),mix(k2[1],f2[1],.35)],f2],8,'a');B(b1,10,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(b2,10,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+18,83]],10,'t')},
  // a bell-shaped robe in three broad strokes, with a hem and two shoes under it
  robe(z,c0,c1,c2,hem,{shoe=W0,s=1}={}){const{a,B,w,lag}=z;B(shoe,9,[[-17,79],[-9,79],[3,83]],9,'t');B(shoe,9,[[5,79],[13,79],[27,83]],10,'t');
    B(c0,21*s,[a(-8,-34),a(-13*s,-4),a(-20*s+lag*.2,32),a(-29*s+w*.4+lag*.6,67)],11,'c');B(c1,24*s,[a(4,-36),a(1,-4),a(-2+lag*.1,32),a(-6+w*.3+lag*.4,69)],12,'c');B(c2,21*s,[a(8,-24),a(11*s,8),a(17*s,38),a(22*s+w*.3+lag*.2,67)],13,'c');
    B(hem,5.500,[a(-41*s+w*.4+lag*.6,63),a(-6+w*.3+lag*.4,69),a(34*s+w*.3+lag*.2,63)],14,'a')},
  // the whole figure tips over in one piece. dir 1: on its face, -1: on its back
  topple(z,u,dir,lift=26,shift=78){const an=u*1.500*dir,cr=Math.cos(an),sr=Math.sin(an);z.R=([x,y])=>[x*cr-(y-83)*sr-dir*u*shift,83-u*lift+x*sr+(y-83)*cr]},
  // something let go: falls from one place and angle to another
  drop:(z,u,A,Z,s0,s1)=>z.along([mix(A[0],Z[0],u),mix(A[1],Z[1],u*u)],mix(s0,s1,u)),
  // a flat outlined shape, for what a brush stroke can't make
  shape(z,pts,col,raw,o=5){const c=z.c,P=raw?pts:pts.map(z.R);c.save();c.lineJoin='round';c.strokeStyle=c.fillStyle=GAP;c.lineWidth=o;c.beginPath();P.forEach(q=>c.lineTo(...q));c.closePath();c.stroke();c.fill();c.fillStyle=SWAP&&SWAP[col]||col;c.beginPath();P.forEach(q=>c.lineTo(...q));c.fill();c.restore()},
  orb(c,x,y,r,col,o=.8){const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col+'00');c.save();c.globalAlpha=o;c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore()},
  // a gold coin; spin turns it edge on
  coin(c,x,y,r,spin=0){const k=Math.max(.18,Math.abs(Math.cos(spin)));c.save();c.translate(x,y);c.scale(k,1);for(const[q,f]of[[r+1.600,GAP],[r,'#cf9638'],[r*.86,'#f3cd6e']]){c.fillStyle=f;c.beginPath();c.arc(0,0,q,0,TAU);c.fill()}c.strokeStyle='#b0742a';c.lineWidth=r*.2;c.beginPath();c.arc(0,0,r*.5,0,TAU);c.stroke();c.fillStyle='#fff6dc';c.beginPath();c.arc(-r*.35,-r*.4,r*.17,0,TAU);c.fill();c.restore()},
  // a smooth round lump with a wash of shade down its back: gold and soft suits, where bristle marks would read as stripes
  lump(z,F,cx,cy,rx,ry,col,o=5){const c=z.c,E=(x,y,X,Y)=>{const L=[];for(let i=0;i<40;i++){const e=i/40*TAU;L.push(z.R(F(x+Math.cos(e)*X,y+Math.sin(e)*Y)))}return L},P=L=>L.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));col=SWAP&&SWAP[col]||col;
    c.save();c.lineJoin='round';if(o){c.strokeStyle=GAP;c.lineWidth=o;c.beginPath();P(E(cx,cy,rx,ry));c.closePath();c.stroke()}c.fillStyle=col;c.beginPath();P(E(cx,cy,rx,ry));c.fill();c.clip();
    c.fillStyle=DK[col]||GAP;for(const[d,al]of[[.1,.3],[.24,.24],[.42,.16]]){c.globalAlpha=al;c.beginPath();P(E(cx,cy,rx*1.2,ry*1.2));c.closePath();P(E(cx+rx*d,cy-ry*d*.8,rx*1.02,ry*1.02));c.closePath();c.fill('evenodd')}
    c.fillStyle='#ffffff';c.globalAlpha=.22;c.beginPath();P(E(cx+rx*.3,cy-ry*.52,rx*.38,ry*.2));c.fill();c.restore()},
  aura:(z,pts,col,w)=>inkAura(z.c,pts.map(z.R),col,w)});
var I0='#f4ead9',G0='#b9aac4',W0='#b5734c';
{const{unit,swing,hand,blow,spark,legs,topple,drop,shape,orb,aura}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',FUR='#a9805c',HOT='#ffb35a',VIO='#c8b0ff';

// STRIKER: light and quick. A swept sallet, a buttoned coat, a scarf that never settles and a curved sabre.
const SK={ph:[[0,-5.13],[.24,-2.300],[.37,-4.700],[.52,-4.950],[1.100,-5.13]],len:[[0,32],[.24,34],[.37,45],[.52,44],[1.100,32]],sw:[[0,.95],[.24,-1.900],[.37,1.550],[.52,2.050],[1.100,.95]]};
unit('inkStriker',{gild:GILD,size:1,wide:40,melt:[1.150,1.050],px:4,prx:62,seed:12,reach:200,tall:222,cols:(T,P,Q)=>[[Q,3],[P,2.500],[T,2.200],[I,2],[G,1.500],[GOLD,1]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const sabre=(B,b)=>{B(N,13,[b(4),b(28,3),b(54,0),b(83,-13)],30,'b');B(BLADE,8.500,[b(5),b(28,3),b(54,0),b(79,-11.500)],31,'b');B(G,1.800,[b(14,3),b(40,4),b(62,-1)],32,'t');B(WOOD,6,[b(-10),b(4)],33,'a');B(GOLD,4.500,[b(6,-8),b(6,8),b(-4,12),b(-12,3)],34,'m')};
  // one slow turn on the spot, then down on a knee
  const sp=ss(.08,.8,dd)*TAU,kn=ss(.72,1.050,dd);if(dd){const D0=HOLD&&HOLD.drop||[18,-16,.95],u=clamp(dd/.5);sabre(z.Bm,drop(z,u,D0,[14,74],D0[2],1.600));const s=Math.cos(sp);c.scale(Math.sign(s||1)*Math.max(.16,Math.abs(s)),1)}
  // Charge: coils, then dashes
  z.dash=ab?keys(t,[[0,0],[.3,-15],[.47,30],[.95,28],[1.500,0]]):0;c.translate(z.dash,0);const run=ab?ss(.3,.45,t)*(1-ss(.95,1.350,t)):0,L=lag-run*16;
  z.lean=p.lean*1.150+run*.24+kn*.3;z.down=kn*29+(ab?6*ss(0,.28,t)*(1-ss(.32,.45,t)):0);const a=z.a,h=(x,y)=>a(x+4,y);
  const S1=MS?'#ecb64f':T;B(S1,12,[a(-6,-33),a(-26+L*.6,-37-w*.4),a(-45+L*1.200,-26+w),a(-64+L*1.600,-31-w*1.200)],2,'t');B(MS?GP:Q,11,[a(-6,-30),a(-23+L*.5,-24),a(-38+L*.9,-10+w),a(-51+L*1.300,-6-w)],3,'t');
  legs(z,{c1:ST2,c2:G,kn,x:13+run*5});
  B(Q,23,[a(-7,-34),a(-10,2),a(-18+w*.3+L*.35,46)],11,'c');B(T,27,[a(4,-35),a(4,4),a(4+w*.2+L*.15,46)],12,'c');B(P,11,[a(5,-34),a(6,-6),a(7,10)],13,'a');for(const y of[-24,-13,-2]){dab(a(0,y),2,GOLD);dab(a(12,y),2,GOLD)}B(I,6.500,[a(-17,14),a(2,19),a(19,13)],15,'a');B(N,2,[a(5,22),a(7+w*.2,46)],16,'t');
  // sallet: a long tail behind, a visor pushed up, a crest
  B(MS?HOT:T,MS?17:12,[h(-3,-95),h(-13,-110),h(-30,-112+lag*.2),h(-46+lag*.6,-98+w)],17,'s');if(MS)B('#ff7a4a',9,[h(-3,-97),h(-12,-114),h(-24,-122+w)],58,'s');
  B(G,17,[h(-8,-72),h(-25,-58),h(-46,-44)],18,'t');B(I,49,[h(0,-99),h(0,-37)],19,'d');B(G,15,[h(-9,-95),h(-19,-72),h(-14,-44)],20,'m');B(N,25,[h(-6,-52),h(9,-51),h(26,-52)],21,'m');
  z.face((x,y)=>h(x*.95+6,y-52),.95);B(I,10,[h(-13,-38),h(7,-32),h(24,-40)],22,'m');B(G,13,[h(-17,-69),h(8,-75),h(35,-62)],23,'m');B(I,7,[h(-17,-65),h(8,-71),h(37,-59)],24,'m');B(S1,10,[a(-13,-34),a(4,-29),a(19,-34)],25,'m');
  const M=u=>at?swing(heldKeys(SK),u):{ph:held(-5.13,0,0).ph+Math.sin(t*2.6)*.03,len:held(0,32,0).len-10*g,sw:mix(held(0,0,.95).sw,.95,g)+(ab?keys(t,[[0,0],[.3,.300],[.47,.550],[.95,.550],[1.500,0]]):0)+Math.sin(t*2.6)*.04},SH=a(-11,-28),m=M(t),H=ab?[mix(hand(SH,m)[0],SH[0]+43,run),mix(hand(SH,m)[1],SH[1]+8,run)]:dd?[mix(hand(SH,m)[0],a(-24,8)[0],ss(.02,.3,dd)),mix(hand(SH,m)[1],a(-24,8)[1],ss(.02,.3,dd))]:hand(SH,m),b=z.along(H,m.sw+z.lean);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(66,-4)},.23,.37);
  if(!dd){if(MS)aura(z,[b(10),b(50),b(76,-10)],'#7cc4ff',26);upsized(c,H,()=>sabre(B,b));if(MS){inkGlint(c,b(64,-3),13,t,0);inkGlint(c,b(30,3),8,t,2.200)}}
  if(HOLD&&HOLD.off){const S2=a(12,-28),G2=letGo(offAt(S2,b,slide(at,t)),a(24,10),dd);z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,24),1),G2,Q,12.5,I,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,Q,13,I,36);z.tip=[b(76,-10)[0]+z.dash,b(76,-10)[1]]},
fx({c,t,ab,T,tip,dash}){if(!ab)return;const u=ss(.32,.46,t)*(1-ss(.62,1.000,t));if(u>0)for(let i=0;i<6;i++){c.globalAlpha=u*(.8-i*.08);const y=-52+i*24,l=34+rnd(i)*34;brush(c,i%2?T:'#fff6dc',5.500,[[dash-34-rnd(i*3)*14,y],[dash-40-l*.6,y],[dash-46-l,y]],i,'t')}c.globalAlpha=1;spark(c,Math.min(108,tip[0]+4),tip[1],(t-.46)/.32,'#fff6dc',9,30)}});

// BERSERKER: broad and wild. Horned helm, a long beard, a bearded axe.
const AX={ph:[[0,-5.1],[.32,-2.750],[.46,-4.800],[.66,-4.950],[1.100,-5.1]],len:[[0,35],[.32,38],[.46,47],[.66,46],[1.100,35]],sw:[[0,.75],[.32,-1.700],[.46,1.900],[.66,2.250],[1.100,.75]]};
unit('inkBerserker',{gild:{[G]:GD,[I]:GP,[ST2]:GS,[GOLD]:CR},size:1,wide:50,melt:[1.150,1.050],px:-6,prx:78,seed:15,reach:112,tall:130,cols:(T,P,Q)=>[[FUR,3.500],[T,2.800],[WOOD,2.500],[I,2.200],[Q,1.500],[G,1]],
draw(z){const{c,M:MS,t,p,T,Q,dd,at,ab,g,w,lag,B,dab}=z,tt=ab?Math.min(1.100,t*.95):t,sw=at||ab;
  const axe=(B,b,raw)=>{B(N,10.500,[b(-24),b(66)],30,'a');B(WOOD,6.500,[b(-22),b(64)],31,'a');B(GOLD,8,[b(-6),b(2)],29,'a');
    const E=[[62,2],[67,14],[77,27],[60,34],[41,33],[25,25],[35,16],[45,9],[45,2]].map(q=>b(...q));shape(z,E,MS?HOT:'#b9aac4',raw,5);shape(z,[[77,27],[60,34],[41,33],[25,25],[40,26],[60,27]].map(q=>b(...q)),MS?'#fff1c8':'#f4ead9',raw,0);shape(z,[[60,-2],[56,-14],[50,-2]].map(q=>b(...q)),'#f4ead9',raw,4);B(GOLD,6,[b(41),b(66)],33,'a')};
  if(dd){const D0=HOLD&&HOLD.drop||[13,-11,.75],u=clamp((dd-.1)/.4);axe(z.Bm,drop(z,u,D0,[58,69],D0[2],1.170-ss(.55,.8,dd)*.1),true)}
  // sways, then goes over backwards like a felled tree
  const fl=bounce((dd-.5)/.6);if(dd)topple(z,fl,-1,34,82);z.lean=p.lean*(ab?0:1)+(ab?keys(tt,[[0,0],[.32,-.2],[.46,.28],[.66,.24],[1.100,0]]):0)+(dd?Math.sin(dd*11)*.12*(1-ss(.4,.6,dd)):0);z.down=p.cr*3;const a=z.a,h=(x,y)=>a(x+4,y);
  // falling back, the cloak lies in close under the body
  if(MS){const v=(x,y)=>a(mix(x,Math.max(x,-16)+x*.08,fl),y);B('#7a4a35',38,[v(-10,-36),v(-28,2),v(-40+w*.6+lag*.8,38),v(-48+w+lag,66)],2,'c');for(let i=0;i<5;i++)B(FUR,11,[v(-66+i*11+w+lag,54+i*3),v(-68+i*11+w+lag,66+i*3)],3+i,'t')}
  legs(z,{c1:ST2,c2:WOOD,b1:FUR,b2:FUR,w:14,x:16});
  // leather, a war belt and a kilt
  B('#7a4a35',30,[a(-12,-32),a(-15,4),a(-17,22)],11,'a');B(WOOD,34,[a(6,-32),a(6,4),a(6,22)],12,'a');B(N,2,[a(-10,-12),a(18,8)],13,'t');B(N,2,[a(18,-12),a(-8,8)],14,'t');
  B(Q,22,[a(-14,18),a(-19+w*.2+lag*.3,50)],15,'c');B(T,24,[a(2,18),a(1+w*.2+lag*.2,53)],16,'c');B(T,17,[a(16,18),a(21+w*.2+lag*.1,49)],17,'c');B(N,2,[a(-8,26),a(-10+w*.2,50)],18,'t');B(N,2,[a(11,26),a(13+w*.2,50)],19,'t');B(GOLD,8,[a(-27,18),a(2,23),a(28,17)],20,'a');shape(z,[a(-5,15),a(11,15),a(11,30),a(-5,30)],'#f3cd6e',false,5);shape(z,[a(-.5,19.500),a(6.500,19.500),a(6.500,25.500),a(-.5,25.500)],N,false,0);
  // horned helm
  const horn=(s,k)=>{B(N,19,[h(s*18+1,-80),h(s*37,-86),h(s*48,-102),h(s*45,-122)],21+k,'t');B(s<0?G:I,14,[h(s*18+1,-80),h(s*36,-86),h(s*46,-101),h(s*44,-118)],23+k,'t');B(GOLD,5,[h(s*27,-74),h(s*28,-91)],25+k,'a');if(MS)B(HOT,5,[h(s*47,-107),h(s*44,-120)],48+k,'t')};horn(-1,0);
  B(I,52,[h(0,-98),h(0,-34)],26,'d');B(G,17,[h(-10,-95),h(-20,-72),h(-14,-42)],27,'m');horn(1,1);B(N,27,[h(-7,-52),h(9,-51),h(27,-52)],28,'m');
  z.face((x,y)=>h(x*.95+6,y-54),1);B(T,10,[h(-25,-69),h(2,-75),h(31,-68)],35,'a');for(const x of[-15,0,15])dab(h(x+2,-73+Math.abs(x)*.12),1.900,GOLD);B(I,8,[h(24,-68),h(25,-50)],36,'t');B(G,7,[h(2,-98),h(4,-77)],37,'a');
  // fur collar
  for(let i=0;i<6;i++)B(i%2?'#8a5a40':'#7a4a35',15,[a(-25+i*10.500,-33),a(-30+i*12.500,-20),a(-33+i*13.500+w*.3+lag*.3,-3+(i%2)*5)],38+i,'t');
  // beard: grows from the cheeks and chin, right round the bottom of the face, down to a point. It moves with the head
  B(N,37,[h(8,-46),h(8,-26),h(9,8)],44,'t');
  for(const[x,y,X,Y,wd]of[[-9,-53,-3,-17,12],[25,-53,20,-17,12],[-5,-45,2,-7,13],[21,-45,15,-7,13],[1,-41,6,1,13],[15,-41,11,1,13],[8,-40,9,6,13]])B(FUR,wd,[h(x,y),h((x+X)/2+(x-8)*.22,(y+Y)/2),h(X+w*.25+lag*.25,Y)],46+x,'t');
  const M=u=>sw?swing(heldKeys(AX,1),u):{ph:held(-5.1,0,0).ph+Math.sin(t*2.6)*.03,len:held(0,35,0).len,sw:held(0,0,.75,1).sw+Math.sin(t*2.6)*.04},SH=a(-20,-24),m=M(tt),hk=ss(.02,.3,dd),H=dd?[mix(hand(SH,m)[0],a(-34,8+10*fl)[0],hk),mix(hand(SH,m)[1],a(-34,8+10*fl)[1],hk)]:hand(SH,m),b=z.along(H,m.sw+z.lean);
  if(ab){z.at=1}z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(58,16)},.31,.46);
  if(!dd){if(MS)aura(z,[b(68,26),b(48,32),b(30,24)],HOT,40);upsized(c,H,()=>axe(B,b));if(MS)inkGlint(c,b(62,30),13,t,0)}
  if(HOLD&&HOLD.off){const S2=a(18,-24),G2=letGo(offAt(S2,b,slide(sw,tt)),a(30,10+10*fl),dd);z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,25),1),G2,FUR,14.5,GOLD,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,FUR,16,GOLD,52);z.tip=b(58,30)},
fx({c,t,at,ab,T,tip}){if(at)spark(c,Math.min(104,tip[0]),tip[1],(t-.45)/.34,T,10,36);if(!ab)return;
  // Overflow: the blow doesn't stop at the first enemy
  spark(c,64,20,(t-.48)/.3,'#fff6dc',9,30);for(let i=0;i<3;i++){const u=(t-.48-i*.09)/.6;if(u<=0||u>=1)continue;const x=mix(48,112,u),R=28+22*u;c.globalAlpha=(1-u)*(1-i*.2);brush(c,i==1?'#fff6dc':T,14-i*3,[[x-R*.35,34-R*1.250],[x+R*.32,34-R*.5],[x+R*.32,34+R*.5],[x-R*.35,34+R*1.050]],i*7,'d')}c.globalAlpha=1;
  const v=(t-.48)/.6;if(v>0&&v<1)for(let i=0;i<7;i++){c.globalAlpha=1-v;c.fillStyle=i%2?FUR:G;c.beginPath();c.arc(44+i*11+v*18,82-Math.sin(Math.min(1,v*1.300)*PI)*(14+rnd(i)*26),2+rnd(i*3)*2.500,0,TAU);c.fill()}c.globalAlpha=1}});

// LANCER: tall and straight. A pointed helm with mail to the shoulders, a long tabard, and a spear twice an arm's reach.
unit('inkLancer',{gild:GILD,size:1,wide:40,melt:[1.150,1.050],px:8,prx:66,seed:18,reach:168,cols:(T,P,Q)=>[[P,3],[T,2.500],[G,2.500],[I,2.500],[Q,1.500],[WOOD,1.800]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at||ab,tt=ab?t*.8:t;
  const spear=(B,b)=>{B(N,8.500,[b(-60),b(80)],30,'a');B(WOOD,5,[b(-59),b(78)],31,'a');const f=w*.8+lag*.6;B(N,17,[b(68,3),b(66+f*.2,18),b(60+f*.5,36)],27,'t');B(MS?GP:T,13,[b(68,3),b(66+f*.2,17),b(61+f*.5,32)],28,'t');
    shape(z,[b(74,-3),b(83,-8.500),b(110,0),b(83,8.500),b(74,3)],MS?CR:'#f4ead9',B==z.Bm,5);B(G,2,[b(80),b(103)],34,'t');B(GOLD,7,[b(68),b(76)],35,'a')};
  // a jousting lance: a short grip, a round guard and a long striped cone
  const joust=(B,b)=>{B(N,11,[b(-34),b(4)],30,'a');B(WOOD,7,[b(-33),b(4)],31,'a');dab(b(-34),4,GOLD);const q=B==z.Bm;shape(z,[b(6,-9.5),b(94,0),b(6,9.5)],I,q,5);shape(z,[b(6,1),b(94,0),b(6,9.5)],G,q,0);for(const d of[20,42,64]){const r=9.5*(94-d)/88;B(T,6,[b(d,-r),b(d+4,0),b(d,r)],32+d,'a')}B(N,15,[b(5,-15),b(5,15)],33,'a');B(MS?CR:GOLD,9,[b(5,-13),b(5,13)],34,'a')};
  // how it rests: H the front hand, sw the angle, gr how far up the shaft that hand is, h2 the other hand (a spot, or a place on the shaft)
  const L=HOLD&&HOLD.l||{H:[33,3],sw:.06,gr:0,h2:[-22,8]},J=L.kind=='joust';
  // slides down the planted spear, then the spear comes down too
  const kn=ss(.2,.75,dd),tip=bounce((dd-.75)/.45);z.lean=p.lean*(at?.8:ab?0:1)+(ab?keys(tt,[[0,0],[.3,-.14],[.42,.26],[.8,.24],[1.200,0]]):0)+kn*.2+tip*.1;z.down=kn*30+tip*5;const a=z.a,h=(x,y)=>a(x+4+kn*5,y+kn*5);
  if(MS){const u=w*.8+lag;B('#ecb64f',4,[a(-60+u,62),a(-41+u,73),a(-18+u*.8,72)],1,'a');B(Q,32,[a(-6,-38),a(-22,0),a(-35+u*.6,38),a(-44+u,68)],2,'c');B(T,20,[a(-4,-38),a(-15,0),a(-23+u*.6,38),a(-28+u,69)],3,'c')}
  legs(z,{c1:ST2,c2:G,b1:ST2,b2:I,kn});
  B(G,31,[a(1,-34),a(0,8),a(-1,44)],11,'a');B(Q,15,[a(-10,-30),a(-13,6),a(-19+w*.3+lag*.4,57)],12,'c');B(P,21,[a(4,-34),a(5,6),a(6+w*.3+lag*.2,60)],13,'c');B(T,6,[a(6,-22),a(7,10),a(8+w*.3,54)],14,'a');B(T,6,[a(-3,-10),a(15,-10)],15,'a');B(WOOD,7,[a(-18,14),a(2,19),a(20,13)],16,'a');dab(a(6,17),3.600,GOLD);
  // helm: a tall point, a nose guard, a skirt of mail
  B(ST2,20,[h(-14,-60),h(-20,-44),h(-20,-26)],17,'c');B(G,14,[h(-14,-34),h(4,-26),h(23,-34)],18,'m');
  shape(z,[h(-25,-66),h(-19,-84),h(-8,-101),h(1,-121),h(10,-101),h(22,-84),h(28,-65),h(2,-72)],I,false,5);shape(z,[h(-25,-66),h(-19,-84),h(-8,-101),h(1,-121),h(-1,-98),h(-6,-70)],G,false,0);B('#ffffff',3,[h(11,-92),h(17,-80),h(20,-70)],19,'t');dab(h(1,-122),4.500,N);dab(h(1,-122),3,GOLD);
  B(N,27,[h(-8,-51),h(8,-50),h(25,-51)],21,'m');z.face((x,y)=>h(x*.95+5,y-52),.95);B(T,9,[h(-26,-67),h(2,-73),h(30,-66)],22,'a');B(I,7,[h(23,-68),h(25,-46)],23,'t');for(const x of[-14,2,18])dab(h(x,-71+Math.abs(x-2)*.12),1.700,GOLD);
  if(MS)for(const[s,n]of[[-1,0],[1,1]])for(let i=0;i<3;i++)B(i%2?GP:CR,9-i*1.500,[h(s*20+2,-74+i*3),h(s*(34-i*3)+2,-88+i*7),h(s*(48-i*9)+2,-104+i*13+w*.4)],60+i+n*4,'t');
  // the poke: levelled, drawn back, driven straight out along its own length
  const lv=go?keys(tt,[[0,0],[.24,1],[.72,1],[1.100,0]]):0,out=go?keys(tt,[[0,24],[.3,-2],[.4,43],[.62,ab?45:40],[1.100,24]]):24,S=a(9,-27),R=a(...L.H),k0=ss(0,.24,dd),H=dd?[mix(R[0],mix(35,38,kn),k0),mix(R[1],mix(2,18,kn),k0)]:[mix(R[0],S[0]+(J?out*.55:out),lv),mix(R[1],S[1]+(J?20:12),lv)],sw=mix(L.sw+Math.sin(t*2.6)*.02,1.540,lv),gr=mix(L.gr,J?L.gr:56,lv);
  // in death it swings upright and plants itself first
  const O=z.along(R,L.sw)(-L.gr),b=dd?z.along([mix(O[0],38+tip*14,k0),mix(O[1],mix(J?48:20,78,tip),k0)],mix(L.sw,mix(.03,1.560,tip),k0)):(d,e=0)=>z.along(H,sw)(d-gr,e);
  const S2=a(-10,-28),R2=L.h2.length?a(...L.h2):z.along(R,L.sw)(L.h2-L.gr),H2=go?L.shield||J?R2:[mix(R2[0],H[0]-24,lv),mix(R2[1],H[1]+1,lv)]:dd?[mix(R2[0],38,kn),mix(R2[1],34,kn)]:R2;
  if(MS)aura(z,[b(78),b(104)],'#ffe58a',28);(J?joust:spear)(dd?z.Bm:B,b);if(MS&&!dd)inkGlint(c,b(J?70:98),13,t,0);
  if(go&&tt>.36&&tt<.66){c.globalAlpha=1-ss(.44,.66,tt);for(const e of[-13,13])B(e<0?T:'#fff6dc',5,[b(104,e*.4),b(74,e),b(28,e*1.200)],70+e,'t');c.globalAlpha=1}
  if(tip<.4){z.limb(S2,elbow(...S2,...H2,24,1),H2,I,13,T,36);z.limb(S,elbow(...S,...H,25,1),H,I,13,T,40)}else{z.limb(S,elbow(...S,...a(22,8),22,1),a(22,8),I,13,T,40)}
  // a round shield on the near arm
  if(L.shield&&dd<.5){const q=clamp(dd/.5),C=[H2[0]+4+q*16,mix(H2[1],78,q*q)],f=1-.75*ss(.6,1,q),K=(x,y)=>[C[0]+x,C[1]+y*f];B(N,44,[K(1,-21),K(-1,21)],80,'d');B(T,38,[K(1,-18),K(-1,18)],81,'d');const V=[];for(let i=0;i<=9;i++){const e=-2+i/9*TAU*.96;V.push(K(Math.cos(e)*18,Math.sin(e)*20))}B(I,6,V,82,'o');dab(K(0,0),6.5,N);dab(K(0,0),5,GOLD)}
  z.tip=b(108)},
fx({c,t,at,ab,T}){if(at)spark(c,106,-15,(t-.4)/.32,T,9,30);if(!ab)return;
  // Impale: through the first and into the one behind
  spark(c,74,-15,(t-.47)/.32,'#fff6dc',8,30);spark(c,108,-15,(t-.6)/.36,T,10,38);for(const[x,d]of[[74,.47],[108,.6]]){const u=(t-d)/.45;if(u<=0||u>=1)continue;c.globalAlpha=1-u;c.strokeStyle=x<90?'#fff6dc':T;c.lineWidth=4*(1-u)+1;c.beginPath();c.ellipse(x,-15,5+u*7,12+u*22,0,0,TAU);c.stroke()}c.globalAlpha=1}});

// SKIRMISHER: small, low and hooded. A masked face and a dagger in each hand.
unit('inkSkirmisher',{gild:{[GOLD]:CR,'#4aa3ff':'#5f7cf0','#5f8ad6':'#4257b8','#ff4f45':'#e0406a','#b85a6c':'#9c2f52',[G]:ST2},size:.94,wide:38,melt:[.95,1.050],px:4,prx:60,seed:21,reach:120,
  // two short steps in, one for each knife, in place of the one long lunge
  move(p,t){p.dx=keys(t,[[0,0],[.16,-3],[.26,8],[.36,7],[.52,1],[.6,-2],[.7,10],[.8,9],[1.100,0]]);p.lean=keys(t,[[0,0],[.16,-.07],[.26,.13],[.36,.11],[.52,0],[.6,-.06],[.7,.15],[.8,.13],[1.100,0]]);p.r=keys(t,[[0,0],[.16,-.5],[.26,.6],[.52,0],[.6,-.5],[.7,.6],[1.100,0]])},
  cols:(T,P,Q)=>[[T,3],[Q,2.800],[WOOD,2.500],[ST2,1.500],[I,1.500],[GOLD,.6]],
draw(z){const{M:MS,t,p,T,Q,dd,at,ab,w,lag,B:B0,dab}=z,c=z.c;
  const knife=(B,b)=>{if(MS)inkAura(c,[b(8),b(34)].map(q=>B==z.Bm?q:z.R(q)),VIO,24);B(N,12,[b(4),b(20),b(43)],30,'b');B(MS?'#d9c8ff':BLADE,8,[b(5),b(20),b(39)],31,'b');B(WOOD,6,[b(-8),b(3)],32,'a');B(GOLD,4.500,[b(4,-7),b(4,7)],33,'a');if(MS&&!dd)inkGlint(c,b(30),10,t,b(0)[0]>0?0:2)};
  if(dd){const u=clamp(dd/.4),v=clamp((dd-.08)/.42);knife(z.Bm,drop(z,v,[-26,6],[-52,78],1.800,1.600));const D0=HOLD&&HOLD.drop;knife(z.Bm,drop(z,u,D0||[34,-2],[52,78],D0?D0[2]:1.200,D0?1.600:1.600+TAU))}
  // Evasion: slips back out of the way and leaves a faint copy behind
  const dg=ab?keys(t,[[0,0],[.24,0],[.4,1],[.95,1],[1.450,0]]):0;const body=(ghost)=>{const B=z.B,W=w*(ghost?0:1);
    const cr=ss(.15,.7,dd),wob=dd?Math.sin(dd*14)*.12*(1-ss(.3,.5,dd)):0;z.lean=p.lean*1.100+.1+wob+cr*.15-(ghost?0:dg*.42);z.down=8+cr*58+(at?4:0);const a=z.a,h=(x,y)=>a(x+6,y+cr*6);
    // cloak, split into two tails
    B(Q,30,[a(-8,-36),a(-24,-2),a(-36+W*.6+lag*.8,30),a(-48+W+lag*1.300,56)],2,'c');B(T,17,[a(-6,-36),a(-17,-2),a(-25+W*.6+lag*.7,32),a(-31+W+lag*1.100,60)],3,'c');
    if(MS&&!ghost)B(CR,3.500,[a(-59+W+lag*1.300,51),a(-46+W+lag*1.200,59),a(-24+W+lag*1.100,62)],4,'a');
    legs(z,{c1:'#4b4470',c2:'#6b6296',b1:WOOD,b2:WOOD,x:15,w:10});
    B('#7a4a35',22,[a(-7,-32),a(-9,6),a(-12,34)],11,'c');B(WOOD,25,[a(5,-33),a(5,6),a(6,36)],12,'c');B(N,2.500,[a(-9,-20),a(16,8)],13,'a');B(GOLD,4,[a(16,-22),a(-10,6)],14,'a');dab(a(3,-8),4,GOLD);B(T,7,[a(-16,14),a(3,19),a(19,13)],15,'a');B(T,6,[a(-6,17),a(-9+W*.3+lag*.3,38)],16,'t');
    if(ghost){const H=[[8,-76],[20,-71],[25,-60],[25,-47],[19,-36],[8,-31],[-5,-32],[-14,-39],[-17,-50],[-17,-58],[-24,-58],[-32,-52],[-31,-63],[-22,-73],[-6,-77]].map(q=>h(...q)),n=H.length;c.fillStyle=T;c.beginPath();for(let i=0;i<=n;i++){const q=H[i%n],r=H[(i+1)%n],m=[(q[0]+r[0])/2,(q[1]+r[1])/2];i?c.quadraticCurveTo(...q,...m):c.moveTo(...m)}c.fill();c.fillStyle=N;c.beginPath();c.ellipse(...h(7,-52),12,14,0,0,TAU);c.fill();return}
    // hood with a drooping point, and a mask over the lower half
    z.face((x,y)=>h(x*1.050+2,y-54),1,{back:Q,rim:T,trim:MS?GOLD:0});B(Q,14,[h(-8,-42),h(7,-37),h(20,-44)],28,'m');B(N,1.600,[h(-6,-47),h(7,-43),h(19,-49)],29,'a')};
  if(dg>0&&dg<=1.100){const f=FINE;FINE=false;c.globalAlpha=.34*dg;body(true);c.globalAlpha=1;FINE=f}c.save();c.translate(-dg*34,-Math.sin(dg*PI)*16);body(false);
  // two small stabs, the front knife down and then the back knife forward, with a clear gap between
  const a=z.a,B=B0,s1=at?keys(t,[[0,0],[.16,-.5],[.26,1],[.36,.85],[.52,0]]):0,s2=at?keys(t,[[0,0],[.48,0],[.6,-.6],[.7,1],[.8,.85],[1.050,0]]):0,S=a(11,-26),S2=a(-10,-26);
  if(!dd){const kn=HOLD&&HOLD.kn||[[0,0,held(0,0,.95).sw],[0,0,1.8]],H2=[S2[0]+mix(-13+kn[1][0],45,Math.max(0,s2))+Math.min(0,s2)*18,S2[1]+mix(30+kn[1][1],7,Math.max(0,s2))],tuck=Math.max(0,s2),H=[S[0]-tuck*27+mix(21+kn[0][0],38,Math.max(0,s1))+Math.min(0,s1)*22,S[1]+tuck*17+mix(22+kn[0][1],kn[0][3]?18:6,Math.max(0,s1))+(kn[0][3]?Math.min(0,s1)*40:0)];
    for(const[s,H0]of[[s2,H2],[s1,H]])if(s>.5){c.globalAlpha=(s-.5)*1.600;B(T,9,H0==H&&kn[0][3]?[[H0[0]+13,H0[1]+22],[H0[0]+12,H0[1]-4],[H0[0]+4,H0[1]-26]]:[[H0[0]+44,H0[1]-3],[H0[0]+10,H0[1]-9],[H0[0]-16,H0[1]-8]],72,'t');c.globalAlpha=1}
    upsized(c,H2,()=>knife(B,z.along(H2,mix(kn[1][2]+Math.sin(t*2.6)*.05,1.540,Math.max(0,s2)))));z.limb(S2,elbow(...S2,...H2,24,1),H2,'#6b6296',12,WOOD,36);
    upsized(c,H,()=>knife(B,z.along(H,mix(kn[0][2]+Math.sin(t*2.6)*.05-(kn[0][3]?0:dg*.7),kn[0][3]||1.540,Math.max(0,s1)))));z.limb(S,elbow(...S,...H,23,1),H,'#6b6296',12,WOOD,40)}
  else{for(const s of[-1,1]){const S=a(s*12,-22),H=HOLD&&HOLD.drop?letGo(s>0?a(53,-19):a(-23,4),a(s*26,18),dd):a(s*26,18);z.limb(S,elbow(...S,...H,20,1),H,'#6b6296',12,WOOD,40+s)}}c.restore()},
fx({c,t,at,ab,T,foe}){if(at){HOLD&&HOLD.kn&&HOLD.kn[0][3]?spark(c,70,33,(t-.25)/.2,'#fff6dc',7,18):spark(c,84,-12,(t-.25)/.2,'#fff6dc',7,18);spark(c,86,-15,(t-.69)/.22,T,7,20)}if(!ab)return;const F=inkTeam(!foe).T,u=(t-.24)/.44;
  if(u>0&&u<1){const x=mix(124,-70,u),y=mix(-44,16,u);c.globalAlpha=ss(0,.15,u)*(1-ss(.75,1,u));brush(c,F,15,[[x,y],[x+22,y-8],[x+56,y-18]],3,'t');brush(c,'#ffffff',5,[[x+3,y-1],[x+18,y-6],[x+34,y-11]],4,'t');c.globalAlpha=1}}});
}
usePicks();
