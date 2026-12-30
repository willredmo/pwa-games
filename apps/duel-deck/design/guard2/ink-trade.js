// The trade class in ink: Merchant, Hoarder, Bounty hunter, Tax collector, Golden golem.
Object.assign(DK,{'#f7c545':'#c07a1e','#e0a234':'#93591a','#ffd75a':'#d08a26','#ffd3df':'#d98aa4'});
{const{unit,swing,hand,spark,legs,robe,topple,drop,shape,orb,aura,coin,lump}=INK,I=I0,G=G0,N=GAP,GOLD='#ecb64f',WOOD=W0,ST2='#9382aa',BR='#7a4a35',FUR='#a9805c',PK='#f2a0b8',PD='#d9789a',PL='#ffd3df';
// a thing hanging from (x,y): an=0 hangs straight down
const hang=(x,y,an)=>(f,s=0)=>[x+Math.sin(an)*f+Math.cos(an)*s,y+Math.cos(an)*f-Math.sin(an)*s];
// coins thrown from one point to the floor. u: seconds since they left
const spill=(c,x,y,u,n,vx,vy,s=0)=>{if(u<=0)return;for(let i=0;i<n;i++){const X=vx*(.35+rnd(i+s)*.9),Y=-vy*(.5+rnd(i*3+s)*.7),T1=(-Y+Math.sqrt(Y*Y+4*150*Math.max(1,79-y)))/300,k=Math.min(u,T1);coin(c,x+X*k,y+Y*k+150*k*k,4.600,u<T1?u*14+i:1.250)}};

// MERCHANT: a headscarf knotted at the back, an apron with a full pocket, a pack taller than the shoulders, a bag of coins.
unit('inkMerchant',{gild:{[I]:GP,[WOOD]:GD,[GOLD]:CR},size:1,wide:46,melt:[1.150,1.050],px:-4,prx:78,seed:36,reach:134,tall:134,cols:(T,P,Q)=>[[T,3],[Q,2.500],[I,2.500],[WOOD,3],[P,1],[GOLD,1.200]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,TT=MS?(z.foe?'#ff4f45':'#4aa3ff'):T;
  const bag=(B,x,y,an)=>{const f=hang(x,y,an);B(N,29,[f(6),f(20),f(35)],30,'d');B(WOOD,25,[f(7),f(20),f(33)],31,'d');B(N,9,[f(-3),f(6)],32,'a');B(WOOD,7,[f(-5),f(5)],33,'t');B(GOLD,4,[f(5,-6),f(5,6)],34,'a');B(GOLD,8,[f(21,-3.500),f(21,3.500)],35,'d')};
  const pack=(B,q)=>{B(N,40,[q(0,-26),q(0,26)],20,'r');B(WOOD,35,[q(0,-24),q(0,24)],21,'r');B(BR,30,[q(-1,-17),q(-1,-4)],22,'a');B(GOLD,5,[q(-1,-8),q(-1,2)],23,'a');B(BR,20,[q(1,10),q(1,20)],24,'a');for(const x of[-13,12])B(BR,4,[q(x,-24),q(x,24)],25+x,'a');B(N,17,[q(-22,-32),q(22,-32)],26,'r');B(P,13,[q(-20,-32),q(20,-32)],27,'r');B(TT,8,[q(-20,-32),q(20,-32)],28,'a')};
  // the straps go: the pack drops off behind, the bag bursts, and down onto the seat
  const k=ss(.3,.75,dd),u=clamp((dd-.05)/.4);z.lean=p.lean*.9-k*.3-(ab?.05*g:0);z.down=k*40;const a=z.a,h=(x,y)=>a(x+4-k*4,y+k*2);
  if(dd){const A=[mix(-31,-66,u),mix(-10,54,u*u)],an=-u*.5;pack(z.Bm,(x,y)=>[A[0]+x*Math.cos(an)-y*Math.sin(an),A[1]+x*Math.sin(an)+y*Math.cos(an)])}else pack(B,(x,y)=>a(-31+x+lag*.15,-8+y));
  if(k>.3){B(Q,13,[a(-4,46),[22,70],[40,78]],3,'a');B(BR,11,[[38,80],[46,76],[48,64]],4,'t')}
  robe(z,Q,T,T,MS?GP:P,{shoe:BR,s:.96});B(WOOD,5,[a(-14,-34),a(-12,-14),a(-17,2)],15,'a');
  B(I,17,[a(5,-22),a(5,2)],16,'a');B(I,27,[a(5,6),a(5+w*.2,34),a(6+w*.3+lag*.1,55)],17,'c');B(G,5,[a(-12,7),a(5,11),a(21,6)],18,'a');B(G,17,[a(6+w*.2,25),a(6+w*.2,40)],19,'a');dab(a(3+w*.2,25),4.500,GOLD);dab(a(10+w*.2,24),4.500,MS?GP:GOLD);
  // headscarf: the knot and its two tails
  B(T,10,[h(-17,-58),h(-31,-54+w*.3),h(-43+lag*.7,-40+w)],40,'c');B(Q,9,[h(-17,-56),h(-26,-46),h(-33+lag*.7,-29+w)],41,'c');
  z.face((x,y)=>h(x+1,y-53),1.080,{back:Q,rim:T});dab(h(-18,-57),6.500,N);dab(h(-18,-57),4.800,T);
  for(const[x,y]of[[-9,-70],[-1,-76],[8,-77],[17,-72],[-14,-61]])dab(h(x,y),1.900,I);
  if(MS)for(let i=0;i<6;i++){const q=h(-10+i*6.800,-66+Math.abs(i-2.500)*2.300+Math.sin(t*2.6+i)*.6);coin(c,q[0],q[1],3.600,0)}
  const S=a(11,-26),S2=a(-9,-26),TR={ph:[[0,.75],[.3,2.700],[.43,1.500],[.6,1.150],[1.100,.75]],len:[[0,31],[.3,37],[.43,44],[.6,42],[1.100,31]],sw:[[0,0],[.3,3.900],[.43,1.600],[.6,.4],[1.100,0]]};
  const m=at?swing(TR,t):{ph:.75+g*.35,len:31,sw:Math.sin(t*2.6+.6)*.07},H=dd?a(28,8):hand(S,m),H2=ab?[mix(a(-17,8)[0],a(27,-24)[0],g),mix(a(-17,8)[1],-21,g)]:a(-17,8);
  if(!dd){if(MS){const f=hang(...H,m.sw)(20),q=z.R(f);orb(c,...q,30,'#ffd98a',.5)}bag(B,...H,m.sw);if(MS)inkGlint(c,hang(...H,m.sw)(16,4),12,t,0)}else{const v=clamp((dd-.02)/.3);bag(z.Bm,mix(34,48,v),mix(2,56,v*v),v*.5);spill(c,48,72,dd-.3,9,42,70,3)}
  z.limb(S2,elbow(...S2,...H2,21,1),H2,T,13,P,46);z.limb(S,elbow(...S,...H,23,1),H,T,13,P,50);z.palm=H2;z.bag=hang(...H,m.sw)(4)},
fx({c,t,at,ab,T,palm,bag}){
  if(at){spark(c,96,-18,(t-.42)/.3,'#fff6dc',9,28);if(t>.42&&t<1.050){c.globalAlpha=1-ss(.8,1.050,t);spill(c,92,-18,t-.42,7,34,80,1);c.globalAlpha=1}}
  // Trade: one coin up, three back
  if(ab){const u=(t-.3)/.4;if(u>0&&u<1)coin(c,palm[0]+u*6,palm[1]-8-Math.sin(u*PI/2)*58,6,t*16);spark(c,palm[0]+6,palm[1]-66,(t-.66)/.3,'#fff6dc',9,24);for(let i=0;i<3;i++){const v=(t-.7-i*.1)/.4;if(v>0&&v<1)coin(c,mix(palm[0]+6,bag[0],v)+Math.sin(v*PI)*(14-i*10),mix(palm[1]-66,bag[1],v*v),6,t*15+i)}}}});

// HOARDER: a round pig suit and a piggy bank held tight.
unit('inkHoarder',{gild:{[PK]:GP,[PD]:GD,[PL]:CR},size:.97,wide:48,melt:[1.200,1.050],px:16,prx:78,seed:39,reach:118,tall:134,cols:(T,P,Q)=>[[PK,5],[PD,3],[PL,1.500],[T,1.500],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const bank=(B,x,y,an,s=1)=>{const f=(X,Y)=>[x+(X*Math.cos(an)-Y*Math.sin(an))*s,y+(X*Math.sin(an)+Y*Math.cos(an))*s],D=(q,r,k)=>{q=B==z.Bm?q:z.R(q);c.fillStyle=k;c.beginPath();c.arc(q[0],q[1],r*s,0,TAU);c.fill()};
    for(const X of[-9,8]){B(N,11*s,[f(X,8),f(X,19)],1,'a');B(PD,7.500*s,[f(X,8),f(X,17)],2,'a')}B(N,34*s,[f(-22,0),f(0,0),f(19,0)],3,'d');B(PK,30*s,[f(-20,0),f(0,0),f(17,0)],4,'d');shape(z,[f(-2,-13),f(5,-22),f(9,-11)],PD,B==z.Bm,4);B(N,16*s,[f(17,-1),f(24,-1)],5,'r');B(PD,12*s,[f(17,-1),f(22.500,-1)],6,'r');D(f(10,-5),2.200,N);D(f(20.500,-3.500),1.200,N);D(f(20.500,1.500),1.200,N);B(N,3.500*s,[f(-10,-14),f(-1,-15)],7,'r');B(PL,4*s,[f(-13,-6),f(-6,-9),f(2,-9)],8,'t')};
  const fl=bounce((dd-.4)/.6);if(dd)topple(z,fl,1,27,72);
  const jig=ab?Math.sin(t*38)*g:0,go=at?keys(t,[[0,0],[.3,-1],[.43,1],[.6,.9],[1.100,0]]):0;z.lean=(at?go*.2:p.lean*.8);z.down=at?Math.max(0,go)*5-Math.max(0,-go)*3:ab?Math.abs(jig)*2:0;const a=z.a,h=(x,y)=>a(x+3+jig*.8,y);
  if(MS&&!dd)orb(c,0,-10,100,'#ffd98a',.32);
  B(N,8,[a(-32,16),a(-44,12),a(-46,2),a(-38,0),a(-38,9),a(-50,10+w)],1,'a');B(PD,5,[a(-32,16),a(-44,12),a(-46,2),a(-38,0),a(-38,9),a(-49,10+w)],2,'t');
  for(const[x,k]of[[-15,PD],[15,PK]]){B(k,19,[a(x,44),a(x,58),[x+(x<0?-2:2),77]],5+x,'a');B(BR,16,[[x-3,79],[x+7,79]],6+x,'r');B(N,1.800,[[x+3,75],[x+4,83]],7+x,'a')}
  // the suit
  lump(z,a,0,11,36,51,PK);lump(z,a,9,20,20,31,PL,0);for(const y of[-4,38])dab(a(9,y+w*.1),2.500,GOLD);
  // the hood is the pig's head
  const ear=(s)=>{shape(z,[h(s*10+2,-91),h(s*21+2,-108),h(s*33+2,-101+w*.3),h(s*31+2,-86),h(s*22+2,-78)],s<0?PD:PK,false,5);shape(z,[h(s*17+2,-93),h(s*22+2,-102),h(s*28+2,-97),h(s*26+2,-88)],PL,false,0)};ear(-1);
  lump(z,h,1,-66,31,33,PK);ear(1);
  B(N,21,[h(-4,-81),h(15,-81)],22,'d');B(PD,17,[h(-3,-81),h(14,-81)],23,'d');dab(h(1.500,-81),2.400,N);dab(h(9.500,-81),2.400,N);dab(h(-13,-79),2.600,N);dab(h(22,-79),2.600,N);
  B(N,27,[h(-7,-51),h(9,-50),h(27,-51)],24,'m');z.face((x,y)=>h(x*.95+6,y-52),1);
  B(T,11,[a(-19,-35),a(3,-27),a(24,-35)],25,'m');B(T,9,[a(-14,-31),a(-25,-22),a(-34+lag*.6,-8+w)],26,'c');
  if(MS)shape(z,[h(-13,-98),h(-17,-117),h(-6,-107),h(2,-121),h(10,-107),h(21,-117),h(17,-98)],GOLD,false,5);
  // both arms round the bank
  const C=a(27,4),q=at?[mix(C[0],go<0?6:66,Math.abs(go)),mix(C[1],go<0?-97:2,Math.abs(go))]:[C[0]+jig*3,C[1]-g*16+Math.cos(t*38)*2*g],an=at?(go<0?go*-.0-.5*-go:go*.5):jig*.22+Math.sin(t*2.6)*.03,S=a(17,-22),S2=a(-13,-22);
  const H=dd?a(38,2):[q[0]+10,q[1]+(go<0?14:9)],H2=dd?a(-34,2):[q[0]-15,q[1]+(go<0?14:5)];
  if(!dd||dd<.42){const u=dd?dd/.42:0,A=dd?[mix(27,72,u),4-Math.sin(u*PI)*34+u*u*66]:q;if(MS&&!dd)aura(z,[[A[0]-14,A[1]],[A[0]+14,A[1]]],'#ffe58a',52);z.limb(S2,elbow(...S2,...H2,29,1),H2,PD,16,GOLD,46);bank(dd?z.Bm:B,...A,dd?u*2.400:an);if(MS&&!dd)inkGlint(c,[A[0]+6,A[1]-8],13,t,0)}else z.limb(S2,elbow(...S2,...H2,29,1),H2,PD,16,GOLD,46);
  z.limb(S,elbow(...S,...H,29,1),H,PK,16,GOLD,50);
  if(dd>=.42){const u=Math.min(1,(dd-.42)/.4);for(let i=0;i<8;i++){const e=-PI*(.06+.88*i/7),d=u*(14+rnd(i)*24),x=74+Math.cos(e)*d,y=Math.min(80,68+Math.sin(e)*d*1.600+u*u*62),s=4+rnd(i*5)*5;shape(z,[[x-s,y+2],[x-s*.2,y-s],[x+s,y-s*.2],[x+s*.3,y+3]],i%2?PK:PD,true,3)}spill(c,74,66,dd-.42,9,16,95,7)}z.at0=q},
fx({c,t,at,ab,g,at0,T}){if(at){spark(c,88,8,(t-.42)/.32,'#fff6dc',10,32);if(t>.42&&t<1.000){c.globalAlpha=1-ss(.75,1,t);spill(c,82,-6,t-.42,4,26,85,2);c.globalAlpha=1}}
  // Hoard: it all goes in, and it all adds up
  if(ab){orb(c,at0[0],at0[1],54*g+1,'#ffd98a',.5*g);for(let i=0;i<7;i++){const u=(t-.12-i*.13)/.36;if(u<=0||u>=1)continue;const e=-PI*(.12+.76*((i*3)%7)/6),d=(1-u)*76;coin(c,at0[0]-4+Math.cos(e)*d,at0[1]-14+Math.sin(e)*d,5.500*(1-u*.3),t*13+i)}}}});

// BOUNTY HUNTER: a wide hat, a long duster, a team-coloured neckerchief over the lower face, a poster in one hand.
const DR={ph:[[0,.55],[.28,-.12],[.4,1.900],[.58,2.250],[1.100,.55]],len:[[0,34],[.28,27],[.4,45],[.58,44],[1.100,34]],sw:[[0,2.350],[.28,4.100],[.4,1.150],[.58,.55],[1.100,2.350]]};
unit('inkBounty',{gild:{[GOLD]:CR},size:1,wide:44,melt:[1.250,1.050],px:12,prx:72,seed:42,reach:136,tall:136,cols:(T,P,Q)=>[[BR,4],[WOOD,3],[T,3],[I,1.500],[ST2,1.200],[GOLD,.6]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const blade=(B,b)=>{B(N,13,[b(4),b(30,-1),b(62,7)],30,'b');B(MS?'#ffb35a':BLADE,8.500,[b(5),b(30,-1),b(58,6)],31,'b');B(MS?'#fff1c8':G,2,[b(12,-3),b(34,-3.500),b(50,2)],32,'t');B(BR,6.500,[b(-12),b(3)],33,'a');B(GOLD,5,[b(4,-7),b(4,7)],34,'a')};
  const hat=(B,q)=>{B(MS?GP:T,9,[q(-10,-16),q(-26,-30),q(-46+w*.3,-32+w*.6)],40,'s');B(N,18,[q(-46,3),q(-22,-5),q(6,-6),q(30,-3),q(51,6)],41,'m');shape(z,[q(-19,-4),q(-17,-21),q(-9,-30),q(1,-25),q(11,-30),q(19,-20),q(21,-4)],BR,B==z.Bm,5);shape(z,[q(-19,-4),q(-17,-21),q(-9,-30),q(-5,-26),q(-8,-4)],'#5c3427',B==z.Bm,0);B(WOOD,13,[q(-44,3),q(-22,-5),q(6,-6),q(30,-3),q(49,6)],43,'m');B(MS?GP:T,6,[q(-20,-8),q(1,-10),q(22,-8)],44,'a');B(GOLD,6,[q(9,-9.500),q(13,-9.500)],45,'d')};
  // the blade goes point down in the ground, both knees follow, and the hat settles on the hilt
  const kn=ss(.3,.75,dd);z.lean=(at?p.lean:ab?-.05*g:p.lean*.8)+kn*.16;z.down=kn*36;const a=z.a,h=(x,y)=>a(x+4+kn*3,y+kn*6);
  if(dd){const u=clamp(dd/.24);blade(z.Bm,z.along([mix(26,58,u),mix(-2,18,u*u)-Math.sin(u*PI)*14],mix(2.350,PI,u)))}
  // duster: back panel, legs, then the two fronts
  B(BR,30,[a(-10,-36),a(-20,4),a(-31+w*.5+lag*.7,42),a(-41+w+lag,69)],2,'c');legs(z,{c1:'#4b4470',c2:'#6b6296',b1:BR,b2:WOOD,kn:kn*.9,x:12});
  B(T,23,[a(5,-34),a(5,18)],11,'a');for(const y of[-14,-2])dab(a(7,y),2,I);B(BR,7,[a(-10,16),a(6,20),a(20,15)],12,'a');dab(a(7,18),5,N);dab(a(7,18),3.500,GOLD);
  B(WOOD,17,[a(-10,-36),a(-12,2),a(-16+w*.3+lag*.4,36),a(-21+w*.6+lag*.7,66)],13,'c');B(WOOD,12,[a(18,-34),a(20,2),a(23+w*.2+lag*.2,34),a(27+w*.4+lag*.4,62)],14,'c');
  if(MS){B(GP,4,[a(-33+w*.6+lag*.7,64),a(-21+w*.6+lag*.7,70),a(-9+w*.6+lag*.7,67)],15,'a');B(GP,4,[a(18+w*.4+lag*.4,61),a(27+w*.4+lag*.4,65),a(36+w*.4+lag*.4,60)],16,'a')}
  shape(z,[0,1,2,3,4,5,6,7,8,9].map(i=>{const e=i/10*TAU,r=i%2?2.800:6.500;return a(-10+Math.sin(e)*r,-15-Math.cos(e)*r)}),GOLD,false,3);
  // face, neckerchief over it, hat over that
  z.face((x,y)=>h(x+1,y-53),1,{back:'#4b4470',rim:BR});B(T,14,[h(-10,-41),h(7,-36),h(21,-43)],24,'m');B(T,12,[h(3,-34),h(7,-25),h(9+w*.1,-17)],25,'t');B(BR,9,[a(-19,-37),a(-15,-29),a(-6,-27)],26,'m');B(BR,9,[a(24,-36),a(21,-28),a(14,-26)],27,'m');
  if(dd>.3){const u=clamp((dd-.3)/.75),e=u*u*(3-2*u),x=mix(5,58,e),y=mix(-68,2,e)-Math.sin(u*PI)*26,r=Math.sin(u*PI*2)*.35*(1-u);hat(z.Bm,(X,Y)=>[x+X*Math.cos(r)-Y*Math.sin(r),y+X*Math.sin(r)+Y*Math.cos(r)])}else hat(B,(x,y)=>h(x,y-69));
  const M=u=>at?swing(DR,u):{ph:.55,len:34,sw:2.350+Math.sin(t*2.6)*.03},S=a(13,-26),S2=a(-11,-26),m=M(t),H=dd?a(28,14):hand(S,m),b=z.along(H,m.sw+z.lean),R0=a(-24,8),H2=dd?a(-22,16):[mix(R0[0],a(30,0)[0],g),mix(R0[1],-34,g)];
  // the poster
  if(!g||g<.02||dd){const u=clamp(dd/.6),q0=dd?[mix(-31,-58,u)+Math.sin(u*9)*7,mix(4,80,u)]:[H2[0]-6,H2[1]-3],an=dd?Math.sin(u*9)*.7*(1-u):-.12+w*.012,sq=dd?mix(1,.22,ss(.8,1,u)):1,f=(x,y)=>[q0[0]+x*Math.cos(an)-y*sq*Math.sin(an),q0[1]+x*Math.sin(an)+y*sq*Math.cos(an)],raw=!!dd;shape(z,[f(-12,-16),f(12,-16),f(12,16),f(-12,16)],I,raw,5);const BB=dd?z.Bm:B;BB(BR,3,[f(-8,-10.500),f(8,-10.500)],50,'r');if(sq>.6)BB(N,11,[f(-1,-2),f(1,4)],51,'d');BB(BR,2.400,[f(-6,12),f(6,12)],52,'r')}
  z.limb(S2,elbow(...S2,...H2,22,1),H2,BR,14,GOLD,46);
  z.trail(u=>{const n=M(u);return z.along(hand(S,n),n.sw)(56,5)},.27,.4);
  if(!dd){if(MS)aura(z,[b(12),b(34),b(56,5)],'#ff7a3a',30);blade(B,b);if(MS)inkGlint(c,b(46,1),13,t,0)}z.limb(S,elbow(...S,...H,23,1),H,WOOD,14,GOLD,53);z.tip=b(56,5);z.palm=H2},
fx({c,t,at,ab,T,palm}){spark(c,90,-20,at?(t-.38)/.32:-1,'#fff6dc',9,32);
  // Bounty: paid in full. A coin off the thumb, up and back
  if(ab&&t>.3&&t<1.300){const u=clamp((t-.36)/.62),x=palm[0]+3,y=palm[1]-10-Math.sin(u*PI)*62;coin(c,x,y,8,u<1?t*17:0);if(t<.36)return;spark(c,x,palm[1]-12,(t-.36)/.24,'#fff6dc',7,18);spark(c,x,palm[1]-12,(t-.98)/.3,'#ffd98a',10,30)}}});

// TAX COLLECTOR: all straight lines. A very tall hat, a tailcoat, a ledger, and a quill the size of a sword.
unit('inkTaxman',{gild:{[I]:GP,'#c3daf8':GP,'#f3c0b5':GP,[GOLD]:CR},size:.96,wide:40,melt:[1.200,1.050],px:-14,prx:80,seed:45,reach:116,tall:116,cols:(T,P,Q)=>[[T,4],[Q,3.500],[I,2.500],[P,1.500],[G,1.200],[GOLD,.8]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z,TT=z.foe?'#ff4f45':'#4aa3ff';
  const quill=(B,b)=>{const raw=B==z.Bm;shape(z,[b(12,-1),b(24,-9),b(42,-11),b(60,-7),b(76,5),b(58,8),b(38,8),b(20,6)],MS?GP:'#f4ead9',raw,5);shape(z,[b(12,1),b(40,1),b(76,5),b(58,8),b(38,8),b(20,6)],MS?GD:'#b9aac4',raw,0);for(const f of[30,46])B(N,2,[b(f,-11),b(f-6,-3)],30+f,'t');B(GOLD,3,[b(-12),b(30),b(70,4)],35,'t');B(N,6,[b(-10),b(-22)],36,'t')};
  const hat=(B,q)=>{B(N,43,[q(1,0),q(1,-47)],40,'r');B(T,38,[q(1,0),q(1,-45)],41,'r');B(Q,12,[q(-13,-2),q(-13,-44)],42,'r');B(I,2.500,[q(13,-14),q(13,-40)],43,'t');B(MS?GP:GOLD,8,[q(-17,-7),q(1,-5),q(20,-7)],44,'a');B(N,12,[q(-31,-1),q(1,3),q(34,-1)],45,'r');B(T,8,[q(-29,-1),q(1,3),q(32,-1)],46,'r')};
  const book=(B,q)=>{const raw=B==z.Bm;shape(z,[q(-15,-10),q(15,-10),q(15,11),q(-15,11)],BR,raw,5);shape(z,[q(-12.500,-8),q(-.5,-7),q(-.5,9),q(-12.500,8)],I,raw,0);shape(z,[q(.8,-7),q(12.500,-8),q(12.500,8),q(.8,9)],I,raw,0);for(const y of[-3,1,5]){B(G,1.700,[q(-10,y),q(-3,y)],50+y,'r');B(G,1.700,[q(3,y),q(10,y)],60+y,'r')}};
  // stiff to the end: straight over backwards like a plank, papers everywhere, the hat a moment behind
  const f0=clamp((dd-.42)/.46),fl=dd?f0*f0:0;if(dd)topple(z,fl,-1,22,74);z.lean=at?p.lean*.8:ab?.05*g:p.lean*.5;const a=z.a,h=(x,y)=>a(x+3,y-3);
  // tails, thin legs
  B(Q,17,[a(-9,0),a(-20+w*.3+lag*.4,34),a(-29+w*.6+lag*.8,62)],2,'c');B(Q,13,[a(-4,4),a(-11+w*.3+lag*.3,34),a(-15+w*.6+lag*.6,60)],3,'c');legs(z,{c1:ST2,c2:G,b1:BR,b2:BR,w:9,x:10});
  B(Q,24,[a(-7,-36),a(-8,20)],11,'a');B(T,29,[a(5,-36),a(5,22)],12,'a');B(P,14,[a(8,-34),a(8,16)],13,'a');for(const y of[-14,-4,6])dab(a(8,y),2,GOLD);B(T,11,[a(-2,14),a(-6+w*.1,30)],14,'t');B(GOLD,2.200,[a(8,-2),a(15,6),a(21,1)],15,'a');
  if(MS)for(let i=0;i<9;i++){const e=i/8,q=a(-14+e*36,-28+Math.sin(e*PI)*22);dab(q,4,N);dab(q,2.800,i%2?GP:GD);if(i==4){dab(q,7,N);dab(q,5.500,GP);dab(q,3,TT)}}
  z.face((x,y)=>h(x+1,y-49),1,{back:ST2,rim:G});
  // high collar and a cravat
  B(I,10,[h(-14,-35),h(-2,-28),h(7,-27)],25,'m');B(I,10,[h(22,-35),h(14,-28),h(7,-27)],26,'m');B(I,11,[a(7,-31),a(7,-22),a(9,-13)],27,'t');dab(a(7,-27),2.600,GOLD);
  // a monocle on a chain
  {const q=h(10,-51),L=[];for(let i=0;i<=12;i++)L.push([q[0]+Math.cos(i/12*TAU)*9,q[1]+Math.sin(i/12*TAU)*9]);B(GOLD,2.600,L,28,'r');B(GOLD,1.500,[h(17,-45),h(23,-36),a(18,-22)],29,'a')}
  const tip=ab?g*3:0;if(dd>.42){const u=clamp((dd-.42)/.62),x=mix(0,40,u),y=-73+(-Math.sin(Math.min(1,u*1.300)*PI)*24)*(1-u)+u*u*148,r=u*PI*2;hat(z.Bm,(X,Y)=>[x+X*Math.cos(r)-(Y+22)*Math.sin(r),Math.min(82,y+X*Math.sin(r)+(Y+22)*Math.cos(r)-22)])}else hat(B,(x,y)=>h(x,y-68-tip));
  const go=at?keys(t,[[0,0],[.28,-.5],[.4,1],[.6,.9],[1.100,0]]):0,S=a(12,-27),S2=a(-10,-27),H=dd?a(20,14):[S[0]+mix(19,46,Math.max(0,go))+Math.min(0,go)*30,S[1]+mix(26,10,Math.max(0,go))+Math.min(0,go)*26-g*8],H2=dd?a(-20,14):[mix(a(-22,8)[0],4,g),mix(a(-22,8)[1],-2,g)];
  // the nib leads when it strikes
  const sw=mix(.35+Math.sin(t*2.6)*.04+Math.sin(ab?t*26:0)*.12*g,-1.600,Math.max(0,go))+Math.min(0,go)*1.200,b=z.along(H,sw+z.lean);
  if(!dd){const bk=(x,y)=>[H2[0]-3+x,H2[1]-9+y*(1-.25*g)];book(B,bk);z.limb(S2,elbow(...S2,...H2,22,1),H2,Q,12,I,46);if(MS)aura(z,[b(10),b(66)],'#ffe58a',30);quill(B,b);if(MS)inkGlint(c,b(56,-3),13,t,0);z.limb(S,elbow(...S,...H,24,1),H,T,12,I,50)}
  else{const u=clamp(dd/.4);quill(z.Bm,drop(z,u,[31,-2],[50,79],.35,1.600+TAU*0));book(z.Bm,(x,y)=>{const e=u*.3;return[mix(-25,-6,u)+x*Math.cos(e)-y*Math.sin(e),mix(-1,72,u*u)+x*Math.sin(e)+y*Math.cos(e)*.8]});z.limb(S2,elbow(...S2,...H2,20,1),H2,Q,12,I,46);z.limb(S,elbow(...S,...H,20,1),H,T,12,I,50);
    for(let i=0;i<7;i++){const v=clamp((dd-.12-i*.03)/(.9+rnd(i)*.3));if(v<=0)continue;const x=-20+(rnd(i*3)-.4)*120*v+Math.sin(v*11+i)*7,y=mix(-6,80,v*v)-Math.sin(v*PI)*(34+rnd(i)*34),e=Math.sin(v*10+i)*.9*(1-v),s=mix(1,.25,ss(.8,1,v));shape(z,[[-8,-10],[8,-10],[8,10],[-8,10]].map(([X,Y])=>[x+X*Math.cos(e)-Y*s*Math.sin(e),y+X*Math.sin(e)+Y*s*Math.cos(e)]),i%3?I:G,true,3)}}
  z.nib=b(-22);z.book=[H2[0]-3,H2[1]-10]},
fx({c,t,at,ab,T,nib,book,g}){
  if(at){const u=(t-.38)/.5;if(u>0&&u<1){c.globalAlpha=1-ss(.55,1,u);const e=Math.min(1,u*3.500),X=84,Y=-14;brush(c,'#2a2140',15,[[X-6,Y+14],[X+6,Y-8*e],[X+18,Y-26*e]],3,'m');brush(c,T,9,[[X-6,Y+14],[X+6,Y-8*e],[X+18,Y-26*e]],4,'m');for(let i=0;i<9;i++){const q=i/9*TAU,d=e*(14+rnd(i)*20);c.fillStyle=i%2?T:'#2a2140';c.beginPath();c.arc(X+6+Math.cos(q)*d,Y-6+Math.sin(q)*d+u*u*20,2+rnd(i*3)*3,0,TAU);c.fill()}c.globalAlpha=1}}
  // Collect: what was earned drops into the book, coin by coin, and is written down
  if(ab)for(let i=0;i<5;i++){const u=(t-.28-i*.15)/.34;if(u>0&&u<1)coin(c,book[0]-8+((i*2)%5)*4,mix(-108,book[1]-2,u*u),6,t*14+i);spark(c,book[0]-4+i*2,book[1]-4,(t-.6-i*.15)/.2,'#ffd98a',6,15)}}});

// GOLDEN GOLEM: big soft lumps of gold, a gem in the middle, and a very happy face.
const AU='#f7c545',AD='#e0a234';
unit('inkGolem',{gild:{[AU]:'#ffd75a',[AD]:AU},size:1,wide:56,melt:[1.300,1.050],px:6,prx:84,seed:48,reach:134,tall:134,cols:(T,P,Q)=>[[AU,7],[AD,3],[T,1.300]],
draw(z){const{c,M:MS,t,p,T,P,Q,dd,at,ab,g,w,lag,B,dab}=z;
  const k=ss(.2,.8,dd),go=at?keys(t,[[0,0],[.32,-1],[.45,1],[.65,.9],[1.100,0]]):0;z.lean=at?go*.16:.015*Math.sin(t*2.6);z.down=k*26+(at?Math.max(0,go)*5:0)-g*3;const a=z.a;
  if(ab||MS&&dd<.5)orb(c,0,-6,MS?104:96,'#ffd98a',MS?.28*(1-ss(0,.5,dd))+.4*g:.6*g);
  // floating coins: half behind, half in front
  const ring=front=>{if(!MS)return;for(let i=0;i<8;i++){const e=i/8*TAU+t*.9,s=Math.sin(e);if(s>0!=front)continue;const f=ss(.1+i*.04,.5+i*.05,dd);coin(c,Math.cos(e)*74,mix(4+s*17+Math.sin(t*2+i)*2,79,f*f),5.500+s*1.200,f>=1?1.250:t*3+i)}};ring(false);
  for(const s of[-1,1]){const Z=(x,y)=>[x,y];lump(z,a,s*18,56,14,17,s<0?AD:AU);lump(z,Z,s*20+2,76,16,8.500,s<0?AD:AU)}
  // mastered: a pale shoulder plate with a gold edge and two studs, on each arm
  const plate=([x,y],s)=>{if(!MS)return;const L=[];for(let i=0;i<=14;i++){const e=PI+i/14*PI;L.push([x+s*2+Math.cos(e)*21,y+3+Math.sin(e)*20])}shape(z,[...L,[x+s*2+12,y+8],[x+s*2,y+10],[x+s*2-12,y+8]],CR,true,5);z.Bm('#e0a040',4,[[x+s*2-19,y+3],[x+s*2,y+8],[x+s*2+19,y+3]],26+s,'a');for(const X of[-8,8])z.dab([x+s*2+X,y-5],2.200,'#cf9638')};
  const arm=(S,E,H,col,s)=>{const M=[mix(S[0],E[0],.5),mix(S[1],E[1],.5)];const Z=(x,y)=>[x,y],V=[mix(E[0],H[0],.55),mix(E[1],H[1],.55)];lump(z,Z,...S,13,13,col);lump(z,Z,...M,12,12,col);lump(z,Z,...E,11.500,11.500,col);lump(z,Z,...V,11.500,11.500,col,0);lump(z,Z,...H,16,15,col)};
  // arms drop off at the shoulder when it breaks up
  const f1=bounce((dd-.35)/.5),S2=a(-33,-16),far=dd?[[mix(-33,-66,f1),mix(-16,58,f1)],[mix(-46,-60,f1),mix(8,72,f1)],[mix(-45,-76,f1),mix(30,74,f1)]]:[S2,null,a(-45+Math.sin(t*2.6)*1.500-g*8,28-g*44)];if(!far[1])far[1]=elbow(...far[0],...far[2],25,1);arm(...far,AD,20);plate(far[0],-1);
  lump(z,a,0,15,44,50,AU);B(N,2,[a(24,30),a(17,39),a(21,49)],14,'t');B(N,2,[a(-18,42),a(-11,48),a(-13,56)],15,'t');
  if(dd>.12){const e=ss(.12,.5,dd);B(N,3.500*e,[a(-8,-30),a(4,-8),a(-6,14),a(8,34),a(0,58)],16,'a');B(N,3*e,[a(4,-8),a(24,-2),a(32,10)],17,'t');B(N,3*e,[a(-6,14),a(-24,20),a(-34,32)],18,'t')}
  // the gem
  const gx=a(10,12),R=(MS?16:11)+g*2,GM=[a(10,12-R),a(10+R*.85,12-R*.2),a(10,12+R*1.100),a(10-R*.85,12-R*.2)];dab(gx,R+6,N);dab(gx,R+4,AD);orb(c,...z.R(gx),MS?36:22+g*14,T,(MS?.8:.45+g*.4)*(1-k));shape(z,GM,T,false,4);shape(z,[GM[0],GM[3],a(10,12-R*.2)],'#ffffff',false,0);if(MS)inkGlint(c,a(14,6),13,t,0);
  // the head comes loose and rolls to a stop, still smiling
  const f2=bounce((dd-.5)/.55),hx=mix(3,58,ss(.45,1.150,dd)),hy=dd?mix(-2,122,f2):Math.sin(t*2.6+.5)*.8-g*3,hr=ss(.45,1.150,dd)*TAU*.94,h=(x,y)=>{const X=x-2,Y=y+68,q=[X*Math.cos(hr)-Y*Math.sin(hr)+2,X*Math.sin(hr)+Y*Math.cos(hr)-68];return dd>.45?[q[0]+hx,q[1]+hy]:a(q[0]+3,q[1]+hy)};
  B(T,14,[a(-24,-32),a(3,-24),a(29,-32)],24,'m');B(T,12,[a(-20,-29),a(-34,-20),a(-44+w*.5+lag*.6,-6+w)],25,'c');
  lump(z,h,1,-68,30,31,AU);
  B(N,34,[h(-9,-64),h(7,-63),h(25,-64)],29,'m');{const q=h(8,-64);orb(c,...q,17,T,.75)}
  for(const x of[1,16])B('#ffffff',3.600,[h(x-4.500,-62),h(x-2.500,-67),h(x+2.500,-67),h(x+4.500,-62)],30+x,'a');
  const S=a(33,-14),hd=at?(go<0?[S[0]-6,S[1]-54]:[S[0]+36,S[1]+10]):[a(48,0)[0]+g*8,a(0,30)[1]-g*46],Q0=[a(48,8)[0],a(48,8)[1]],H=at?[mix(Q0[0],hd[0],Math.abs(go)),mix(Q0[1]+20,hd[1],Math.abs(go))]:hd,f3=bounce((dd-.42)/.5);
  arm(...(dd?[[mix(33,30,f3),mix(-14,66,f3)],[mix(34,44,f3),mix(10,76,f3)],[mix(48,22,f3),mix(30,75,f3)]]:[S,elbow(...S,...H,24,1),H]),AU,34);plate(dd?[mix(33,30,f3),mix(-14,66,f3)]:S,1);ring(true)},
fx({c,t,at,ab,g}){if(at)spark(c,94,-4,(t-.44)/.36,'#ffd98a',11,40);
  // Gilded: a richer shade of gold, from the feet up
  if(ab){const u=(t-.3)/.8;if(u>0&&u<1)for(let i=0;i<3;i++){const v=u*1.300-i*.16;if(v<=0||v>=1)continue;c.globalAlpha=Math.sin(v*PI);c.strokeStyle=i%2?'#fff6dc':'#ffd75a';c.lineWidth=5-i;c.beginPath();c.ellipse(0,82-v*170,62-v*16,11,0,0,TAU);c.stroke()}c.globalAlpha=1;for(let i=0;i<9;i++){const v=(t*.8+i/9)%1,s=Math.sin(v*PI)*g*(i%2?5:8);if(s<=0)continue;const x=(rnd(i)-.5)*150,y=70-v*150;c.fillStyle=i%2?'#ffd75a':'#fff6dc';c.beginPath();for(let j=0;j<8;j++){const e=j/8*TAU,r=j%2?s*.28:s;c.lineTo(x+Math.sin(e)*r,y-Math.cos(e)*r)}c.fill()}}}});
}
