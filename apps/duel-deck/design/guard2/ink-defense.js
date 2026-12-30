// The rest of the defense class in ink, brush C, Soft glow face: Bulwark, Squire, Knight, Sentinel. The Guard is in ink2.js.
{const I='#f4ead9',G='#b9aac4',N=GAP,GOLD='#ecb64f',WOOD='#b5734c',POT='#63dba6',ST2='#9382aa';DK[ST2]='#5d4d78';
// z: everything a unit needs to draw one frame. a() leans and crouches the body, B() is the brush, dab() a round dot.
function unit(id,o){for(const M of o.gild?['','M']:[''])GUARDS.push({id:id+M,draw(c,anim,t,foe){
  inkStart(c,'C');if(M)SWAP=o.gild;const{T,P,Q}=inkTeam(foe),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const step=u=>{const v=pose(anim,u);if(o.move&&anim=='attack')o.move(v,clamp(u,0,L));return v},p=step(t),q=step(t-.09),at=anim=='attack',ab=anim=='guard',dd=anim=='death'?t:0,[m0,m1]=o.melt,mm=clamp((dd-m0)/m1),sd=Math.floor(t*6)%4*31,g=ab?keys(t,[[0,0],[.25,1.1],[.38,1],[1.05,1],[1.5,0]]):0;
  const lag=(q.dx-p.dx)*1.2-(q.lean-p.lean)*50,w=Math.sin(t*2.6)*4,real=c;
  real.save();real.translate(0,85*(1-o.size));real.scale(o.size,o.size);
  c.fillStyle=`rgba(8,4,20,${.32*(1-mm)})`;c.beginPath();c.ellipse(p.dx*.6,85,o.wide,6,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,o.px,o.prx,ss(m0-.2,2.000,dd),mm,ss(1.500,2.950,dd),t,o.cols(T,P,Q),T,o.seed,ss(2.400,2.850,dd));
  if(mm)c=meltStart(real);c.save();c.translate(p.dx,0);
  const z={c,M,t,p,at,ab,g,dd,T,P,Q,w,lag,foe,R:v=>v,down:0,lean:p.lean,anim};
  z.a=(x,y)=>[x+(60-y)*Math.sin(z.lean)*.8,y+(p.y+z.down)*clamp((80-y)/70)];
  z.B=(col,wd,pts,s,pr)=>brush(c,col,wd,pts.map(z.R),s+sd,pr);z.Bm=(col,wd,pts,s,pr)=>brush(c,col,wd,pts,s+sd,pr);
  z.dab=(v,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(...z.R(v),r,0,TAU);c.fill()};
  z.face=(F,s,hood)=>inkDark(c,z.Bm,(x,y)=>z.R(F(x,y)),s,{V:'5',T,shut:dd>.12||anim=='idle'&&t%3.1>2.98,fierce:at||ab?1:0,hood,t,lag});
  // an arm in one stroke with a dark gap round it, a cuff and a hand
  z.limb=(S,E,H,col,wd,cuff,s)=>{const L=[S,[mix(S[0],E[0],.72),mix(S[1],E[1],.72)],E,[mix(E[0],H[0],.28),mix(E[1],H[1],.28)],[mix(E[0],H[0],.86),mix(E[1],H[1],.86)]];
    z.B(N,wd+4,L,s,'a');z.B(col,wd,L,s+1,'a');const x=mix(E[0],H[0],.8),y=mix(E[1],H[1],.8),d=Math.hypot(H[0]-E[0],H[1]-E[1])||1,nx=-(H[1]-E[1])/d*wd*.5,ny=(H[0]-E[0])/d*wd*.5;z.B(cuff,4.5,[[x+nx,y+ny],[x,y],[x-nx,y-ny]],s+2,'m');z.dab(H,7,N);z.dab(H,5.300,I)};
  // points along a weapon held at H and turned to angle sw (0 is straight up)
  z.along=(H,sw)=>(d,e=0)=>[H[0]+Math.sin(sw)*d+Math.cos(sw)*e,H[1]-Math.cos(sw)*d+Math.sin(sw)*e];
  // the coloured trail behind a swing
  z.trail=(tip,t0,t1,wd)=>{if(!at||t<t0+.02||t>t1+.28)return;const A=[],e=Math.min(t,t1),s0=t0+Math.max(0,t-t1)*.25;for(let i=0;i<=8;i++)A.push(tip(mix(s0,e,i/8)));c.globalAlpha=.9*(1-ss(t1+.04,t1+.28,t));z.B(T,15,A.reverse(),2,'k');c.globalAlpha=1};
  o.draw(z);c.restore();
  if(mm){meltEnd(real,mm,M&&o.tall||o.reach,o.px,o.prx);inkDrips(real,o.px,o.prx,mm,t,[P,T,I],83-o.reach*.6)}
  if(o.fx){real.save();real.translate(p.dx,0);z.c=real;o.fx(z);real.restore()}
  real.restore()}})}
const swing=(k,t)=>({ph:keys(t,k.ph),len:keys(t,k.len),sw:keys(t,k.sw)}),hand=(S,m)=>[S[0]+Math.sin(m.ph)*m.len,S[1]+Math.cos(m.ph)*m.len];
// a blow from the other side: a streak of their colour that arrives at x,y when u reaches 1
const blow=(c,x,y,u,col)=>{if(u<=0||u>=1)return;const X=mix(128,x,u*u),Y=mix(y-34,y,u);c.globalAlpha=ss(0,.2,u);brush(c,col,13,[[X,Y],[X+16,Y-9],[X+38,Y-20]],3,'t');c.globalAlpha=1};
const spark=(c,x,y,u,col,n=8,R=30)=>{if(u<=0||u>=1)return;c.globalAlpha=1-u*u;c.strokeStyle=col;c.lineCap='round';for(let i=0;i<n;i++){const an=i/n*TAU+.3,r=R*(.35+.65*u)*(.7+.5*rnd(i*3));c.lineWidth=3.200*(1-u);c.beginPath();c.moveTo(x+Math.cos(an)*r*.55,y+Math.sin(an)*r*.55);c.lineTo(x+Math.cos(an)*r,y+Math.sin(an)*r);c.stroke()}c.globalAlpha=1};

// BULWARK: the widest of them. A flat-topped great helm, a tower shield as tall as the body, a war hammer.
const BH={ph:[[0,-5.1],[.34,-2.700],[.46,-4.850],[.66,-4.950],[1.100,-5.1]],len:[[0,33],[.34,38],[.46,45],[.66,45],[1.100,33]],sw:[[0,.75],[.34,-1.200],[.46,2.150],[.66,2.250],[1.100,.75]]};
unit('inkBulwark',{gild:GILD,size:1,wide:54,melt:[1.150,1.000],px:4,prx:76,seed:4,reach:136,tall:150,cols:(T,P,Q)=>[[I,3.500],[T,3],[G,2.500],[Q,1.800],[GOLD,1],[WOOD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  // Fortify: braces, then swells a size bigger
  if(ab){const s=1+keys(t,[[0,0],[.22,-.05],[.46,.1],[1.100,.09],[1.500,0]]);c.translate(0,83);c.scale(s,s);c.translate(0,-83)}
  // falls flat on its face, all in one piece, on top of its own shield
  const fl=bounce((dd-.42)/.62),an=fl*1.500,cr=Math.cos(an),sr=Math.sin(an);if(dd)z.R=([x,y])=>[x*cr-(y-83)*sr-fl*74,83-fl*(HOLD&&HOLD.back?33:56)+x*sr+(y-83)*cr];
  z.lean=p.lean*.7+(dd?-.1*ss(0,.25,dd)*(1-ss(.35,.5,dd)):0);z.down=p.cr*5+(HOLD&&HOLD.ground&&!at&&!ab&&!dd?1.300*(1-Math.cos(t*TAU/2.400)):0);const a=z.a,h=(x,y)=>a(x+2,y);
  const hammer=(B,b)=>{if(MS)inkAura(c,[[54,-15],[54,15]].map(q=>B==z.B?z.R(b(...q)):b(...q)),'#ffe58a',46);B(N,10,[b(-18),b(48)],30,'a');B(WOOD,6,[b(-16),b(48)],31,'a');B(N,31,[b(54,-19),b(54,19)],32,'r');B(G,26,[b(54,-17),b(54,17)],33,'r');B(GOLD,7,[b(42),b(66)],34,'a');B(I,7,[b(43,-16),b(65,-16)],35,'a');if(MS&&!dd){inkGlint(c,b(64,14),12,t,0);inkGlint(c,b(46,-14),8,t,2.300)}};
  // it slips out of the hand first and lands behind
  if(dd){const u=clamp(dd/.42);const gd=HOLD&&HOLD.ground;hammer(z.Bm,z.along([mix(gd?15:12,36,u),mix(gd?13.5:-16,74,u*u)-(u<1?0:Math.sin(clamp((dd-.42)/.18)*PI)*5)],mix(gd?PI:.75,1.600,u)))}
  // Fortress: a heavy war cloak
  if(MS){const u=w*.8+lag*.8;B(Q,36,[a(-12,-38),a(-30,0),a(-42+u*.5,36),a(-50+u,66)],50,'c');B(T,20,[a(-12,-38),a(-24,0),a(-33+u*.5,36),a(-38+u,66)],51,'c');B(GOLD,5.500,[a(-73+u,58),a(-50+u,69),a(-26+u*.6,68)],52,'a')}
  const shield=()=>{
  // tower shield
  const bk=HOLD&&HOLD.back,sx=(bk?-23:35)+p.sh*7,sy=(bk?4:26)-p.sh*2-(at?6*ss(.1,.3,t)*(1-ss(.4,.5,t)):0),S=(x,y)=>a(sx+x,sy+y);
  B(N,58,[S(0,-54),S(0,53)],23,'r');B(I,53,[S(0,-51),S(0,50)],24,'r');B(T,42,[S(0,-45),S(0,44)],25,'r');B(GOLD,4,[S(0,-45),S(0,44)],26,'a');B(GOLD,4,[S(-19,0),S(19,0)],27,'a');dab(S(0,0),10.500,N);dab(S(0,0),8.500,I);dab(S(0,0),4,GOLD);
  };if(HOLD&&HOLD.back)shield();
  B(ST2,17,[a(-13,42),[-17,80]],5,'a');B(G,18,[a(14,42),[16,80]],6,'a');B(ST2,12,[[-27,78],[-16,78],[0,83]],7,'t');B(G,12,[[6,78],[18,78],[35,83]],8,'t');
  // plate and mail, in broad bands
  B(Q,34,[a(-16,-34),a(-20,6),a(-25+w*.2+lag*.2,52)],9,'c');B(I,42,[a(3,-34),a(3,8),a(2+w*.1,54)],10,'c');
  B(G,3,[a(-16,0),a(4,4),a(24,0)],11,'m');B(G,3,[a(-17,18),a(4,22),a(26,18)],12,'m');B(T,10,[a(-42+w*.2+lag*.2,48),a(-4,54),a(28,49)],13,'a');B(GOLD,5,[a(-26,33),a(2,37),a(27,33)],14,'a');
  // great helm
  B(G,15,[h(-19,-74),h(-20,-52),h(-21,-32)],15,'a');B(N,34,[h(6,-62),h(6,-32)],16,'r');B(G,11,[h(-20,-33),h(2,-28),h(24,-33)],17,'m');
  z.face((x,y)=>h(x*.95+2,y-48),1);
  B(I,9,[h(24,-66),h(24,-36)],18,'a');B(I,50,[h(1,-94),h(1,-68)],19,'r');B(G,14,[h(-17,-94),h(-17,-70)],21,'r');B(G,8,[h(-28,-95),h(1,-97),h(30,-95)],20,'r');B(N,2,[h(6,-90),h(6,-74)],40,'a');
  B(T,11,[h(-29,-67),h(0,-70),h(31,-66)],22,'a');for(const x of[-20,-7,7,20])dab(h(x,-69),1.900,GOLD);
  if(!(HOLD&&HOLD.back))shield();
  // hammer arm
  const M=u=>at?swing(heldKeys(BH,1),u):{ph:(dd?mix(1.183+(HOLD?HOLD.dph:0),-.2,ss(.05,.4,dd)):held(-5.1,0,0).ph)+Math.sin(t*2.6)*.03,len:held(0,33,0).len+9*ss(.05,.4,dd),sw:held(0,0,.75,1).sw+.15*g+Math.sin(t*2.6)*.03},SH=a(-19,-28),m=M(t),h0=hand(SH,m),gk=!(HOLD&&HOLD.ground)?0:at?1-ss(0,.12,t)+ss(.98,1.100,t):dd?1-ss(.02,.25,dd):1,H=[mix(h0[0],15,gk),mix(h0[1],13.5,gk)],sw=mix(m.sw+z.lean,PI,gk),b=z.along(H,sw);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(54)},.33,.46);
  if(!dd)upsized(c,H,()=>hammer(B,b));z.tip=b(58);
  if(HOLD&&HOLD.off){const S2=a(25,-25),G2=letGo(offAt(S2,b,slide(at,t)),a(31,13),dd);
    // resting on the hammer the elbow points out to the side; in a swing it straightens
    z.limb(S2,elbow(...S2,...G2,mix(offLen(S2,G2,25),21.5,gk),mix(1,-1,gk)),G2,G,14,T,90);B(G,20,[[S2[0]-7,S2[1]-4],[S2[0]+1,S2[1]-4],[S2[0]+8,S2[1]+3]],93,'d')}
  z.limb(SH,elbow(...SH,...H,23,1),H,I,15,T,36);B(G,24,[[SH[0]-9,SH[1]-7],[SH[0]+1,SH[1]-4],[SH[0]+10,SH[1]+3]],39,'d');if(MS)for(const[x,y,X,Y]of[[-9,-4,-20,-10],[-4,-9,-11,-22],[5,-9,5,-22]]){B(N,9.500,[[SH[0]+x,SH[1]+y],[SH[0]+X*1.080,SH[1]+Y*1.080]],53,'t');B(GP,7,[[SH[0]+x,SH[1]+y],[SH[0]+X,SH[1]+Y]],54,'t')}},
fx({c,t,at,ab,T,tip}){
  if(at)spark(c,tip[0]+6,tip[1]+8,(t-.44)/.36,T,10,38);
  if(ab)for(let i=0;i<7;i++){const u=(t-.35-i*.07)/.75;if(u<=0||u>=1)continue;const x=-48+i*17+Math.sin(i*4)*5,y=66-u*(110+rnd(i)*40),r=(i%2?5:7)*Math.sin(u*PI);c.fillStyle=i%3?POT:'#e3fff3';c.fillRect(x-r,y-r*.32,r*2,r*.64);c.fillRect(x-r*.32,y-r,r*.64,r*2)}}});

// SQUIRE: small and eager. A kettle hat too big for the head, a leather cowl, a quilted coat, a wooden sword and buckler.
const SQ={ph:[[0,-5.13],[.22,-2.300],[.36,-4.700],[.5,-4.950],[1.100,-5.13]],len:[[0,27],[.22,32],[.36,38],[.5,37],[1.100,27]],sw:[[0,.9],[.22,-1.600],[.36,1.500],[.5,1.900],[1.100,.9]]};
unit('inkSquire',{size:.84,wide:36,melt:[1.000,1.150],px:8,prx:56,seed:6,reach:150,cols:(T,P,Q)=>[[T,3.200],[WOOD,3],[I,2.200],[G,2.200],[Q,1.500],[GOLD,.6]],
draw(z){const{c,t,p,T,Q,dd,at,ab,g,w,lag,B,dab}=z;
  c.translate(0,-(at?14*Math.sin(PI*clamp((t-.12)/.34)):ab?5*g:0));
  // dizzy, then sits down hard and the hat drops over the face
  const sit=bounce((dd-.28)/.42),hat=ss(.62,.86,dd);z.lean=p.lean+(dd?Math.sin(dd*17)*.13*(1-ss(.25,.5,dd))-.06*sit:0);z.down=sit*31;const a=z.a,h=(x,y)=>a(x+3,y),hop=at?Math.sin(PI*clamp((t-.12)/.34)):0;
  const f1=[mix(-13,20,sit)-hop*8,79],f2=[mix(13,40,sit)+hop*4,79];
  B(G,9,[a(-7,42),[mix(-12,14,sit),mix(60,70,sit)],f1],5,'a');B(I,10,[a(7,42),[mix(12,28,sit),mix(60,68,sit)],f2],6,'a');B(WOOD,11,[[f1[0]-2,66],f1],7,'a');B(WOOD,11,[[f2[0]-2,66],f2],8,'a');B(WOOD,9,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(WOOD,9,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+16,83]],10,'t');
  const shield=()=>{
  // buckler
  const bx=28+p.sh*9-sit*4,by=4+z.down*.55-p.sh*4,D=(x,y)=>a(bx+x,by-z.down*.7+y);B(N,43,[D(1,-20),D(-1,20)],25,'d');B(WOOD,38,[D(1,-18),D(-1,18)],26,'d');const C=[];for(let i=0;i<=9;i++){const e=-2+i/9*TAU*.96;C.push(D(Math.cos(e)*15,Math.sin(e)*17))}B(GOLD,3.500,C,27,'o');dab(D(0,0),6.500,N);dab(D(0,0),5,I);
  };if(HOLD&&HOLD.back)slung(c,shield,-46,-8);
  // quilted coat
  B(Q,22,[a(-9,-28),a(-13,6),a(-18+w*.3+lag*.3,43)],11,'c');B(T,28,[a(4,-29),a(3,8),a(3+w*.2+lag*.1,45)],12,'c');
  for(const[x,y]of[[-3,-10],[8,-10],[-4,28],[9,28]])B(Q,2,[a(x,y),a(x-.5+w*.05,y+13)],13,'a');B(Q,2,[a(-10,-6),a(3,-3),a(16,-6)],14,'a');
  B(WOOD,7,[a(-19,13),a(2,17),a(20,12)],15,'a');B(GOLD,7,[a(4,16),a(11,15)],16,'a');
  z.face((x,y)=>h(x+1,y-47),1,{back:ST2,rim:G});
  // kettle hat
  const K=(x,y)=>{const r=hat*.16+(at?-.1*hop:0),X=x,Y=y+68;return h(X*Math.cos(r)-Y*Math.sin(r)+hat*3,-68+hat*15-hop*5+X*Math.sin(r)+Y*Math.cos(r))};
  B(G,9,[K(-30,-55),K(0,-61),K(30,-55)],20,'m');B(I,44,[K(0,-97),K(0,-57)],21,'d');B(G,13,[K(-9,-94),K(-17,-80),K(-15,-68)],22,'m');B(G,3,[K(3,-95),K(6,-82),K(5,-69)],19,'a');B(I,10,[K(-35,-57),K(-18,-66),K(0,-68),K(18,-66),K(35,-57)],24,'m');for(const x of[-14,0,14])dab(K(x,-68+Math.abs(x)*.08),1.700,GOLD);
  if(!(HOLD&&HOLD.back))shield();
  // wooden sword. Pass the torch: held up high, it catches light
  const kw=ss(.1,.5,dd)**1.500,M=u=>at?swing(heldKeys(SQ),u):{ph:mix(held(-5.13,0,0).ph,-2.9,g)+Math.sin(t*2.6)*.03,len:mix(held(0,27,0).len,37,g),sw:mix(held(0,0,.9).sw,-.05,g)+Math.sin(t*2.6)*.05},SH=a(-10,-24),m=M(t),h0=hand(SH,m),H=[mix(h0[0],SH[0]-14,kw),mix(h0[1],SH[1]+30,kw)],W=[mix(H[0],-36,kw),mix(H[1],80,kw*kw)],sw=mix(m.sw+z.lean,1.560,kw),b=z.along(W,sw);
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(48)},.21,.36);
  upsized(c,W,()=>{B(N,12,[b(2),b(28),b(60)],30,'b');B(WOOD,8.500,[b(3),b(28),b(57)],31,'b');B(I,1.600,[b(14),b(44)],32,'t');B(WOOD,5,[b(-11),b(3)],33,'a')});
  if(HOLD&&HOLD.off&&!dd){const S2=a(12,-23),G2=offAt(S2,b,slide(at,t));z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,21),1),G2,Q,12,WOOD,90)}
  z.limb(SH,elbow(...SH,...H,20,1),H,T,12.500,WOOD,34);B(I,5.500,[b(8,-10),b(8,10)],37,'a');z.tip=b(54)},
fx({c,t,ab,T,tip}){if(!ab)return;const lit=ss(.24,.4,t),u=ss(.62,1.050,t),out=1-ss(1.050,1.300,t);if(!lit||!out)return;
  const flame=(x,y,s)=>{const f=1+.12*Math.sin(t*31),q=c.createRadialGradient(x,y,1,x,y,30*s);q.addColorStop(0,'rgba(255,205,96,.75)');q.addColorStop(1,'rgba(255,205,96,0)');c.fillStyle=q;c.fillRect(x-32*s,y-32*s,64*s,64*s);
    for(const[k,col]of[[1,'#ff8a3c'],[.66,GOLD],[.36,'#fff6dc']]){const r=11*s*k;c.fillStyle=col;c.beginPath();c.moveTo(x,y-r*2.300*f);c.bezierCurveTo(x+r*1.500,y-r*.6,x+r,y+r,x,y+r);c.bezierCurveTo(x-r,y+r,x-r*1.500,y-r*.6,x,y-r*2.300*f);c.fill()}};
  c.globalAlpha=out;const x=mix(tip[0],-96,u),y=mix(tip[1]-5,-8,u)-Math.sin(u*PI)*22;for(let i=1;i<5&&u>0&&u<1;i++){const v=Math.max(0,u-i*.07);c.globalAlpha=out*(.5-i*.1);c.fillStyle=GOLD;c.beginPath();c.arc(mix(tip[0],-96,v),mix(tip[1]-5,-8,v)-Math.sin(v*PI)*22,5-i*.7,0,TAU);c.fill()}c.globalAlpha=out;flame(x,y,lit*(1+.25*u));c.globalAlpha=1}});

// KNIGHT: the Squire grown up. A round helm with its visor raised, a tall plume, a full cape, gold trim, a kite shield and a long sword.
const KN={ph:[[0,1.150],[.32,-.95],[.46,1.750],[.64,2.050],[1.100,1.150]],len:[[0,31],[.32,40],[.46,44],[.64,42],[1.100,31]],sw:[[0,.95],[.32,-2.350],[.46,-5.050],[.64,-5.600],[1.100,-5.333]]};
unit('inkKnight',{gild:GILD,size:1,wide:46,melt:[1.050,1.100],px:2,prx:66,seed:2,reach:165,tall:185,cols:(T,P,Q)=>[[T,3],[I,3],[Q,2.200],[P,1.800],[G,1.500],[GOLD,1.300]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,g,w,lag,B,dab}=z;
  // kneels behind the planted sword and bows
  const kn=ss(.2,.68,dd);z.lean=p.lean+kn*.12;z.down=p.cr*6+kn*29;const a=z.a,h=(x,y)=>a(x+4+kn*5,y+kn*6);
  B(Q,34,[a(-6,-38),a(-24+lag*.2,0),a(-39+w*.7+lag*.7,40),a(-50+w*1.300+lag*1.200,72)],3,'c');B(T,26,[a(-4,-38),a(-16+lag*.2,0),a(-25+w*.7+lag*.6,38),a(-30+w*1.200+lag,71)],4,'c');
  if(MS)B(GP,5.500,[a(-69+w*1.300+lag*1.200,62),a(-48+w*1.300+lag*1.200,75),a(-18+w*1.100+lag,73)],52,'a');
  const shield=()=>{const sx=31+p.sh*10-kn*27,sy=(p.sh*-6)+kn*18,S=(x,y)=>a(sx+x,sy+y);B(N,50,[S(0,-32),S(0,4),S(0,42)],25,'b');B(GOLD,45,[S(0,-29.500),S(0,4),S(0,39)],26,'b');B(I,37,[S(0,-26),S(0,4),S(0,33)],27,'b');B(T,8,[S(0,-24),S(0,24)],28,'a');B(T,8,[S(-15,-8),S(15,-8)],29,'a')};
  if(HOLD&&HOLD.back)slung(c,shield,-60,-6);
  // plated legs
  const k1=[mix(-13,-14,kn),mix(54,78,kn)],f1=[mix(-19,-40,kn)-p.r*4,79],k2=[mix(14,30,kn),mix(54,52,kn)],f2=[mix(17,27,kn)+p.r*6,79];
  B(ST2,12,[a(-7,30),k1,f1],5,'a');B(I,13,[a(8,30),k2,f2],6,'a');dab(k2,6,N);dab(k2,4.600,GOLD);B(G,11,[[f1[0]-7,78],[f1[0]+3,78],[f1[0]+17,83]],7,'t');B(I,11,[[f2[0]-7,78],[f2[0]+3,78],[f2[0]+20,83]],8,'t');
  // breastplate over a pale tabard
  B(P,29,[a(1,2),a(0,24),a(-1+w*.3+lag*.2,51)],9,'c');B(T,4,[a(5,10),a(5+w*.2,46)],10,'a');B(GOLD,4.500,[a(-17+w*.3+lag*.2,48),a(0+w*.3,53),a(15+w*.3+lag*.2,49)],11,'a');
  B(G,20,[a(-9,-36),a(-9,8)],12,'a');B(I,27,[a(5,-37),a(5,8)],13,'a');B(GOLD,5.500,[a(-20,6),a(2,11),a(20,5)],14,'a');B(GOLD,5,[a(-13,-39),a(3,-34),a(17,-39)],15,'m');
  // helm: plume, dome, dark opening, raised visor
  if(!MS)B(T,14,[h(-1,-94),h(-10,-110+lag*.1),[h(-33,-107)[0]+lag*.6,h(0,-106)[1]],[h(-47,-84)[0]+lag+w*.6,h(0,-82)[1]],[h(-46,-62)[0]+lag*1.300+w,h(0,-60)[1]]],16,'s');
  B(I,50,[h(0,-98),h(0,-34)],17,'d');B(G,17,[h(-10,-95),h(-19,-70),h(-12,-40)],18,'m');B(N,25,[h(-6,-54),h(8,-53),h(25,-54)],19,'m');
  z.face((x,y)=>h(x*.95+6,y-54),.95);
  B(I,11,[h(-14,-39),h(6,-34),h(24,-42)],20,'m');B(G,15,[h(-13,-73),h(8,-78),h(31,-69)],21,'m');B(I,8,[h(-14,-69),h(8,-73),h(32,-65)],22,'m');B(N,2,[h(4,-77),h(25,-73)],23,'m');B(GOLD,4,[h(0,-98),h(3,-86),h(5,-79)],24,'t');dab(h(-13,-68),3.300,MS?CR:GOLD);
  if(MS){const cr=(col,e,s)=>{B(col,13+e,[h(-21,-86),h(3,-91),h(27,-83)],s,'a');for(const[x,y,X,Y]of[[-19,-88,-24,-107],[-7,-90,-9,-109],[5,-91,6,-114],[16,-88,20,-108],[25,-85,32,-102]])B(col,10+e,[h(x,y),h(X+(X-x)*e*.06,Y-e*.7)],s+1,'t')};cr(N,4,55);cr(GP,0,57);dab(h(-14,-88),2.800,'#d8433a');dab(h(4,-90),3.400,T);dab(h(20,-86),2.800,'#d8433a');inkGlint(c,h(6,-112),9,t,1)}
  // sword
  const M=u=>at?swing(heldKeys(KN),u):{ph:held(1.150,0,0).ph-.1*g+Math.sin(t*2.6)*.03,len:held(0,31,0).len,sw:held(0,0,.95).sw+.2*g+Math.sin(t*2.6)*.04},SH=a(-12,-30),m=M(t),h0=hand(SH,m),H=[mix(h0[0],37,kn),mix(h0[1],3,kn)-Math.sin(kn*PI)*16],sw=mix(m.sw+z.lean,PI,kn),b=z.along(H,sw);
  const under=!at||HOLD&&t>.4;if(under&&!(HOLD&&HOLD.back))shield();
  z.trail(u=>{const n=M(u);return z.along(hand(SH,n),n.sw)(66)},.32,.46);
  if(MS)inkAura(c,[b(10),b(80)],'#ffe58a',26);upsized(c,H,()=>{B(N,14,[b(4),b(32),b(60),b(87)],30,'b');B(BLADE,9.500,[b(6),b(32),b(58),b(83)],31,'b')});if(MS){inkGlint(c,b(70),13,t,0);inkGlint(c,b(36),8,t,2.200)}B(G,2,[b(14),b(36),b(64)],32,'t');B(GOLD,5.500,[b(-14),b(6)],33,'a');dab(b(-15),4,T);
  if(!under&&!(HOLD&&HOLD.back))shield();
  if(HOLD&&HOLD.off&&!dd){const S2=a(13,-29),G2=offAt(S2,b,slide(at,t));z.limb(S2,elbow(...S2,...G2,offLen(S2,G2,24),1),G2,G,13,GOLD,90)}
  z.limb(SH,elbow(...SH,...H,24,1),H,I,14,GOLD,34);B(G,20,[[SH[0]-8,SH[1]-5],[SH[0]+1,SH[1]-3],[SH[0]+8,SH[1]+4]],37,'d');B(GOLD,6.500,[b(9,-14),b(8),b(9,14)],38,'m')},
fx({c,t,ab,foe}){if(!ab)return;const F=inkTeam(!foe).T,u=(t-.42)/.5;
  // Armour: a blow lands and only part of it gets through
  blow(c,62,-14,(t-.16)/.26,F);spark(c,62,-14,(t-.4)/.35,F);
  if(u>0&&u<1){c.lineCap='round';for(let i=0;i<3;i++){c.globalAlpha=(1-u)*(1-i*.25);c.strokeStyle=i?GOLD:'#fff6dc';c.lineWidth=5-i*1.300;c.beginPath();c.ellipse(24,8,44+i*9+u*8,66+i*8+u*8,0,-1.050,.95);c.stroke()}
    for(let i=0;i<5;i++){c.globalAlpha=1-u;c.fillStyle=F;c.beginPath();c.arc(64+u*(16+rnd(i)*26),-14+(i-2)*15*u+44*u*u,3.400*(1-u*.5),0,TAU);c.fill()}c.globalAlpha=1}}});

// SENTINEL: a walking watchtower. Battlements for a helm, brick armour and a spiked mirror for a shield.
unit('inkSentinel',{gild:{[G]:I,[ST2]:GD,[I]:GP,[GOLD]:GP},size:1,wide:50,melt:[1.100,1.050],px:4,prx:72,seed:9,
  // rocks back behind the shield, then throws its whole weight in
  move(p,t){p.dx=keys(t,[[0,0],[.3,-11],[.43,20],[.62,17],[1.100,0]]);p.lean=keys(t,[[0,0],[.3,-.2],[.43,.3],[.62,.26],[1.100,0]]);p.r=keys(t,[[0,0],[.3,.8],[.43,-1.800],[.62,-1.600],[1.100,0]])},
  reach:176,tall:232,cols:(T,P,Q)=>[[G,4],[ST2,3],[T,1.800],[I,1.800],[P,1.300],[GOLD,.9]],
draw(z){const{c,M:MS,t,p,T,P,dd,at,g,w,B,dab}=z;
  z.lean=p.lean*.6+(dd?Math.sin(dd*30)*.02*(1-ss(.7,.95,dd)):0);z.down=p.cr*4+ss(.5,1,dd)*8;const a=z.a,h=(x,y)=>a(x+1,y);
  if(at){const u=(t-.34)/.4;if(u>0&&u<1){c.globalAlpha=(1-u)*.9;for(const[y,l]of[[-58,26],[-26,44],[12,34],[46,22]])B(T,8,[[-18,y],[-50-l*.5-u*12,y],[-56-l-u*16,y]],y+70,'t');c.globalAlpha=1}}
  B(ST2,19,[a(-14,40),[-16,80]],5,'a');B(G,20,[a(14,40),[17,80]],6,'a');B(ST2,12,[[-28,78],[-16,78],[0,83]],7,'t');B(G,12,[[4,78],[18,78],[37,83]],8,'t');
  // the back arm, a fist of stone
  const S1=a(-22,-24),H1=a(-34+p.r*5,14-p.r*4);z.limb(S1,elbow(...S1,...H1,21,1),H1,ST2,15,T,9);
  // brick body: one block of wash, then mortar lines, a few lighter bricks
  B(ST2,28,[a(-15,-37),a(-17,48)],12,'r');B(G,41,[a(6,-37),a(6,48)],13,'r');
  for(const[x,y,wd]of[[-2,-28,17],[15,7,18],[-6,24,16]])B(I,12.500,[a(x-wd/2,y),a(x+wd/2,y)],14+x,'a');
  for(const y of[-19,-1,16,33])B(N,2,[a(-29,y),a(0,y+1),a(26,y)],17+y,'a');[[-37,[-14,8]],[-19,[-4,16]],[-1,[-17,5]],[16,[-7,16]]].forEach(([y,X])=>X.forEach(x=>B(N,2,[a(x,y+1),a(x,y+17)],x+40,'a')));
  B(T,11,[a(-31,42),a(0,46),a(28,42)],20,'a');for(const x of[-20,-4,12])dab(a(x,44),2,GOLD);
  // turret helm
  B(ST2,24,[h(-13,-82),h(-13,-34)],21,'r');B(G,34,[h(9,-82),h(9,-34)],22,'r');B(N,2,[h(-25,-50),h(-6,-49)],23,'a');B(N,2,[h(-25,-66),h(-4,-66)],24,'a');B(N,2,[h(-14,-65),h(-14,-51)],25,'a');
  B(N,27,[h(11,-68),h(11,-56),h(11,-38)],26,'m');B(N,25,[h(11,-52),h(11,-37)],27,'a');z.face((x,y)=>h(x*.9+8,y-52),.95);
  B(T,8,[h(-27,-74),h(0,-76),h(28,-74)],28,'a');B(I,10,[h(-31,-84),h(0,-85),h(32,-84)],29,'a');
  // Citadel: a banner over the tower
  if(MS){const u=ss(.1,.6,dd),f=Math.sin(t*4)*2.500,q=(x,y)=>h(x+(y+85)*-.5*u,y+16*u);B(N,6.500,[q(-15,-84),q(-15,-137)],70,'a');B(GOLD,3.500,[q(-15,-84),q(-15,-136)],71,'a');B(N,23,[q(-14,-125),q(4,-125+f),q(28,-123-f)],72,'r');B(T,19,[q(-13,-125),q(4,-125+f),q(26,-123-f)],73,'r');dab(q(5,-124.500+f),4,CR)}
  // battlements. In death they break off one by one and tumble down
  [-25,-8.500,8.500,25].forEach((x,i)=>{const u=dd-.16-[.18,0,.3,.1][i],col=i%2?I:G;let q=h(x,-95),r=0;if(dd&&u>0){const tf=.52,f=u/tf,X=[-62,-34,48,80][i];if(f<1){r=f*[-4,-3,3,4][i];q=[mix(q[0],X,f),mix(q[1],78,f*f)-Math.sin(f*PI)*14]}else{const e=clamp((u-tf)/.22);r=[-4,-3,3,4][i];q=[X+Math.sign(X)*e*5,78-Math.sin(e*PI)*8]}}
    const s=Math.sin(r)*7,o=Math.cos(r)*7;B(N,17,[[q[0]-s*1.250,q[1]+o*1.250],[q[0]+s*1.250,q[1]-o*1.250]],30+i,'r');B(col,13,[[q[0]-s,q[1]+o],[q[0]+s,q[1]-o]],34+i,'r')});
  // cracks run up the bricks as it goes
  if(dd>.3){const k=ss(.3,.75,dd);c.globalAlpha=k;B(N,3.200,[a(12,40),a(4,mix(40,22,k)),a(14,mix(40,4,k)),a(5,mix(40,-14,k)),a(12,mix(40,-32,k))],50,'t');c.globalAlpha=1}
  // the mirror: pushed out to bash, tilted up to throw a blow back; in death it rolls off and tips over
  const ex=at?keys(t,[[0,0],[.3,-24],[.43,20],[.62,17],[1.100,0]]):g*7,rl=ss(.3,.75,dd),tp=bounce((dd-.72)/.3),C=at||!dd?a(42+ex,13-(at?Math.max(0,-ex)*.35+Math.max(0,ex)*.5:g*8)):[mix(42,62,rl),mix(13,40,ss(.2,.42,dd))+tp*38],fy=1-.74*tp,rot=(at?ex*.03:Math.sin(t*.9)*.06)+rl*2.200,E=(an,r)=>[C[0]+Math.cos(an+rot)*r*.93,C[1]+Math.sin(an+rot)*r*fy];
  if(!dd||dd<.25){const S=a(12,-26);z.limb(S,elbow(...S,...C,24,1),C,G,16,T,60)}
  // drawn at its first size, then 1.4 times bigger about its middle (the user's call)
  c.save();c.translate(C[0],C[1]);c.scale(1.4,1.4);c.translate(-C[0],-C[1]);
  if(MS){inkAura(c,[C,[C[0]+.1,C[1]]],'#ffe58a',96*(1-.5*tp));c.save();c.strokeStyle='#ffe9a8';c.lineCap='round';for(let i=0;i<10;i++){const n=i/10*TAU+t*.5,L=46+5*Math.sin(t*3+i*2);c.globalAlpha=.6;c.lineWidth=2.200;c.beginPath();c.moveTo(...E(n,41));c.lineTo(...E(n,L));c.stroke()}c.restore()}
  for(let i=0;i<12;i++){const n=i/12*TAU;poly(c,N,...E(n-.17,25),...E(n,39),...E(n+.17,25));poly(c,i%2?GOLD:MS?CR:I,...E(n-.11,26),...E(n,36),...E(n+.11,26))}
  const disc=(col,r,s)=>tp>.5?B(col,r*2*fy,[[C[0]-r*.93,C[1]],C,[C[0]+r*.93,C[1]]],s,'d'):B(col,r*1.860,[[C[0],C[1]-r*fy],C,[C[0],C[1]+r*fy]],s,'d');
  disc(N,30,63);disc(G,28,64);disc(T,23,65);disc(P,18,66);
  c.save();c.lineCap='round';c.strokeStyle='#fff';c.globalAlpha=.85;c.lineWidth=4*fy;c.beginPath();c.moveTo(C[0]-10,C[1]+4*fy);c.lineTo(C[0]+3,C[1]-11*fy);c.stroke();c.globalAlpha=.55;c.lineWidth=2.200*fy;c.beginPath();c.moveTo(C[0]-3,C[1]+9*fy);c.lineTo(C[0]+10,C[1]-6*fy);c.stroke();c.restore();if(MS)inkGlint(c,[C[0]+12,C[1]-13*fy],13,t,0);c.restore();z.C=C},
fx({c,t,at,ab,T,foe,C}){if(at){spark(c,C[0]+42,C[1],(t-.42)/.34,I,11,44);}if(!ab)return;const F=inkTeam(!foe).T,x=C[0]+28,y=C[1]-4;
  // Retaliate: the blow meets the mirror and part of it goes straight back
  blow(c,x,y,(t-.14)/.26,F);const u=(t-.4)/.4;if(u>0&&u<1){const q=c.createRadialGradient(x-14,y,2,x-14,y,46);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=(1-u)**2;c.fillStyle=q;c.fillRect(x-62,y-48,96,96);c.globalAlpha=1}
  spark(c,x,y,(t-.4)/.3,'#fff6dc',9,34);const v=(t-.46)/.36;if(v>0&&v<1){const X=mix(x+6,132,v),Y=mix(y,y-26,v);c.globalAlpha=1-ss(.75,1,v);brush(c,T,15,[[X,Y],[X-18,Y+8],[X-44,Y+19]],5,'t');brush(c,'#ffffff',5,[[X-2,Y+1],[X-14,Y+6],[X-28,Y+12]],6,'t');c.globalAlpha=1}}});
// the later classes (ink-attack.js, ink-support.js, ink-trade.js) use the same wrapper
var INK={unit,swing,hand,blow,spark};
}
