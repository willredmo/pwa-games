// More units in ink, brush C. Same kit as the guard: pale strokes, a dark face with one lit eye, one colour of their own.
{const I='#f4ead9',G='#b9aac4',N=GAP,GOLD='#ecb64f',WOOD='#b5734c',POT='#63dba6';
const dab=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
// an arm in one stroke with a dark gap round it, a cuff and a hand
const arm=(B,c,S,E,H,sl,cuff,seed,m,M=p=>p)=>{const L=[S,[mix(S[0],E[0],.72),mix(S[1],E[1],.72)],E,[mix(E[0],H[0],.28),mix(E[1],H[1],.28)],[mix(E[0],H[0],.86),mix(E[1],H[1],.86)]];
  if(m<.05)B(N,15.5,L,seed,'a');B(sl,11.5,L,seed+1,'a');const x=mix(E[0],H[0],.8),y=mix(E[1],H[1],.8),d=Math.hypot(H[0]-E[0],H[1]-E[1])||1,nx=-(H[1]-E[1])/d*5.5,ny=(H[0]-E[0])/d*5.5;B(cuff,4,[[x+nx,y+ny],[x,y],[x-nx,y-ny]],seed+2,'m');
  if(m<.7){const q=M(H),z=1-m;dab(c,...q,6.2*z,N);dab(c,...q,4.7*z,I)}};

for(const V of ['',...'ABCDEFGH12345678','5M'])GUARDS.push({id:'inkArcher'+V,draw(c,anim,t,foe){
  inkStart(c,'C');const mst=V[1]=='M';if(mst)SWAP={[WOOD]:GD,[GOLD]:CR};const{T,P,Q}=inkTeam(foe),b0=pose('idle',t),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const at=anim=='attack',vo=anim=='guard',k=anim=='death'?clamp(t/1.6):0,kn=ss(.08,.4,k),m=0,mm=anim=='death'?clamp((t-.9)/1.250):0,sd=Math.floor(t*6)%4*31;
  // draw: how far the string is pulled. loose: seconds since the arrow left. aim: angle of the shot
  const loose=at?t-.46:vo?t-.72:k?t-.3:-1,pull=at?keys(t,[[0,.3],[.32,1],[.45,1],[.47,0],[.75,0],[1.1,.3]]):vo?keys(t,[[0,.3],[.45,1],[.71,1],[.73,0],[1.1,0],[1.5,.3]]):k?keys(t,[[0,.3],[.25,.7],[.3,0],[2,0]]):.3+.04*Math.sin(t*2.6);
  const aim=(at?keys(t,[[0,.14],[.3,0],[.6,-.03],[1.1,.14]]):vo?keys(t,[[0,.14],[.4,-.85],[.8,-.92],[1.5,.14]]):.14+.02*Math.sin(t*2.6))+kn*1.05;
  const kick=loose>0?Math.exp(-loose*9)*4:0,lean=(at?-.05*pull:vo?-.2*ss(0,.4,t)*(1-ss(.85,1.4,t)):.02*Math.sin(t*2.6))+kn*.34,dx=-kick-(at?pull*2:0)-kn*4,y=k?0:Math.sin(t*2.6)*1.2,w=Math.sin(t*2.6)*3,lag=kick*2;
  c.fillStyle='rgba(8,4,20,.32)';c.beginPath();c.ellipse(dx*.5,85,36,5.5,0,0,TAU);c.fill();if(k)inkPuddle(c,4,58,ss(.8,2.050,t),mm,ss(1.500,2.950,t),t,[[P,3],[Q,2.500],[I,2],[WOOD,1.500],[T,1.600],[G,1]],T,7,ss(2.400,2.850,t));
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(dx,0);
  const b=y+kn*32,X=yy=>(60-yy)*Math.sin(lean)*.8,a=(x,yy)=>[x+X(yy),yy+b*clamp((80-yy)/60)],B=(col,wd,p,s,pr)=>brush(c,col,wd,p.map(q=>[...q]),s+sd,pr);
  // Sharpshooter: a deep cloak with a gold hem
  if(mst){const u=w*.9+lag*2-kick,Z=kn*8;B('#2b4a94'==DK[Q]?'#3f66b8':'#94405a',28,[a(-6,-40),a(-19,-6),a(-27+u*.5,28),[a(-34+u,58)[0]-Z,Math.min(80,a(0,58)[1])]],80,'c');B(GP,4.500,[[a(-49+u,54)[0]-Z,Math.min(79,a(0,55)[1])],[a(-34+u,60)[0]-Z,Math.min(81,a(0,60)[1])],[a(-20+u*.8,58)[0]-Z,Math.min(81,a(0,59)[1])]],81,'a')}
  // quiver
  [[-24,-52,T],[-19,-57,I],[-14,-53,T]].forEach(([x,yy,f],i)=>B(f,5.5,[a(x+5,yy+14),a(x,yy)],50+i,'m'));B(WOOD,14,[a(-12,-38),a(-19,-16),a(-26,6)],53,'m');B(GOLD,4,[a(-21,-33),a(-7,-28)],54,'m');
  // long legs, tall boots
  const h1=a(-5,24),h2=a(6,24),k1=[mix(-13,-12,kn),mix(54,79,kn)],k2=[mix(13,27,kn),mix(54,55,kn)],f1=[mix(-17,-36,kn),mix(79,80,kn)],f2=[mix(16,23,kn),79];
  B(G,9,[h1,k1,f1],5,'a');B(I,10,[h2,k2,f2],6,'a');B(WOOD,10,[[mix(k1[0],f1[0],.35),mix(k1[1],f1[1],.35)],f1],7,'a');B(WOOD,11,[[mix(k2[0],f2[0],.3),mix(k2[1],f2[1],.3)],f2],8,'a');
  B(WOOD,9,[[f1[0]-6,79],[f1[0]+3,79],[f1[0]+15,83]],9,'t');B(WOOD,9,[[f2[0]-6,79],[f2[0]+3,79],[f2[0]+17,83]],10,'t');
  // tunic and a narrow skirt
  B(Q,17,[a(-7,-34),a(-8,-6),a(-11,16),a(-14+w*.3,38)],11,'c');B(P,21,[a(4,-36),a(3,-6),a(4,16),a(5+w*.3,39)],12,'c');B(N,2,[a(-3,14),a(-4+w*.2,36)],13,'t');B(T,7,[a(-15,4),a(0,8),a(15,3)],14,'m');
  // wolf-pelt mantle: short tapering tufts
  [[-20,-24,-27,-12],[-12,-26,-15,-10],[-3,-27,-3,-10],[7,-27,9,-11],[15,-27,21,-15]].forEach(([x,yy,X2,Y2],i)=>B(i%2?I:G,11,[a(x*.75,-41),a(x,yy),a(X2+w*.2,Y2)],16+i,'t'));
  const D=[Math.cos(aim+lean),Math.sin(aim+lean)],S=a(6,-32),bh=[S[0]+D[0]*36,S[1]+D[1]*36],pt=(f,s)=>[bh[0]+D[0]*f-D[1]*s,bh[1]+D[1]*f+D[0]*s];
  const S2=a(-9,-32),twang=loose>0&&loose<.4?Math.sin(loose*70)*3*Math.exp(-loose*9):0,nock=pt(-12-pull*25+twang,0),free=loose>0&&(at?t<.85:vo?t<1.15:1);
  // head
  const h=(x,yy)=>a(x+3+kn*5,yy+kn*3);
  if(V)inkHead(c,B,(x,yy)=>h(x+2,yy-57),1,{V:V[0],m:mm,t,lag,hood:{back:Q,rim:P,trim:T},hair:GOLD,fringe:FRINGE[V],T,shut:k>.12||anim=='idle'&&t%3.1>2.98,fierce:at||vo?pull:0,m});else{
  B(GOLD,17,[h(-9,-72),h(-17,-58),h(-15,-41)],22,'m');B(N,22,[h(-6,-55),h(4,-53),h(13,-54)],23,'m');if(m<.3&&k<.75)dab(c,...h(7,-54),2.7,T);
  B(GOLD,18,[h(-15,-58),h(-11,-71),h(2,-76),h(14,-70)],24,'m');B(GOLD,9,[h(-8,-66),h(4,-67),h(15,-65)],25,'m');B(GOLD,6.5,[h(-6,-68),h(-5,-52),h(-9+w*.4+lag*.5,-36)],26,'t');}
  if(!isDark(V)){B(GOLD,18,[h(-8+lag*.4,-98),h(-8+lag*.2,-89),h(-7,-81)],27,'d');B(T,5,[h(-14,-81),h(-7,-79),h(0,-81)],28,'m');}
  if(mst){B(N,13,[h(-8,-74),h(-17,-88),h(-32,-97+w*.3)],85,'m');B(GP,9,[h(-9,-76),h(-17,-88),h(-30,-96+w*.3)],82,'m');B(GD,1.600,[h(-8,-75),h(-17,-88),h(-28,-95+w*.3)],86,'t');dab(c,...h(-7,-76),4.200,N);dab(c,...h(-7,-76),3,POT)}
  // bow arm, then the bow, then arrow and string, then the hand that draws them
  arm(B,c,S,[mix(S[0],bh[0],.5)-D[1]*3,mix(S[1],bh[1],.5)+D[0]*3],bh,I,T,30,m);
  const bend=pull*5,bow=[pt(-13-bend,-47+bend),pt(-3-bend*.4,-36),pt(3,-17),pt(1,0),pt(3,17),pt(-3-bend*.4,36),pt(-13-bend,47-bend)];if(mst)inkAura(c,bow,'#ffe58a',20);if(m<.05)B(N,9,bow,36,'m');B(mst?GP:WOOD,mst?7:6,bow,37,'a');if(mst){inkGlint(c,bow[1],10,t,0);inkGlint(c,bow[5],8,t,2.400)}B(T,8,[pt(1.5,-7),pt(1.5,7)],38,'m');if(m<.7)dab(c,...bh,4.6*(1-m),I);
  if(m<.2){c.strokeStyle=I;c.lineWidth=1.3;c.beginPath();c.moveTo(...bow[0]);c.lineTo(...(free?pt(-13+twang,0):nock));c.lineTo(...bow[6]);c.stroke()}
  const shaft=(P0,U)=>{const q=(f,s)=>[P0[0]+U[0]*f-U[1]*s,P0[1]+U[1]*f+U[0]*s];if(mst)inkAura(c,[q(30,0),q(58,0)],POT,20);B(I,3.2,[q(0,0),q(28,0),q(52,0)],40,'a');B(T,7,[q(-2,0),q(10,0)],41,'m');c.fillStyle=mst?POT:I;c.beginPath();[q(49,-5),q(62,0),q(49,5),q(52,0)].forEach(z=>c.lineTo(...z));c.fill()};
  if(!free&&m<.3)shaft(nock,D);
  const fly=loose>0&&loose<.48&&!m;if(fly){const v=vo?210:k?170:430,A=k?-1.15:Math.atan2(D[1],D[0]),g=vo||k?190:0,x=bh[0]-10+Math.cos(A)*v*loose,yy=bh[1]+Math.sin(A)*v*loose+g*loose*loose,U=[Math.cos(A)*v,Math.sin(A)*v+2*g*loose],d=Math.hypot(...U);c.globalAlpha=1-ss(.33,.48,loose);
    const tr=[];for(let i=0;i<5;i++){const z=loose*(.15+i*.2);tr.push([bh[0]+Math.cos(A)*v*z,bh[1]+Math.sin(A)*v*z+g*z*z])}B(T,7,tr.reverse(),42,'t');shaft([x,yy],[U[0]/d,U[1]/d]);c.globalAlpha=1}
  const dh=free?pt(-34+ss(.05,.3,loose)*4,2+kn*8):nock,pe=loose>0?Math.max(pull,(k?.7:1)*(1-ss(0,.45,loose))):pull,E0=elbow(...S2,...dh,20,1),E=[mix(E0[0],S2[0]-D[0]*19,pe),mix(E0[1],S2[1]-D[1]*19+5,pe)];arm(B,c,S2,E,dh,I,T,33,m);
  c.restore();if(mm){meltEnd(real,mm,152,4,58);inkDrips(real,4,46,mm,t,[P,T,I])}
}});

for(const V of ['',...'ABCDEF12345678','5M'])GUARDS.push({id:'inkMedic'+V,draw(c,anim,t,foe){
  inkStart(c,'C');const mst=V[1]=='M',PT=mst?ELIXIR:POT,glowC=mst?'255,215,90':'99,219,166';const{T,P,Q}=inkTeam(foe),L=LEN[anim];if(anim!='idle')t=clamp(t,0,L);
  const at=anim=='attack',me=anim=='guard',k=anim=='death'?clamp(t/1.7):0,kn=ss(.1,.4,k)*.7,dd=anim=='death'?t:0,fl=bounce((dd-.5)/.6),m=0,mm=clamp((dd-1.080)/1.050),v=ss(1.500,2.950,dd),MC=[[I,4],[G,2],[T,1.700],[Q,1.300],[WOOD,1.200],[PT,1.200]],sd=Math.floor(t*6)%4*31,g=me?keys(t,[[0,0],[.3,1.08],[.42,1],[1.05,1],[1.5,0]]):0;
  const lean=(at?keys(t,[[0,0],[.3,-.13],[.43,.2],[.6,.16],[1.1,0]]):.02*Math.sin(t*2.6))-g*.06,dx=at?keys(t,[[0,0],[.3,-6],[.43,12],[.6,10],[1.1,0]]):0,y=(k?0:Math.sin(t*2.6)*1.3)-g*3,w=Math.sin(t*2.6)*3;
  const q=at?keys(t-.09,[[0,0],[.3,-6],[.43,12],[.6,10],[1.1,0]]):0,lag=(q-dx)*.9;
  c.fillStyle=`rgba(8,4,20,${.32*(1-mm)})`;c.beginPath();c.ellipse(dx*.5-fl*18,85,38+fl*34,5.5,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,-10,70,ss(1.050,2.050,dd),mm,v,t,MC,T,5,ss(2.400,2.850,dd));
  // the potion on the ground: splash, shards and a spreading puddle
  const F0=[60,79],br=.26;if(k>br){const u=ss(br,br+.3,k),v=clamp((k-br)/.3);c.fillStyle=blend(PT,inkMix(MC),ss(1.500,2.950,dd)*.8);c.globalAlpha=.85;c.beginPath();for(let i=0;i<18;i++){const an=i/18*TAU,rr=1+.14*Math.sin(i*2.3);c.lineTo(F0[0]+2+Math.cos(an)*30*u*rr,83+Math.sin(an)*4.6*u*rr)}c.fill();c.globalAlpha=1;
    for(let i=0;i<9;i++){const an=-PI*(.1+.8*i/8),d=v*(16+rnd(i)*20),x=F0[0]+Math.cos(an)*d,yy=Math.min(83,F0[1]+Math.sin(an)*d*1.5+v*v*46);if(i%2)dab(c,x,yy,(1.5+rnd(i*3)*2)*(1-v*.6),PT);else poly(c,'#e3fff3',x-3,yy+1,x+1,yy-4,x+3,yy+2)}}
  // R tips her over backwards; every point goes through it, so the melt still runs straight down
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(dx,0);const cr=Math.cos(fl*1.46),sr=Math.sin(-fl*1.46),R=([x,y])=>[fl*62+x*cr-(y-83)*sr,83-fl*20+x*sr+(y-83)*cr],M=R;
  const b=y+kn*30,X=yy=>(60-yy)*Math.sin(lean)*.8,a=(x,yy)=>[x+X(yy),yy+b*clamp((80-yy)/60)],B=(col,wd,p,s,pr)=>brush(c,col,wd,p.map(R),s+sd,pr),BR=(col,wd,p,s,pr)=>brush(c,col,wd,p,s+sd,pr);
  B(G,9,[a(-8,58),[-11,79]],5,'a');B(I,9,[a(9,58),[11,79]],6,'a');B(WOOD,9,[[-17,79],[-9,79],[3,83]],9,'t');B(WOOD,9,[[5,79],[13,79],[27,83]],10,'t');
  // a bell-shaped coat and an apron
  B(Q,20,[a(-8,-34),a(-13,-4),a(-20+lag*.2,32),a(-29+w*.4+lag*.6,66)],11,'c');B(I,23,[a(4,-36),a(1,-4),a(-2+lag*.1,32),a(-6+w*.3+lag*.4,67)],12,'c');B(I,20,[a(8,-22),a(11,8),a(17,38),a(22+w*.3+lag*.2,65)],13,'c');
  const X1=mst?'#ecb64f':T;B(X1,5,[a(-40+w*.4+lag*.6,62),a(-6+w*.3+lag*.4,67),a(33+w*.3+lag*.2,62)],14,'a');B(Q,6,[a(-15,2),a(0,6),a(16,1)],15,'m');
  B(X1,6.5,[a(7,20),a(8+w*.1,40)],16,'a');B(X1,6.5,[a(-2.5,30),a(17.5,30)],17,'a');
  // hair, face, cap
  const h=(x,yy)=>a(x+3+g*-1.5,yy);
  if(!isDark(V))B(WOOD,17,[h(-10,-99),h(-10,-90),h(-9,-83)],27,'d');
  if(V)inkHead(c,BR,(x,yy)=>R(h(x+2,yy-57)),1,{V:V[0],m,t,lag,hood:{back:G,rim:I,veil:1},hair:WOOD,fringe:FRINGE[V],T,shut:k>.3||anim=='idle'&&t%3.1>2.98,fierce:at?ss(.1,.3,t)*(1-ss(.7,1,t)):0});else{
  B(WOOD,20,[h(-9,-72),h(-17,-56),h(-13,-40)],22,'m');B(N,22,[h(-6,-54),h(4,-52),h(13,-53)],23,'m');if(k<.42)dab(c,...h(7,-53),2.7,T);
  B(WOOD,17,[h(-15,-60),h(-8,-71),h(4,-74),h(17,-65)],24,'m');B(WOOD,9,[h(12,-68),h(20,-58),h(18,-44)],25,'t');B(WOOD,8,[h(-7,-64),h(-7,-50),h(-10+lag*.3,-38)],26,'t');}
  B(I,14,[h(-17,-76),h(-1,-83),h(17,-75)],28,'m');B(X1,3.4,[h(0,-86),h(0,-76)],29,'a');B(X1,3.4,[h(-5,-81),h(5,-81)],30,'a');
  // Lifebringer: a halo
  if(mst){const C=[],y0=-101+Math.sin(t*2.6)*1.500;for(let i=0;i<=12;i++){const e=i/12*TAU;C.push(h(Math.cos(e)*19,y0+Math.sin(e)*5))}inkAura(c,C.map(R),'#ffe58a',16);B(N,7,C,83,'a');B(GP,4.500,C,84,'a')}
  // satchel, strap and the arm that carries it
  B(WOOD,4,[a(12,-34),a(-6,-8),a(-27,12)],31,'a');const sx=lag*.5+w*.3;B(N,26,[a(-31+sx,11),a(-31+sx,33)],32,'a');B(WOOD,22,[a(-31+sx,13),a(-31+sx,31)],33,'a');B(I,3.4,[a(-31+sx,17),a(-31+sx,28)],34,'a');B(I,3.4,[a(-36+sx,22.5),a(-26+sx,22.500)],35,'a');
  arm(B,c,a(-10,-30),a(-24,-11),a(-30+sx*.6,8),I,T,36,m,M);
  // potion arm
  const ph=at?keys(t,[[0,1.15],[.3,2.6],[.43,1.35],[.6,1.05],[1.1,1.15]]):1.15+g*1.4+Math.sin(t*2.6)*.03-kn*.7,len=at?keys(t,[[0,30],[.3,38],[.43,43],[.6,42],[1.1,30]]):30+g*10,tilt=at?keys(t,[[0,.1],[.3,-.7],[.43,1.5],[.6,1.7],[1.1,.1]]):.1+g*.1+Math.sin(t*2.6)*.05;
  const S=a(9,-30),H=[S[0]+Math.sin(ph)*len,S[1]+Math.cos(ph)*len],E=elbow(...S,...H,22,1);
  const flask=(x,yy,an)=>{const U=[Math.sin(an),-Math.cos(an)],z=(f,s)=>[x+U[0]*f-U[1]*s,yy+U[1]*f+U[0]*s];if(mst){inkAura(c,[z(12,0),z(14,0)],'#ffe58a',46);inkGlint(c,z(20,13),10,t,.6)}dab(c,...z(13,0),13.4,N);B(N,11,[z(18,0),z(33,0)],44,'a');B(PT,23,[z(2.500,0),z(13,0),z(23.500,0)],45,'d');B(I,6.5,[z(22,0),z(30,0)],46,'a');B(WOOD,6.5,[z(29,0),z(34,0)],47,'a');dab(c,...z(16,-5),2,'#e9fff5')};
  if(me&&g>0){const z=c.createRadialGradient(H[0],H[1]-12,3,H[0],H[1]-12,46);z.addColorStop(0,`rgba(${glowC},${clamp(.55*g)})`);z.addColorStop(1,`rgba(${glowC},0)`);c.fillStyle=z;c.fillRect(H[0]-48,H[1]-60,96,96)}
  if(!k||k<.06)flask(...H,tilt);
  arm(B,c,S,E,H,I,T,40,m,M);
  c.restore();if(mm){meltEnd(real,mm,84,-10,70);inkDrips(real,-14,110,mm,t,[I,T,G],40);c=real}
  // potion falling, before it breaks
  if(k>=.06&&k<=br){const u=(k-.06)/(br-.06);flask(mix(37,F0[0]-2,u),mix(-14,F0[1]-6,u*u),.1+u*2.2)}
  // attack: a splash flung from the flask
  if(at&&t>.38&&t<.95){const u=(t-.38)/.57;c.globalAlpha=1-ss(.6,1,u);for(let i=0;i<11;i++){const v=30+rnd(i+4)*42,x=92+dx*.5+v*u*.9,yy=-24-rnd(i*3)*26*u*2.2+(i-5)*2.2+95*u*u;dab(c,x,yy,(2+rnd(i*7)*3.4)*(1-u*.4),i%4?PT:'#e3fff3')}c.globalAlpha=1}
  // Mend: drops of light rise and drift to the unit in front
  if(me&&g>.2)for(let i=0;i<9;i++){const u=(t*.9+i/9)%1,x=34+u*52+Math.sin(u*7+i)*5,yy=-58-Math.sin(u*PI)*26+u*u*48,z=Math.sin(u*PI)*g*(i%3?2.6:4.2);if(z>0){c.fillStyle=i%3?PT:'#e3fff3';if(i%3)dab(c,x,yy,z,PT);else{c.fillRect(x-z,yy-z*.32,z*2,z*.64);c.fillRect(x-z*.32,yy-z,z*.64,z*2)}}}
}});}
