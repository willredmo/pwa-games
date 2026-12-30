// Ink, second version: a jointed sword arm with a hand, a real blade, a pointed helm and boots. ink.js is the first version, kept as it was.
{// The sword arm turns about the shoulder. ph: which way the hand is from it (0 down, minus is back and over the top), len: how far, sw: the blade's angle.
const SH=[-12,-31],armAt=(anim,t)=>{const p=pose(anim,t),at=anim=='attack',g=p.cr;
  const K=at&&heldKeys({ph:[[0,-5.13],[.3,-2.5],[.43,-4.78],[.6,-4.95],[1.1,-5.13]],len:[[0,31],[.3,36],[.43,43],[.6,42],[1.1,31]],sw:[[0,.95],[.3,-1.55],[.43,1.62],[.6,1.8],[1.1,.95]]}),r=held(-5.13,31,.95);
  const ph=at?keys(t,K.ph):r.ph+.12*g+Math.sin(t*2.6)*.03;
  const len=at?keys(t,K.len):r.len+3*g;
  const sw=at?keys(t,K.sw):r.sw+.25*g+Math.sin(t*2.6)*.04;
  return{x:Math.sin(ph)*len,y:Math.cos(ph)*len,sw}};
for(const V of [...'ABCDEFT',...[...'ABCDEF12345678'].map(f=>'T'+f),'T5M'])GUARDS.push({id:'ink'+V,draw(c,anim,t,foe){
  inkStart(c,V[0]=='T'?'C':V);const{P:CP,Q:CQ}=inkTeam(foe);
  const I='#f4ead9',G='#b9aac4',T=foe?'#ff4f45':'#4aa3ff',KI=V[0]=='T'?CP:I,KG=V[0]=='T'?CQ:G,p=pose(anim,t),mst=V[2]=='M',k=p.k,dd=anim=='death'?t:0,m=0,mm=clamp((dd-.8)/1.350),ks=bounce((dd-.2)/.5),kw=ss(.1,.55,dd)**1.5,sd=Math.floor(t*6)%4*31;
  const q=pose(anim,t-.09),lag=(q.dx-p.dx)*1.2-(q.lean-p.lean)*50,w=Math.sin(t*2.6)*4;
  if(mst)SWAP=GILD;c.fillStyle=`rgba(8,4,20,.32)`;c.beginPath();c.ellipse(p.dx*.6,85,44,6,0,0,TAU);c.fill();
  if(dd)inkPuddle(c,4,62,ss(.6,1.900,dd),mm,ss(1.500,2.950,dd),t,[[KI,3],[KG,2.200],[I,2.500],[T,2],[G,1.500],['#2a2140',.4]],T,3,ss(2.400,2.850,dd));
  const real=c;if(mm)c=meltStart(real);
  c.save();c.translate(p.dx,0);
  const b=p.y+p.cr*9+ss(.3,.9,dd)*15,X=y=>(60-y)*Math.sin(p.lean)*.8,a=(x,y)=>[x+X(y),y+b*clamp((80-y)/70)];
  const B=(col,wd,P,s,pr)=>brush(c,col,wd,P,s+sd,pr);
  // Paladin: a white cape with a gold hem
  if(mst){const u=w*1.200+lag*1.100,hem=[a(-80+u,56),a(-62+u,68),a(-34+u*.8,72)];B('#b3a6bf',30,[a(-10,-39),a(-31+lag*.2,-4),a(-50+u*.5,32),a(-66+u,60)],60,'c');B(WH,34,[a(-8,-39),a(-26+lag*.2,-2),a(-41+u*.5,34),a(-53+u,66)],61,'c');B('#ecb64f',5,hem,62,'a')}
  const shield=()=>{
  // shield: one brushed circle with a wash of colour
  const up=anim=='guard'?keys(t,[[0,0],[.12,-.15],[.3,1.120],[.42,1],[1.050,1],[1.500,0]]):0,cx=30+p.sh*12+X(-2)+ks*14+up*10,cy=mix(b-p.sh*8,79,ks)-up*14,R=30+p.sh*2+up*3,fy=1-.76*ks;
  const ga=c.globalAlpha;c.globalAlpha=.92*Math.max(0,1-m*3);c.fillStyle='#2a2140';c.beginPath();c.ellipse(cx,cy,R*.86,R*fy,0,0,TAU);c.fill();c.globalAlpha=ga;ks>.5?brush(c,T,R*1.7*fy,[[cx-R*.74,cy],[cx,cy],[cx+R*.74,cy]],27,'d'):brush(c,T,R*1.5,[[cx+3,cy-R*.86*fy],[cx,cy],[cx-3,cy+R*.86*fy]],27,'d');
  const C=[];for(let i=0;i<=9;i++){const an=-2.2+i/9*TAU*.955,rr=R+i*.35;C.push([cx+Math.cos(an)*rr*.88,cy+Math.sin(an)*rr*fy])}B(I,10-ks*4.500,C,25,'o');
  B(I,6-ks*2.500,[[cx-9,cy+8*fy],[cx,cy-9*fy],[cx+9,cy+8*fy]],26,'m');
  };if(HOLD&&HOLD.back)slung(c,shield,-50,-6);
  // legs, coat
  B(G,11,[a(-8,30),a(-22,54),[-28-p.r*4,83]],5,'m');B(I,12,[a(8,30),a(22,54),[20+p.r*5,83]],6,'m');
  B(I,11,[[12+p.r*5,79],[22+p.r*5,79],[37+p.r*5,83]],8,'t');B(G,11,[[-36-p.r*4,79],[-26-p.r*4,79],[-11-p.r*4,83]],9,'t');
  // a long coat: three wide pulls of the brush, flaring at the hem
  B(KG,26,[a(-10,-36),a(-17,0),a(-27+w*.4+lag*.3,40),a(-42+w+lag*.6,66)],11,'c');
  B(KI,30,[a(4,-38),a(1,-2),a(-3,36),a(-8+w*.5+lag*.3,62)],12,'c');B(KI,20,[a(10,-20),a(14,14),a(24+w*.3,50)],13,'c');
  B('#2a2140',2.6,[a(2,4),a(0,34),a(-2+w*.4,60)],10,'s');
  B(T,8,[a(-22,2),a(0,7),a(22,1)],14,'m');
  B(T,9,[a(5,-36),a(8+lag*.15+w*.2,-22),a(4+lag*.35+w*.5,-7)],3,'c');B(T,10,[a(-14,-41),a(0,-36),a(17,-40)],4,'m');
  // head: helm in two sweeps, horsetail, one eye
  const h=(x,y)=>a(x+4,y);
  B(T,10,[h(1,-90),[-24+lag*.7+X(-80),-98+b],[-44+lag+w*.6,-78+b],[-46+lag*1.3+w,-50+b]],18,'s');
  B('#2a2140',24,[h(-6,-52),h(4,-50),h(14,-51)],19,'m');
  if(V[1])inkHead(c,B,(x,y)=>h(x*.86+2,y*.86-49),.86,{V:V[1],t,T,shut:k>.1||anim=='idle'&&t%3.1>2.98,fierce:anim=='attack'||anim=='guard'?1:0,m});
  // pointed helm: two pulls down from the tip, a brim, a nose guard
  B(G,19,[h(-13,-43),h(-11,-62),h(-6,-80),h(4,-101)],20,'t');B(I,25,[h(9,-60),h(8,-74),h(6,-88),h(4,-102)],21,'t');
  B(I,7,[h(-23,-60),h(2,-63),h(28,-57)],22,'m');B(I,5,[h(16,-61),h(17,-53),h(16,-44)],23,'t');
  if(m<.3&&!V[1]){c.fillStyle=T;c.beginPath();c.arc(...h(6,-53),2.8,0,TAU);c.fill()}
  if(HOLD&&HOLD.front&&!HOLD.back)shield();
  // sword arm: sleeve, blade, hand, each with a thin dark gap round it so it reads against the coat
  const N='#2a2140',M=armAt(anim,t),[S0,S1]=a(...SH),H0=mix(S0+M.x,S0-13,kw),H1=mix(S1+M.y,S1+35,kw),W0=mix(H0,-30,kw),W1=mix(H1,81,kw*kw),sw=mix(M.sw+p.lean,1.560,kw),s=Math.sin(sw),o=-Math.cos(sw),[E0,E1]=elbow(S0,S1,H0,H1,23,1);
  if(anim=='attack'&&t>.33&&t<.7){const A=[],e=Math.min(t,.425),t0=.31+Math.max(0,t-.45)*.25;for(let i=0;i<=8;i++){const z=armAt(anim,mix(t0,e,i/8));A.push([S0+z.x+Math.sin(z.sw)*62,S1+z.y-Math.cos(z.sw)*62])}c.globalAlpha=.9*(1-ss(.46,.7,t));brush(c,T,15,A.reverse(),2+sd,'k');c.globalAlpha=1}
  const bl=d=>[W0+s*d,W1+o*d],L=[[S0+3,S1-4],[mix(S0,E0,.72),mix(S1,E1,.72)],[E0,E1],[mix(E0,H0,.28),mix(E1,H1,.28)],[mix(E0,H0,.86),mix(E1,H1,.86)]];
  const bk=HOLD&&HOLD.big||1,big=()=>{c.save();c.translate(W0,W1);c.scale(bk,bk);c.translate(-W0,-W1)};
  if(mst)inkAura(c,[bl(10),bl(76)],'#ffe58a');
  if(m<.05)B(N,18.5,L,30,'a');big();if(m<.05)B(N,12.5,[bl(4),bl(30),bl(56),bl(83)],32,'b');
  B(BLADE,8.5,[bl(6),bl(30),bl(55),bl(79)],16,'b');B(mst?GP:'#b9aac4',1.8,[bl(14),bl(34),bl(60)],33,'t');if(mst){inkGlint(c,bl(66),12,t,0);inkGlint(c,bl(34),8,t,2.200)}
  B(T,5,[[W0-s*13,W1-o*13],[W0,W1],[W0+s*7,W1+o*7]],34,'m');c.restore();
  if(HOLD&&HOLD.off&&!dd){const S2=a(13,-29),G2=offAt(S2,bl,slide(anim=='attack',t)),E2=elbow(...S2,...G2,offLen(S2,G2,24),1),L2=[S2,[mix(S2[0],E2[0],.8),mix(S2[1],E2[1],.8)],E2,[mix(E2[0],G2[0],.8),mix(E2[1],G2[1],.8)]];B(N,17,L2,90,'a');B(G,12.5,L2,91,'a');for(const[r,q]of[[7.2,N],[5.6,I]]){c.fillStyle=q;c.beginPath();c.arc(...G2,r,0,TAU);c.fill()}}
  B(I,14,L,15,'a');
  const cf=[mix(E0,H0,.8),mix(E1,H1,.8)],fl=Math.hypot(H0-E0,H1-E1)||1,nx=-(H1-E1)/fl,ny=(H0-E0)/fl;B(T,4.5,[[cf[0]+nx*7,cf[1]+ny*7],cf,[cf[0]-nx*7,cf[1]-ny*7]],36,'m');
  if(m<.7){const H0_=H0,H1_=H1,z=1;c.fillStyle=N;c.beginPath();c.arc(H0_,H1_,7.2*z,0,TAU);c.fill();c.fillStyle=I;c.beginPath();for(let i=0;i<9;i++){const an=i/9*TAU,rr=(5.4+rnd(i+sd)*.7)*z;c.lineTo(H0_+Math.cos(an)*rr,H1_+Math.sin(an)*rr)}c.fill()}
  big();B(T,6,[[W0+s*9-o*12*(1-.6*kw),W1+o*9+s*12*(1-.6*kw)],[W0+s*8,W1+o*8],[W0+s*9+o*12*(1-.6*kw),W1+o*9-s*12*(1-.6*kw)]],17,'m');c.restore();
  if(!(HOLD&&HOLD.front))shield();
  c.restore();if(mm){meltEnd(real,mm,186,4,62);inkDrips(real,0,60,mm,t,[KI,T,I])}
}});}
