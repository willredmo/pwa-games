// The support class in ink: Herald, Warden, Acolyte, Beacon. The Medic is in ink-units.js.
{const{unit,hand,spark,legs,robe,topple,drop,shape,orb,aura}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',CY='#9fe0ff',PINK='#ff7fae',LV='#b48ad6',LD='#8560b0',LL='#d3b4ea',TE='#3f9a94',TD='#2b6f72',SUN='#ffd98a';
const ring=(z,P,col,wd,s)=>{z.B(N,wd+3,P,s,'a');z.B(col,wd,P,s+1,'a')};
const heart=(x,y,r,an=0)=>{const o=[];for(let i=0;i<20;i++){const e=i/20*TAU,X=Math.sin(e)**3*r,Y=-(13*Math.cos(e)-5*Math.cos(2*e)-2*Math.cos(3*e)-Math.cos(4*e))/16*r;o.push([x+X*Math.cos(an)-Y*Math.sin(an),y+X*Math.sin(an)+Y*Math.cos(an)])}return o};
const plus=(c,x,y,r,col)=>{c.fillStyle=col;c.fillRect(x-r,y-r*.32,r*2,r*.64);c.fillRect(x-r*.32,y-r,r*.64,r*2)};
const note=(c,x,y,s,col)=>{c.save();c.fillStyle=c.strokeStyle=col;c.lineWidth=2.200*s;c.lineCap='round';c.beginPath();c.ellipse(x,y,4*s,3*s,-.4,0,TAU);c.fill();c.beginPath();c.moveTo(x+3.500*s,y-1);c.lineTo(x+3.500*s,y-14*s);c.quadraticCurveTo(x+6*s,y-9*s,x+10*s,y-9*s);c.stroke();c.restore()};

// HERALD: a big soft beret with a feather, a quartered tabard, and a long trumpet with a flag on it.
unit('inkHerald',{gild:{[GOLD]:CR},size:1,wide:42,melt:[1.150,1.050],px:14,prx:70,seed:24,reach:112,tall:112,cols:(T,P,Q)=>[[T,3],[P,2.500],[Q,2.500],[I,2],[GOLD,2],[G,1]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const horn=(B,b,f=0)=>{const F=(d,e)=>{const q=b(d);return[q[0]+e*.12+f*e*.05,q[1]+e]};if(f!==null){shape(z,[F(12,2),F(44,2),F(43+f*.4,33),F(28+f*.3,27),F(13+f*.5,34)],T,B==z.Bm,5);B(GOLD,3,[F(13,6),F(43,6)],28,'a');shape(z,[0,1,2,3,4,5,6,7,8,9].map(i=>{const e=i/10*TAU,r=i%2?2.800:6.500;return F(28+Math.sin(e)*r+f*.2,16-Math.cos(e)*r)}),MS?GP:'#f4ead9',B==z.Bm,0)}
    B(N,9,[b(-4),b(52)],30,'a');B(N,30,[b(75),b(66),b(48)],31,'t');B(MS?GP:GOLD,5.500,[b(-3),b(52)],32,'a');B(MS?GP:GOLD,25,[b(72.500),b(64),b(49)],33,'t');B('#9a5f22',18,[b(74),b(70)],34,'t');B(N,8,[b(-7),b(-3)],35,'r');B(I,5,[b(-6.500),b(-3.500)],36,'r')};
  // the last note falls flat: the trumpet drops, she turns away and faints over it
  const fl=bounce((dd-.5)/.6),u0=clamp((dd-.12)/.42);if(dd)topple(z,fl,1,28,84);z.lean=p.lean*.9+(dd?-.18*ss(0,.3,dd)*(1-ss(.4,.6,dd)):ab?-.1*g:0);const a=z.a,h=(x,y)=>a(x+4,y);
  if(dd)horn(z.Bm,drop(z,u0,[14,-22],[-16,77],.95,1.570+TAU),u0<1?0:null);
  const C1=MS?WH:Q,u=w*.8+lag;B(C1,34,[a(-8,-37),a(-22,0),a(-33+u*.6,38),a(-41+u,69)],2,'c');B(MS?GP:GOLD,4.500,[a(-58+u,63),a(-40+u,74),a(-20+u*.8,72)],3,'a');
  legs(z,{c1:ST2,c2:I});
  // quartered tabard
  B(P,25,[a(-7,-34),a(-9,4),a(-12+w*.2+lag*.2,50)],11,'c');B(T,25,[a(8,-34),a(9,4),a(12+w*.2+lag*.1,50)],12,'c');B(T,19,[a(-9,14),a(-12+w*.2+lag*.2,49)],13,'a');B(P,19,[a(10,14),a(13+w*.2+lag*.1,49)],14,'a');B(GOLD,5,[a(-26+w*.2+lag*.2,49),a(0,55),a(27+w*.2,49)],15,'a');B(GOLD,6,[a(-18,12),a(1,16),a(21,11)],16,'a');
  z.face((x,y)=>h(x+1,y-52),1,{back:G,rim:I});B(GOLD,5.500,[a(-13,-35),a(4,-29),a(19,-35)],29,'m');
  // beret and feather
  const wf=w*.7+lag;B(MS?GP:P,12,[h(-14,-78),h(-31,-94),h(-45+wf*.5,-113),h(-41+wf,-129)],40,'k');B(G,1.600,[h(-15,-79),h(-31,-95),h(-43+wf*.7,-118)],41,'t');
  B(N,43,[h(-35,-83),h(-4,-91),h(33,-77)],42,'d');B(MS?GP:T,37,[h(-33,-83),h(-4,-91),h(31,-77)],43,'d');B(MS?GD:Q,12,[h(-27,-79),h(-6,-79),h(15,-76)],44,'t');B(MS?CR:GOLD,8,[h(-22,-69),h(2,-76),h(26,-70)],45,'a');dab(h(-13,-77),5.500,N);dab(h(-13,-77),3.800,GOLD);
  // trumpet: at rest, thrown forward to blast, held high for Rally
  const up=at?keys(t,[[0,0],[.28,.35],[.42,1],[.75,1],[1.100,0]]):g,toot=at?keys(t,[[0,0],[.4,0],[.46,1],[.72,.7],[.85,0]]):ab?g*(.6+.4*Math.sin(t*16)):0,mouth=h(20,-41),rest=a(12,-5),W=[mix(rest[0],mouth[0],Math.min(1,up)),mix(rest[1],mouth[1],Math.min(1,up))],sw=mix(1.020+Math.sin(t*2.6)*.03,ab?.98:1.480,Math.min(1,up))+z.lean,b=z.along(W,sw);z.toot=toot;
  const S=a(12,-27),S2=a(-10,-27),H=dd?a(26,10):b(31),H2=dd?a(-24,14):b(8);
  z.limb(S2,elbow(...S2,...H2,24,1),H2,P,13,GOLD,46);z.limb(S,elbow(...S,...H,24,1),H,T,13,GOLD,50);
  // the horn and its flag go in front of both arms
  if(!dd){if(MS)aura(z,[b(48),b(72)],'#ffe58a',46);horn(B,b,lag*.5+w+toot*3);if(MS)inkGlint(c,b(70,-8),13,t,0);for(const d of[8,31])for(const e of[-3,2.500])for(const[wd,col]of[[7,N],[4.200,I]])B(col,wd,[b(d+e,-5),b(d+e,.5)],52,'r')}z.bell=b(78)},
fx({c,t,at,ab,T,bell}){if(at)for(let i=0;i<3;i++){const u=(t-.42-i*.08)/.42;if(u<=0||u>=1)continue;c.globalAlpha=1-u;c.strokeStyle=i==1?'#fff6dc':T;c.lineWidth=5*(1-u)+1.500;c.lineCap='round';c.beginPath();c.ellipse(bell[0]-4+u*30,bell[1],7+u*12,14+u*34,0,-1.200,1.200);c.stroke()}
  if(ab)for(let i=0;i<7;i++){const u=(t-.36-i*.1)/.7;if(u<=0||u>=1)continue;const x=bell[0]+4+u*(18+rnd(i)*30),y=bell[1]-u*(20+rnd(i*3)*34)+Math.sin(u*7+i)*5;c.globalAlpha=Math.sin(u*PI);note(c,Math.min(x,112),y,.8+rnd(i)*.5,i%3?GP:T)}c.globalAlpha=1}});

// WARDEN: an old wizard. A tall crooked hat, a long pale scarf hanging where a beard would, a staff with a ward crystal.
unit('inkWarden',{gild:{[GOLD]:CR,[WOOD]:GD},size:1,wide:44,melt:[1.200,1.050],px:0,prx:68,seed:27,reach:165,tall:165,cols:(T,P,Q)=>[[T,4],[Q,3],[I,2.500],[G,1.300],[WOOD,1.200],[CY,1.200]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.4],[.43,1],[.62,.9],[1.100,0]]):0;
  const staff=(B,b,lit)=>{B(N,10,[b(-62),b(-10,1),b(60)],30,'a');B(WOOD,6.500,[b(-61),b(-10,1),b(59)],31,'a');B(WOOD,5,[b(52),b(62,-11),b(76,-10)],32,'t');B(WOOD,5,[b(52),b(62,11),b(76,10)],33,'t');const K=[b(94),b(82,8.500),b(68,6),b(62),b(68,-6),b(82,-8.500)];shape(z,K,lit?CY:'#75648c',B==z.Bm,5);shape(z,[b(94),b(82,-8.500),b(68,-6),b(76,-1)],lit?'#e6f8ff':'#9382aa',B==z.Bm,0)};
  if(MS)for(let i=0;i<2;i++){c.save();c.globalAlpha=(.5-i*.15)*(1-ss(0,.4,dd));c.strokeStyle=CY;c.lineWidth=2.500;c.setLineDash([16,7]);c.lineDashOffset=t*(i?-14:18);c.beginPath();c.arc(-2,-8,62+i*13,0,TAU);c.stroke();c.restore()}
  // the crystal goes dark and the old wizard sinks down inside the robe until only the hat shows
  const k=ss(.35,1.050,dd);z.lean=p.lean*.8+.02+(dd?Math.sin(dd*9)*.05*(1-k):0);z.down=k*66-g*2;const a=z.a,h=(x,y)=>a(x+3,y+k*8);
  if(dd)staff(z.Bm,drop(z,ss(.2,.75,dd),[33,2],[8,77],.04,1.560),dd<.22+.04*Math.sin(dd*60));
  robe(z,Q,T,T,GOLD,{shoe:'#7a4a35',s:1.050});B(Q,3,[a(8,-10),a(12,28),a(15+w*.2,60)],16,'t');
  for(const[x,y,r]of[[-19,28,3],[20,18,2.500],[-10,50,2.200],[24,48,2.800]])dab(a(x+lag*.3,y),r,GOLD);
  B(WOOD,6.500,[a(-17,9),a(1,14),a(20,8)],17,'a');
  // the hat needs no hair under it: a wrap, then the face
  z.face((x,y)=>h(x+1,y-46),1,{back:ST2,rim:G});
  // scarf: wound round, then three long tails to the waist
  for(const[x,l,s]of[[-7,20,18],[14,17,19],[3,33,20]])B(s==19?G:I,15,[h(x*.6+4,-31),a(x+3,-10),a(x+2+w*.5+lag*.5,l)],s,'c');for(const[x,l]of[[-9,20],[1,33],[12,17]])B(G,3,[a(x+w*.5+lag*.5,l-3),a(x+w*.6+lag*.6,l+7)],21+l,'t');B(G,13,[h(-16,-39),h(4,-29),h(22,-38)],24,'m');B(I,11,[h(-15,-34),h(6,-25),h(22,-33)],25,'m');
  // hat
  const d=lag*.6+w*.5;B(N,47,[h(-3,-70),h(-6,-88),h(-15+d*.4,-109),h(-37+d,-125)],40,'t');B(T,42,[h(-3,-69),h(-6,-88),h(-15+d*.4,-108),h(-35+d,-123)],41,'t');B(Q,13,[h(-15,-72),h(-17,-88),h(-23+d*.4,-106)],42,'t');B(N,17,[h(-47,-60),h(-18,-70),h(6,-72),h(48,-61)],43,'m');B(T,13,[h(-45,-60),h(-18,-70),h(6,-72),h(46,-61)],44,'m');B(GOLD,7,[h(-22,-75),h(1,-80),h(24,-74)],45,'a');
  {const m=h(-5,-94);c.save();c.fillStyle=MS?CR:GOLD;c.beginPath();const q=z.R(m);c.arc(q[0],q[1],6.500,.6,5.100);c.arc(q[0]+3,q[1]-1,5,4.700,.9,true);c.fill();c.restore()}
  // staff arm, in front of the hat
  const S=a(12,-24),S2=a(-10,-24),H=[S[0]+mix(23,37,go)+g*5,S[1]+27-go*18-g*22],sw=.05+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.45],[.43,.85],[.62,.8],[1.100,0]]):0)-g*.04,b=z.along(H,sw),H2=a(-20+g*2,8-g*6);
  z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,15,GOLD,46);
  if(!dd){const q=z.R(b(78));orb(c,...q,MS?40:26+g*22+go*12,CY,MS?.6:.35+g*.35+go*.3);staff(B,b,1);if(MS)inkGlint(c,b(84,-3),13,t,0)}
  z.limb(S,elbow(...S,...(dd?a(30,20):H),23,1),dd?a(30,20):H,T,16,GOLD,50);z.tip=b(80)},
fx({c,t,at,ab,T,g,tip}){
  if(at){const u=(t-.42)/.36;if(u>0&&u<1){const x=mix(tip[0],122,u),y=mix(tip[1],-6,u);c.globalAlpha=1-ss(.75,1,u);brush(c,CY,13,[[x,y],[x-16,y-4],[x-40,y-9]],3,'t');orb(c,x,y,16,'#ffffff',.9*(1-u*.5));c.globalAlpha=1}spark(c,tip[0],tip[1],(t-.42)/.3,CY,8,28)}
  // Barrier: a wall of light in front
  if(ab&&g>.05){const s=Math.min(1,g),x=92,ry=74*s,rx=17*s;c.save();const q=c.createLinearGradient(x-rx,0,x+rx,0);q.addColorStop(0,CY+'22');q.addColorStop(1,CY+'aa');c.globalAlpha=s*.8;c.fillStyle=q;c.beginPath();c.ellipse(x,10,rx,ry,0,0,TAU);c.fill();c.globalAlpha=s;c.strokeStyle='#e6f8ff';c.lineWidth=3;c.stroke();c.lineWidth=1.500;c.globalAlpha=s*.6;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(x-rx*.7,10+i*24*s);c.lineTo(x,10+(i+.5)*24*s);c.lineTo(x+rx*.7,10+i*24*s);c.stroke()}c.restore();const v=(t-.4)%.6/.6;c.globalAlpha=(1-v)*s*.7;c.strokeStyle=CY;c.lineWidth=2;c.beginPath();c.ellipse(x,10,rx*(1+v*.5),ry*(1+v*.14),0,0,TAU);c.stroke();c.globalAlpha=1}}});

// THE FIRST ACOLYTE, kept but not used (the Barrel friar in ink-acolytes.js is the one now): a lilac robe with a white stole, a heart-shaped headdress with a long coloured veil, a staff with a heart crystal.
// Lilac and the two-lobed headdress keep her apart from the Medic, who is the white one.
unit('inkAcolyteLilac',{gild:{[LL]:CR,[LV]:GP,[LD]:GD},size:1,wide:42,melt:[1.250,1.050],px:0,prx:62,seed:30,reach:165,tall:200,cols:(T,P,Q)=>[[LV,4],[LD,2.500],[T,2.500],[Q,1.500],[PINK,1.300],[I,1],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.3],[.43,1],[.62,.9],[1.100,0]]):0;
  const staff=(B,b,gem=1)=>{B(N,8,[b(-58),b(66)],30,'a');B(GOLD,4.800,[b(-57),b(65)],31,'a');B(GOLD,4.500,[b(66),b(74,-13),b(88,-13)],32,'t');B(GOLD,4.500,[b(66),b(74,13),b(88,13)],33,'t');if(gem){const q=b(82);shape(z,heart(q[0],q[1],11),PINK,B==z.Bm,5);shape(z,heart(q[0]-3,q[1]-3,4),'#ffd0e2',B==z.Bm,0)}};
  // kneels, bows, and the heart floats up out of the staff and goes out
  const kn=ss(.15,.7,dd);z.lean=p.lean*.8+kn*.24+(ab?-.07*g:0);z.down=kn*34-g*2;const a=z.a,h=(x,y)=>a(x+3+kn*6,y+kn*9);
  if(MS&&dd<.5){const q=h(0,-52);c.globalAlpha=1-dd*2;for(let i=0;i<12;i++){const e=i/12*TAU+t*.15,L=i%2?64:54;c.strokeStyle='#ffe9a8';c.lineWidth=2.400;c.globalAlpha=.45*(1-dd*2);c.beginPath();c.moveTo(q[0]+Math.cos(e)*46,q[1]+Math.sin(e)*46);c.lineTo(q[0]+Math.cos(e)*L,q[1]+Math.sin(e)*L);c.stroke()}c.globalAlpha=1}
  // veil down the back
  B(Q,24,[h(-14,-84),h(-20,-56),a(-22,-26),a(-27+w*.4+lag*.5,8),a(-33+w+lag,42)],2,'c');B(T,19,[h(-12,-86),h(-15,-56),a(-16,-26),a(-20+w*.4+lag*.5,10),a(-24+w+lag*.9,46)],3,'c');
  robe(z,LD,LV,LV,GOLD,{shoe:'#7a4a35',s:.94});
  B(I,9,[a(-3,-30),a(-3,0),a(-6+w*.2+lag*.2,40)],16,'a');B(I,9,[a(12,-30),a(13,0),a(15+w*.2+lag*.1,40)],17,'a');B(GOLD,4,[a(-11+w*.2+lag*.2,35),a(-1+w*.2+lag*.2,36)],18,'a');B(GOLD,4,[a(10+w*.2,36),a(20+w*.2,35)],19,'a');B(GOLD,5,[a(-14,2),a(3,6),a(18,1)],20,'a');
  // the headdress: a padded heart with a gold edge, standing up behind the hood
  const hd=r=>heart(0,0,r).map(q=>h(3+q[0],-88+q[1]));shape(z,hd(28),MS?CR:GOLD,false,5);shape(z,hd(23),LV,false,0);B(LL,5,[h(-14,-90),h(-11,-99),h(-4,-101)],38,'t');B(LL,4,[h(11,-101),h(18,-100),h(21,-95)],39,'t');
  z.face((x,y)=>h(x+1,y-53),1.050,{back:LD,rim:LL});
  B(GOLD,5,[h(-17,-66),h(3,-74),h(22,-65)],41,'m');dab(h(6,-74),5,N);dab(h(6,-74),3.500,PINK);
  if(MS){const C=[];for(let i=0;i<=12;i++){const e=i/12*TAU;C.push(h(3+Math.cos(e)*21,-124+Math.sin(t*2.6)*1.500+Math.sin(e)*5))}aura(z,C,'#ffe58a',16);ring(z,C,GP,4.500,83)}
  const S=a(11,-26),S2=a(-9,-26),H=dd?[mix(a(32,2)[0],36,kn),mix(2,26,kn)]:[S[0]+mix(33,38,go),S[1]+28-go*14-g*16],sw=.04+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.5],[.43,.95],[.62,.9],[1.100,0]]):0),tp=bounce((dd-.75)/.4),b=dd?z.along([36+tp*2,mix(22,78,tp)],mix(.02,-1.560,tp)):z.along(H,sw),H2=mix2(a(-18,8),a(16,-6),g);
  const gx=z.R(b(82));if(!dd){orb(c,...gx,26+g*14+go*12,PINK,.4+g*.25+go*.3);if(MS)orb(c,...gx,40,'#ffb3d0',.5)}
  staff(dd?z.Bm:B,b,dd<.5);if(MS&&!dd)inkGlint(c,b(86,-3),12,t,0);
  z.limb(S2,elbow(...S2,...H2,22,1),H2,LL,14,GOLD,46);if(tp<.3)z.limb(S,elbow(...S,...H,23,1),H,LL,14,GOLD,50);else z.limb(S,elbow(...S,...a(18,2),20,1),a(18,2),LL,14,GOLD,50);z.tip=b(82);z.chest=a(16,-10)},
fx({c,t,at,ab,dd,g,T,tip,chest,B}){
  const hrt=(x,y,r,o)=>{c.globalAlpha=o;c.fillStyle=PINK;c.beginPath();heart(x,y,r).forEach(q=>c.lineTo(...q));c.fill();c.globalAlpha=o*.8;c.fillStyle='#ffe2ee';c.beginPath();heart(x-r*.25,y-r*.25,r*.35).forEach(q=>c.lineTo(...q));c.fill();c.globalAlpha=1};
  if(dd>=.5&&dd<1.700){const u=(dd-.5)/1.200,x=38+Math.sin(u*7)*6,y=-62-u*42,o=1-ss(.55,1,u);orb(c,x,y,24,PINK,.5*o);hrt(x,y,11*(1-u*.3),o)}
  if(at){const u=(t-.42)/.38;if(u>0&&u<1){const x=mix(tip[0],120,u),y=mix(tip[1],-10,u);orb(c,x,y,22,PINK,.6*(1-u));hrt(x,y,11,1-ss(.7,1,u))}spark(c,tip[0],tip[1],(t-.42)/.3,'#ffd0e2',8,26)}
  // Lifebond: a thread of light out of the heart to the one in front
  if(ab&&t>.28&&t<1.350){const o=ss(.28,.42,t)*(1-ss(1.100,1.350,t)),e=ss(.28,.6,t),pt=u=>[mix(chest[0],118,u),chest[1]-Math.sin(u*PI)*34+Math.sin(u*9-t*9)*3];c.save();c.lineCap='round';for(const[l,col,k]of[[9,PINK,.35],[3.500,'#ffe2ee',.95]]){c.globalAlpha=o*k;c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let i=0;i<=24;i++)c.lineTo(...pt(i/24*e));c.stroke()}c.restore();for(let i=0;i<3;i++){const u=(t*1.100+i/3)%1;if(u<e)hrt(...pt(u),6+2*Math.sin(u*PI),o)}orb(c,...chest,30,PINK,.5*o)}}});

// BEACON: a traveller in a deep green hood with a braided cord, carrying a lantern on a crook.
unit('inkBeacon',{gild:{[WOOD]:GP,[GOLD]:CR},size:1,wide:42,melt:[1.150,1.050],px:10,prx:68,seed:33,reach:118,tall:118,cols:(T,P,Q)=>[[TE,3],[TD,2.500],[T,3],[P,1.500],[GOLD,2],[WOOD,1.500]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,go=at?keys(t,[[0,0],[.3,.3],[.43,1],[.62,.9],[1.100,0]]):0,lit=dd?Math.max(0,(1-ss(.1,.6,dd))*(.7+.3*Math.sin(dd*50))):1;
  // the lantern: its own little swing, its own light
  const lamp=(q,an,on,M)=>{const f=(x,y)=>[q[0]+x*Math.cos(an)-y*Math.sin(an),q[1]+x*Math.sin(an)+y*Math.cos(an)],Z=M(f(0,17));if(on>0)orb(c,...Z,(MS?58:40)+g*26+go*14+Math.sin(t*9)*2,SUN,(.65+.2*g)*on);const D=(col,wd,P,s,pr)=>brush(c,col,wd,P.map(M),s,pr);
    D(N,4,[f(0,0),f(0,6)],1,'a');D(N,25,[f(0,5),f(0,30)],2,'r');D(on>.15?'#ffd75a':'#5a4a6a',19,[f(0,8),f(0,27)],3,'r');if(on>.15){D('#fff6dc',7,[f(0,24),f(0,18),f(0,11)],4,'t')}for(const x of[-9.500,0,9.500])D(x?WOOD:N,x?3:1.600,[f(x,8),f(x,28)],5+x,'r');D(WOOD,6,[f(-13,29),f(13,29)],8,'a');D(WOOD,8,[f(-11,7),f(0,3),f(11,7)],9,'m')};
  const fl=bounce((dd-.55)/.6);if(dd)topple(z,fl,1,30,80);z.lean=p.lean*.9+(dd?Math.sin(dd*10)*.1*(1-ss(.4,.6,dd)):-.05*g);z.down=-g*2;const a=z.a,h=(x,y)=>a(x+3,y);
  if(MS&&dd<.5){for(let i=0;i<12;i++){const e=i/12*TAU+t*.12,L=i%2?88:76;c.globalAlpha=.4*(1-dd*2);c.strokeStyle='#ffe58a';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(Math.cos(e)*62,-14+Math.sin(e)*62);c.lineTo(Math.cos(e)*L,-14+Math.sin(e)*L);c.stroke()}c.globalAlpha=1}
  const crook=(B,b)=>{B(N,10,[b(-64),b(44),b(60,3),b(68,13),b(62,25),b(54,27)],30,'a');B(WOOD,6.500,[b(-63),b(44),b(60,3),b(68,13),b(62,25),b(55,27)],31,'a')};
  if(dd){const u=clamp((dd-.1)/.4);crook(z.Bm,drop(z,u,[30,2],[-26,79],.03,-1.560));const v=clamp((dd-.1)/.42),e=clamp((dd-.52)/.6);lamp([mix(57,64,v)+ss(0,1,e)*18,mix(-58,58,v*v)-Math.abs(Math.sin(e*PI*2))*6*(1-e)],v*.5+ss(0,1,e)*1.100,lit,q=>q)}
  // cloak
  B(TD,36,[a(-8,-36),a(-23,0),a(-34+w*.5+lag*.7,36),a(-41+w+lag,68)],2,'c');
  robe(z,Q,T,T,P,{shoe:'#7a4a35',s:.92});B(P,9,[a(4,18),a(6,40),a(8+w*.2,62)],16,'a');B(WOOD,7,[a(-16,6),a(2,11),a(19,5)],17,'a');dab(a(4,9),4.500,N);dab(a(4,9),3.200,GOLD);
  B(TE,16,[a(-14,-37),a(-21,-8),a(-27+w*.4+lag*.5,34)],18,'c');B(TE,24,[a(-18,-33),a(2,-26),a(20,-32)],19,'m');
  z.face((x,y)=>h(x+1,y-53),1.050,{back:TD,rim:TE,trim:GOLD});
  // the braided cord, with a tassel
  for(let i=0;i<5;i++)dab(a(-14+Math.sin(i*1.500)*1.500+w*.15*i,-24+i*9),5.200-i*.35,N);for(let i=0;i<5;i++)dab(a(-14+Math.sin(i*1.500)*1.500+w*.15*i,-24+i*9),3.900-i*.3,i%2?GOLD:'#e8794a');B('#e8794a',7,[a(-14+w*.6,18),a(-15+w*.8+lag*.3,31)],25,'c');
  const S=a(11,-26),S2=a(-9,-26),H=[S[0]+mix(20,34,go)+g*2,S[1]+28-go*16-g*24],sw=.03+Math.sin(t*2.6)*.02+(at?keys(t,[[0,0],[.3,-.4],[.43,.55],[.62,.5],[1.100,0]]):0),b=z.along(H,sw),H2=a(-20,10-g*10);
  z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,13,P,46);
  if(!dd){crook(B,b);const q=b(54,27);lamp(q,-(at?keys(t-.06,[[0,0],[.3,-.4],[.43,1.100],[.62,.2],[.8,-.3],[1.100,0]]):Math.sin(t*2.6+.8)*.08),1,z.R);if(MS)inkGlint(c,[q[0]+5,q[1]+14],14,t,0)}
  z.limb(S,elbow(...S,...(dd?a(26,14):H),23,1),dd?a(26,14):H,T,13,P,50);const q=b(54,27);z.tip=[q[0],q[1]+17]},
fx({c,t,at,ab,T,tip}){
  if(at){const u=(t-.4)/.5;if(u>0&&u<1){c.globalAlpha=(1-u)*.8;const X=tip[0],Y=tip[1],q=c.createLinearGradient(X,0,X+60,0);q.addColorStop(0,'#ffe9a8');q.addColorStop(1,'#ffe9a800');c.fillStyle=q;c.beginPath();c.moveTo(X,Y-4);c.lineTo(X+70,Y-34);c.lineTo(X+70,Y+44);c.lineTo(X,Y+6);c.fill();c.globalAlpha=1}spark(c,...tip,(t-.4)/.34,'#fff6dc',10,36)}
  // Relay: a light comes in from behind, passes through the lantern and leaves bigger
  if(ab){const one=(x,y,r,o)=>{orb(c,x,y,r*2.600,SUN,.7*o);c.globalAlpha=o;c.fillStyle='#fff6dc';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=1},u=(t-.12)/.4,v=(t-.62)/.42;if(u>0&&u<1)one(mix(-116,tip[0],u),mix(-6,tip[1],u)-Math.sin(u*PI)*44,6,ss(0,.2,u));spark(c,...tip,(t-.5)/.34,'#fff6dc',10,38);if(v>0&&v<1)one(mix(tip[0],122,v),mix(tip[1],-8,v)-Math.sin(v*PI)*20,11,1-ss(.8,1,v))}}});
function mix2(a,b,k){return[mix(a[0],b[0],k),mix(a[1],b[1],k)]}
}
