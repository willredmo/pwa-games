// Victory moves: three for each unit. A move is a track of the unit's own drawing (P: [when, move, drawing time]), what the
// whole body does (b), and what is drawn around it (fx), all over 0..1. Art space: x -100..100, feet at y 85.
const VD=1.15,bump=(v,a=0,b=1)=>v<=a||v>=b?0:Math.sin(Math.PI*(v-a)/(b-a)),hold=(v,i=.14,o=.84)=>io(v/i)*(1-io((v-o)/(1-o)));
const idle=[[0,'idle',0]],raise=(t,m='attack',pump=0)=>[[0,m,0],[.14,m,t],...(pump?[[.28,m,t-pump],[.42,m,t],[.56,m,t-pump],[.7,m,t]]:[]),[.82,m,t],[1,m,0]],swingAt=(a,b)=>[[0,'attack',0],[a,'attack',.24],[b,'attack',.46],[1,'attack',1.1]];
// whole-body moves
const hops=(n,h)=>v=>{const s=Math.abs(Math.sin(Math.PI*n*v)),l=(1-s)**4*(v>.02&&v<.98?1:0);return{y:-h*s,sy:1+.05*s-.12*l,sx:1-.03*s+.1*l}},
twirl=(n,h=10)=>v=>{const q=io((v-.08)/.72);return{sx:Math.cos(2*Math.PI*n*q),y:-h*bump(v,.08,.8)}},
flip=(dir=1,h=70)=>v=>{const q=io((v-.18)/.5);return{turn:dir*Math.PI*2*q,y:-h*bump(v,.16,.7),sy:1-.16*bump(v,0,.18)-.14*bump(v,.68,.84)}},
bow=(a=.42)=>v=>({r:a*hold(v,.3,.68)}),sway=(n,a)=>v=>({r:a*Math.sin(2*Math.PI*n*v)*hold(v,.1,.9)}),
jig=(n,a,h)=>v=>({r:a*Math.sin(Math.PI*n*v)*hold(v,.08,.92),y:-h*Math.abs(Math.sin(Math.PI*n*v)),x:12*Math.sin(Math.PI*n*v)*hold(v,.08,.92)}),
leap=(h=60)=>v=>({y:-h*bump(v,.14,.52),sy:1-.17*bump(v,0,.16)-.24*bump(v,.51,.72),sx:1+.1*bump(v,0,.16)+.16*bump(v,.51,.72)}),
both2=(...f)=>v=>f.reduce((o,g)=>{const q=g(v);return{y:o.y+(q.y||0),x:o.x+(q.x||0),r:o.r+(q.r||0),sx:o.sx*(q.sx??1),sy:o.sy*(q.sy??1),turn:o.turn+(q.turn||0),a:o.a*(q.a??1)}},{y:0,x:0,r:0,sx:1,sy:1,turn:0,a:1});
// what flies around them
const star=(c,x,y,r,col='#fff')=>{if(r<=0)return;c.fillStyle=col;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.24:r;c.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}c.fill()},
glint=(x,y,at,r=20)=>(c,v)=>star(c,x,y,r*bump(v,at,at+.26)),
coin=(c,x,y,r,spin)=>{c.save();c.translate(x,y);c.scale(Math.max(.15,Math.abs(Math.cos(spin))),1);c.fillStyle='#8a4f16';c.beginPath();c.arc(0,0,r+1.6,0,7);c.fill();c.fillStyle=COL.gold;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle='#fff1b8';c.beginPath();c.arc(-r*.25,-r*.25,r*.35,0,7);c.fill();c.restore()},
heart=(c,x,y,r)=>{c.fillStyle='#ff8fb8';c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-r*1.7,y-r*.2,x-r*.8,y-r*1.4,x,y-r*.4);c.bezierCurveTo(x+r*.8,y-r*1.4,x+r*1.7,y-r*.2,x,y+r);c.fill()},
note=(c,x,y,r)=>{c.fillStyle=c.strokeStyle=COL.gold;c.lineWidth=r*.32;c.beginPath();c.ellipse(x,y,r*.6,r*.45,-.3,0,7);c.fill();c.beginPath();c.moveTo(x+r*.5,y);c.lineTo(x+r*.5,y-r*1.7);c.lineTo(x+r*1.2,y-r*1.2);c.stroke()},
/** Things thrown up from a point that fall back down. */
toss=(x,y,n,at,draw,o={})=>(c,v)=>{for(let i=0;i<n;i++){const t=(v-at-i*(o.gap??.03))/(o.life||.6);if(t<=0||t>=1)continue;const vx=(rnd(i*3.7+n)-.5)*(o.w||120)+(o.dx||0),h=(o.h||80)*(.7+.5*rnd(i*5.1));c.save();c.globalAlpha=1-io((t-.75)/.25);draw(c,x+vx*t,y-h*4*t*(1-t)*.9+(o.fall??60)*t*t,i,t);c.restore()}},
coins=(x,y,n,at,o)=>toss(x,y,n,at,(c,X,Y,i,t)=>coin(c,X,Y,6+2*rnd(i),t*12+i),o),
bits=(x,y,n,at,cols,o)=>toss(x,y,n,at,(c,X,Y,i,t)=>{c.translate(X,Y);c.rotate(t*9+i);c.fillStyle=cols[i%cols.length];c.fillRect(-4,-2.5,8,5)},o),
rise=(n,x,w,y,draw,at=.1)=>(c,v)=>{for(let i=0;i<n;i++){const t=(v-at-i*.08)/.55;if(t<=0||t>=1)continue;c.save();c.globalAlpha=Math.min(1,t*6)*(1-io((t-.6)/.4));draw(c,x+(rnd(i*2.3)-.5)*w+7*Math.sin(t*7+i),y-62*out(t),i,t);c.restore()}},
/** Dust along the ground where something heavy lands. */
quake=(at,big=1)=>(c,v)=>{const t=(v-at)/.42;if(t<=0||t>=1)return;c.save();c.globalAlpha=.85*(1-t);c.fillStyle='#d9cbe8';for(let i=0;i<10;i++){const s=i%2?1:-1,q=(24+rnd(i)*64)*out(t)*big+22;c.beginPath();c.arc(s*q,84-rnd(i+3)*16*out(t),(4+6*rnd(i+7))*big*(1-t*.6),0,7);c.fill()}c.strokeStyle='#fff';c.lineWidth=3*(1-t);c.beginPath();c.ellipse(0,85,(20+90*out(t))*big,(4+9*out(t))*big,0,0,7);c.stroke();c.restore()},
rays=(x,y,col,at=.1,to=.95,r=120)=>{const f=(c,v)=>{const a=hold((v-at)/(to-at),.25,.7);if(v<at||v>to)return;c.save();c.globalAlpha=.34*a;c.translate(x,y);c.rotate(v*.9);c.fillStyle=col;for(let i=0;i<10;i++){c.rotate(Math.PI/5);c.beginPath();c.moveTo(0,0);c.lineTo(-13,-r*(.8+.2*a));c.lineTo(13,-r*(.8+.2*a));c.fill()}c.restore()};f.back=1;return f},
burst=(x,y,at,col,r=44)=>(c,v)=>{const t=(v-at)/.4;if(t<=0||t>=1)return;c.save();c.strokeStyle=c.fillStyle=col;c.lineCap='round';c.lineWidth=4*(1-t);for(let i=0;i<12;i++){const a=i*Math.PI/6+x,q=r*out(t),p=r*out(t*.6-.05);c.beginPath();c.moveTo(x+Math.cos(a)*p,y+Math.sin(a)*p+t*t*14);c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q+t*t*14);c.stroke()}star(c,x,y,26*(1-t),'#fff');c.restore()},
shout=(x,y,at,to)=>(c,v)=>{if(v<at||v>to)return;c.save();c.strokeStyle='#fff';c.lineWidth=4;c.lineCap='round';for(let i=0;i<3;i++){const q=((v-at)*5+i/3)%1;c.globalAlpha=1-q;c.beginPath();c.arc(x,y,16+34*q,-.65,.65);c.stroke()}c.restore()},
puff=(x,y,at)=>(c,v)=>{const t=(v-at)/.36;if(t<=0||t>=1)return;c.save();c.globalAlpha=.9*(1-t);c.fillStyle='#8d86c9';for(let i=0;i<9;i++){const a=i*.7+1,q=46*out(t)*(.6+.5*rnd(i));c.beginPath();c.arc(x+Math.cos(a)*q*.7,y+Math.sin(a)*q,15*(1-t*.5)*(.6+.6*rnd(i+4)),0,7);c.fill()}c.restore()};
const confetti=['#4aa3ff','#ffc24a','#f4ead9','#ff8fb8','#63dba6'];

const CLASSES={Defense:['guard','bulwark','squire','knight','sentinel'],Attack:['striker','berserker','lancer','skirmisher','archer'],Support:['herald','medic','warden','acolyte','beacon'],Trade:['merchant','hoarder','bounty','taxman','golem']};
Object.assign(NAME,{bulwark:'Bulwark',squire:'Squire',sentinel:'Sentinel',lancer:'Lancer',skirmisher:'Skirmisher',herald:'Herald',warden:'Warden',acolyte:'Acolyte',beacon:'Beacon',merchant:'Merchant',hoarder:'Hoarder',bounty:'Bounty hunter',taxman:'Tax collector',golem:'Golden golem'});
const still0=()=>({}),shield3=[[0,'guard',0],[.12,'guard',.3],[.26,'guard',.1],[.4,'guard',.3],[.54,'guard',.1],[.68,'guard',.32],[.82,'guard',.32],[1,'guard',0]];
// [name, what it does, track, body, effects, sounds]
const VIC={
guard:[['Sword high','Raises the sword and pumps it.',raise(.2,'attack',.09),hops(2,9),[glint(-52,-62,.3),glint(-52,-62,.58)],[[.05,'cheer']]],
  ['Shield drum','Beats the shield three times.',shield3,sway(1.5,.05),[glint(44,-2,.1,26),glint(44,-2,.38,26),glint(44,-2,.66,32)],[[.12,'strike',0],[.44,'strike',1],[.76,'strike',2]]],
  ['Cape turn','A full turn, cape flying.',idle,twirl(1,14),[quake(.76,.6)],[[.08,'swish'],[.9,'step']]]],
bulwark:[['Hammer slam','Lifts the hammer high and slams it down.',[[0,'attack',0],[.3,'attack',.2],[.48,'attack',.2],[.6,'attack',.56],[.8,'attack',.6],[1,'attack',1.1]],v=>({y:-10*bump(v,.25,.58),sy:1-.09*bump(v,.58,.76)}),[quake(.6,1.2)],[[.4,'swish'],[.69,'slam']]],
  ['Ground shaker','One heavy jump. The floor feels it.',idle,leap(38),[quake(.52,1.35)],[[.6,'slam']]],
  ['Slow nod','Rocks side to side like a bell tower.',idle,jig(4,.09,5),[],[[.25,'step'],[.55,'step'],[.85,'step']]]],
squire:[['Too excited','Sword up, bouncing on the spot.',raise(.24,'guard'),hops(4,24),[],[[.05,'cheer']]],
  ['Cartwheel','Goes right over and lands it.',idle,flip(1,58),[quake(.7,.6)],[[.2,'swish'],[.8,'step']]],
  ['Practice swing','Two quick swings at nobody.',[[0,'attack',0],[.16,'attack',.26],[.26,'attack',.55],[.44,'attack',1],[.5,'attack',.05],[.62,'attack',.26],[.72,'attack',.55],[1,'attack',1.1]],hops(2,7),[],[[.22,'swish'],[.75,'swish']]]],
knight:[['Royal bow','A deep, proud bow.',idle,bow(.4),[],[[.15,'cheer']]],
  ['Hero light','Stands tall while light turns behind.',idle,v=>({y:-7*hold(v),sy:1+.03*hold(v)}),[rays(0,-15,'#ffdf8a'),glint(32,-72,.35,26)],[[.05,'cheer']]],
  ['Sword flourish','One wide swing into a full turn.',swingAt(.2,.34),twirl(1,8),[],[[.25,'swish'],[.5,'swish']]]],
sentinel:[['Mirror flash','Catches the light in its mirror shield.',idle,v=>({r:-.06*hold(v)}),[rays(47,17,'#cfe8ff',.12,.95,110),glint(47,10,.3,40)],[[.3,'count',2]]],
  ['Tower stomp','Stomps one foot, then the other.',idle,jig(4,.1,9),[quake(.25,.7),quake(.5,.7),quake(.75,.7)],[[.28,'slam'],[.57,'slam'],[.86,'slam']]],
  ['About turn','A slow, square turn.',idle,twirl(1,2),[quake(.8,.7)],[[.1,'step'],[.35,'step'],[.6,'step'],[.9,'step']]]],
striker:[['Blade flourish','Two fast cuts in the air.',[[0,'attack',0],[.14,'attack',.28],[.26,'attack',.58],[.42,'attack',1],[.46,'attack',.05],[.6,'attack',.28],[.72,'attack',.58],[1,'attack',1.1]],hops(2,10),[],[[.18,'swish'],[.72,'swish']]],
  ['Backflip','Straight over backwards.',idle,flip(-1,78),[quake(.7,.6)],[[.2,'swish'],[.8,'step']]],
  ['Blade to the sky','Points the blade up and holds.',raise(.3),v=>({y:-8*hold(v),r:-.06*hold(v)}),[glint(-16,-84,.35,28)],[[.05,'cheer']]]],
berserker:[['Roar','Axe up, shaking with a roar.',raise(.18),v=>({x:3*Math.sin(v*95)*hold(v,.2,.8),y:-5*hold(v),r:-.05*hold(v)}),[shout(38,-42,.2,.85)],[[.15,'lost']]],
  ['Headbang','Head and horns, up and down.',idle,v=>({r:.17*Math.abs(Math.sin(Math.PI*4*v))*hold(v,.05,.95),y:-4*Math.abs(Math.cos(Math.PI*4*v))}),[],[[.14,'strike',0],[.42,'strike',0],[.7,'strike',0],[.98,'strike',0]]],
  ['Axe drop','Jumps and buries the axe in the floor.',swingAt(.36,.52),leap(50),[quake(.53,1.1)],[[.35,'swish'],[.6,'slam']]]],
lancer:[['Spear salute','Leans back and points the spear up.',idle,v=>({r:-.42*hold(v,.22,.76)}),[glint(66,-34,.4,24)],[[.05,'cheer']]],
  ['Triple jab','Three quick pokes at the air.',[[0,'attack',0],[.1,'attack',.28],[.18,'attack',.45],[.3,'attack',.28],[.4,'attack',.45],[.52,'attack',.28],[.62,'attack',.45],[.78,'attack',.62],[1,'attack',1.1]],still0,[],[[.18,'count',0],[.44,'count',1],[.7,'count',2]]],
  ['March','Marches on the spot, chin up.',idle,v=>({y:-9*Math.abs(Math.sin(Math.PI*4*v)),r:-.05*hold(v)}),[],[[.14,'step'],[.42,'step'],[.7,'step'],[.98,'step']]]],
skirmisher:[['Smoke trick','Gone in smoke, back on the other side.',idle,v=>({a:v<.22?1-io((v-.12)/.1):v<.55?0:io((v-.55)/.1),x:v<.4?0:46*(1-io((v-.76)/.24)),sx:v>.4&&v<.8?-1:1}),[puff(0,20,.1),puff(46,20,.5)],[[.12,'swish'],[.6,'swish']]],
  ['Knife juggle','Throws a knife up and catches it.',idle,hops(1,5),[(c,v)=>{if(v<.12||v>.86)return;const t=(v-.12)/.74;c.save();c.translate(mx(52,58,t),8-470*t*(1-t));c.rotate(t*Math.PI*6);c.fillStyle='#63321f';c.fillRect(-3,2,6,13);c.fillStyle='#fbf7ee';c.beginPath();c.moveTo(-4,2);c.lineTo(4,2);c.lineTo(0,-20);c.fill();c.restore()},glint(45,8,.82,18)],[[.12,'swish'],[.98,'count',2]]],
  ['Double flip','Two flips in one jump.',idle,v=>{const q=io((v-.16)/.56);return{turn:Math.PI*4*q,y:-96*bump(v,.14,.74),sy:1-.18*bump(v,0,.16)-.14*bump(v,.72,.86)}},[quake(.74,.5)],[[.16,'swish'],[.45,'swish'],[.85,'step']]]],
archer:[['Sky shot','Shoots straight up. It bursts overhead.',[[0,'guard',0],[.42,'guard',.72],[.56,'guard',.95],[.8,'guard',1.1],[1,'guard',1.5]],still0,[burst(58,-124,.52,'#ffc24a',42),burst(-46,-112,.6,'#8fe0ff',32)],[[.5,'swish'],[.72,'heal',2]]],
  ['Curtsey','A light bow with the bow held out.',idle,v=>({r:.2*hold(v,.3,.68),y:0,sy:1-.09*hold(v,.3,.68)}),[],[[.15,'cheer']]],
  ['Twirl','Spins twice on her toes.',idle,twirl(2,16),[],[[.1,'swish'],[.5,'swish']]]],
herald:[['Fanfare','Plays a call to the whole row.',raise(.35,'guard'),v=>({r:-.08*hold(v)}),[rise(5,76,40,-42,(c,x,y,i)=>note(c,x,y,10))],[[.1,'cheer'],[.5,'cheer']]],
  ['Confetti horn','Blows confetti out of the trumpet.',[[0,'attack',0],[.24,'attack',.3],[.36,'attack',.44],[.72,'attack',.6],[1,'attack',1.1]],still0,[bits(74,-2,22,.32,confetti,{w:120,dx:20,h:90,gap:.007,life:.62})],[[.38,'slam'],[.5,'heal',2]]],
  ['Swing time','Sways and plays.',raise(.35,'guard'),jig(4,.09,8),[rise(4,76,50,-42,(c,x,y,i)=>note(c,x,y,9))],[[.1,'heal',0],[.35,'heal',1],[.6,'heal',2],[.85,'heal',1]]]],
medic:[['To your health','Lifts the potion, bubbles rise.',raise(.22,'guard'),v=>({y:-5*hold(v)}),[rise(7,40,44,-62,(c,x,y,i)=>{c.fillStyle=COL.green;c.beginPath();c.arc(x,y,3+4*rnd(i),0,7);c.fill()})],[[.1,'heal',0],[.3,'heal',1],[.5,'heal',2]]],
  ['Happy hops','Little hops, little hearts.',idle,hops(3,18),[rise(5,0,110,-50,(c,x,y,i)=>heart(c,x,y,8))],[[.1,'count',0],[.45,'count',1],[.8,'count',2]]],
  ['Twirl','A slow turn, robe swinging.',idle,twirl(1,10),[glint(-46,-52,.4,18),glint(50,-20,.6,18)],[[.1,'swish'],[.6,'heal',2]]]],
warden:[['Fireworks','The staff throws up three sparks.',raise(.12,'attack'),v=>({y:-5*hold(v)}),[burst(62,-122,.2,'#8fe0ff',42),burst(-66,-86,.38,'#ffc24a',34),burst(92,-66,.54,'#ff8fb8',34)],[[.25,'heal',0],[.46,'heal',1],[.65,'heal',2]]],
  ['Float','Rises off the floor on a ring of light.',idle,v=>({y:-34*hold(v,.3,.7)+3*Math.sin(v*16)*hold(v)}),[(c,v)=>{const h=hold(v,.2,.8);c.save();c.globalAlpha=h;c.strokeStyle='#8fe0ff';for(let i=0;i<3;i++){c.lineWidth=4-i;c.beginPath();c.ellipse(0,86-i*8*h,(56-i*12)*h,(11-i*2)*h,0,0,7);c.stroke()}c.restore()}],[[.05,'rise']]],
  ['Wise bow','Leans on the staff and bows, hat and all.',idle,bow(.28),[glint(28,-20,.45,18)],[[.15,'cheer']]]],
acolyte:[['Cheers!','Mug up, foam everywhere.',raise(.22,'guard'),hops(1,12),[toss(48,-40,12,.16,(c,x,y,i)=>{c.fillStyle=i%2?'#ffc4dc':'#ff8fb8';c.beginPath();c.arc(x,y,4+3*rnd(i),0,7);c.fill()},{w:100,h:52,gap:.01,life:.5})],[[.15,'count',1],[.25,'cheer']]],
  ['Big gulp','Leans right back, then one bubble.',raise(.16,'guard'),v=>({r:-.3*hold(v,.25,.6)+.07*bump(v,.74,.9)}),[(c,v)=>{const t=(v-.74)/.26;if(t<=0)return;c.save();c.globalAlpha=1-io((t-.5)/.5);c.strokeStyle='#ffc4dc';c.lineWidth=3;c.beginPath();c.arc(40+20*t,-46-40*t,7+7*t,0,7);c.stroke();c.restore()}],[[.3,'drop'],[.45,'drop'],[.6,'drop'],[.86,'count',2]]],
  ['Tavern jig','Dances from foot to foot.',idle,jig(6,.13,14),[],[[.1,'step'],[.29,'step'],[.48,'step'],[.67,'step'],[.86,'step']]]],
beacon:[['Great light','The lantern swells and fills the row.',raise(.2),v=>({y:-5*hold(v)}),[rays(44,-46,'#ffe08a',.08,.96,140)],[[.05,'rise']]],
  ['Lantern swing','Swings the light from side to side.',idle,sway(2,.15),[(c,v)=>{c.save();c.globalAlpha=.3*hold(v);const g=c.createRadialGradient(44,-8,0,44,-8,72);g.addColorStop(0,'#ffe08a');g.addColorStop(1,'#ffe08a00');c.fillStyle=g;c.beginPath();c.arc(44,-8,72,0,7);c.fill();c.restore()}],[[.2,'heal',0],[.5,'heal',1],[.8,'heal',2]]],
  ['Fireflies','Small lights drift out of the lantern.',idle,v=>({y:-3*hold(v)}),[rise(12,20,150,10,(c,x,y,i,t)=>{c.fillStyle='#fff0b0';c.shadowColor='#ffc24a';c.shadowBlur=14;c.beginPath();c.arc(x,y-20*t,3+2*rnd(i),0,7);c.fill()},.02)],[[.1,'heal',0],[.4,'heal',2]]]],
merchant:[['Coin toss','Throws the purse up in a shower of coins.',raise(.28),hops(1,8),[coins(14,-66,9,.18,{w:150,h:54,gap:.012})],[[.2,'count',0],[.35,'count',1],[.5,'count',2]]],
  ['Pack bounce','Hops, and the pack spills a little.',idle,hops(3,17),[coins(-52,-22,6,.12,{w:70,dx:-18,h:44,gap:.1,life:.42})],[[.2,'count',0],[.55,'count',1],[.9,'count',2]]],
  ['Pleasure doing business','A small, friendly bow.',idle,bow(.26),[glint(38,36,.42,18)],[[.15,'cheer']]]],
hoarder:[['Piggy in the air','Holds the piggy bank high under falling coins.',raise(.28),hops(2,8),[(c,v)=>{for(let i=0;i<8;i++){const t=(v-.12-i*.05)/.45;if(t>0&&t<1)coin(c,(rnd(i*7)-.5)*130,mx(-115,82,t*t),7,t*11+i)}}],[[.2,'count',0],[.4,'count',1],[.6,'count',2]]],
  ['Belly bounce','Bounces like a ball.',idle,v=>{const s=Math.abs(Math.sin(Math.PI*3*v)),l=(1-s)**3*(v>.02&&v<.98?1:0);return{y:-28*s,sy:1+.08*s-.22*l,sx:1-.05*s+.2*l}},[],[[.36,'drop'],[.74,'drop'],[1.1,'drop']]],
  ['Snuggle','Rocks the piggy bank to sleep.',idle,sway(1.5,.1),[rise(4,12,70,-52,(c,x,y,i)=>heart(c,x,y,8))],[[.15,'heal',0],[.5,'heal',1]]]],
bounty:[['Paid','Flips a coin and catches it.',idle,v=>({r:-.04*hold(v)}),[(c,v)=>{const t=(v-.1)/.7;if(t>0&&t<1)coin(c,66,4-440*t*(1-t),9,t*24)},glint(66,4,.74,18)],[[.1,'count',2],[.92,'count',1]]],
  ['Hat tip','A slow nod under the hat.',idle,bow(.24),[],[[.15,'cheer']]],
  ['Case closed','Slashes a cross in the air.',swingAt(.16,.3),still0,[(c,v)=>{const f=1-io((v-.75)/.25);c.save();c.globalAlpha=f;c.translate(80,-76);const s=(a,b,t0)=>stroke(c,a,{x:0,y:0},b,11,COL.red,0,out((v-t0)/.12),3);if(v>.3)s({x:-24,y:-24},{x:24,y:24},.3);if(v>.44)s({x:24,y:-24},{x:-24,y:24},.44);c.restore()}],[[.33,'swish'],[.5,'stamp']]]],
taxman:[['Signed','Draws a big tick in the air.',[[0,'attack',0],[.2,'attack',.3],[.5,'attack',.45],[.8,'attack',.6],[1,'attack',1.1]],still0,[(c,v)=>{const f=1-io((v-.78)/.22);c.save();c.globalAlpha=f;c.translate(20,-44);c.lineCap=c.lineJoin='round';const t=io((v-.22)/.26),d=t*3;for(const[w,col]of[[13,COL.ink],[8,COL.green]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(42,-52);if(t>0){c.lineTo(42+Math.min(1,d)*14,-52+Math.min(1,d)*16);if(d>1)c.lineTo(56+(d-1)/2*30,-36-(d-1)/2*40);c.stroke()}}c.restore()}],[[.25,'swish'],[.5,'stamp']]],
  ['Stiff bow','Exactly forty-five degrees.',idle,v=>({r:.5*cl(Math.min((v-.15)/.12,(.8-v)/.12))}),[],[[.18,'step'],[.85,'step']]],
  ['Paperwork','Throws the forms in the air.',raise(.3),hops(1,12),[toss(-20,-30,9,.14,(c,x,y,i,t)=>{c.translate(x,y);c.rotate(Math.sin(t*8+i)*.7);c.fillStyle='#fbf7ee';c.fillRect(-8,-10,16,20);c.fillStyle='#b3a6bf';for(let k=0;k<3;k++)c.fillRect(-5,-6+k*5,10,1.6)},{w:150,h:84,gap:.02,life:.7})],[[.15,'page'],[.3,'cheer']]]],
golem:[['Flex','Swells up and shines.',raise(.3,'guard',.12),v=>({sx:1+.06*hold(v),sy:1+.04*hold(v)}),[glint(-44,-28,.2,24),glint(48,4,.42,24),glint(-20,52,.62,20)],[[.1,'strike',0],[.4,'strike',1],[.7,'strike',2]]],
  ['Cannonball','Jumps, lands, and shakes gold loose.',idle,leap(62),[quake(.52,1.4),coins(0,76,8,.53,{w:300,h:52,fall:6,gap:.004,life:.44})],[[.6,'slam'],[.68,'count',2]]],
  ['Heavy dance','A slow, happy rock from side to side.',idle,jig(4,.13,11),[],[[.28,'slam'],[.86,'slam']]]]};

const trackAt=(P,v)=>{let i=0;while(i<P.length-1&&v>=P[i+1][0])i++;const a=P[i],b=P[i+1];return[a[1],b&&b[1]==a[1]?mx(a[2],b[2],io((v-a[0])/(b[0]-a[0]))):a[2]]};
/** One unit doing one victory move, feet at (0,85) in the current space. v: 0..1, past the end it stands. */
function victory(c,key,n,v,T,foe=0,fx=true){
  const[, ,P,b,E]=VIC[key][n],on=v>0&&v<1,q={x:0,y:0,r:0,sx:1,sy:1,turn:0,a:1,...(on?b(v):{})};let[m,t]=on?trackAt(P,v):['idle',T];if(m=='idle')t=T;
  const go=back=>on&&fx&&E.forEach(f=>{if(!!f.back==back){c.save();f(c,v);c.restore()}});go(true);
  // The shadow stays on the floor, smaller the higher they are, whatever the body does.
  const lift=cl(1+q.y/150,.45);c.fillStyle=`rgba(8,4,20,${.34*lift*(q.a>.5?1:q.a*2)})`;c.beginPath();c.ellipse(q.x,86,38*lift,6*lift,0,0,7);c.fill();window.NO_SHADOW=true;
  if(q.a>.01){c.save();c.globalAlpha*=q.a;c.translate(q.x,q.y+85);c.rotate(q.r);c.translate(0,-78);c.rotate(q.turn);c.translate(0,78);const sx=Math.abs(q.sx)<.06?.06*(q.sx<0?-1:1):q.sx;c.scale(sx,q.sy);c.translate(0,-85);INK_UNITS[IDS[key]](c,m,t,foe);c.restore()}
  window.NO_SHADOW=false;go(false);
}
function vicFrame(c,key,n,u,T){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#35589a');g.addColorStop(1,COL.pd);c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.translate(W/2,266);c.scale(1.02,1.02);c.translate(0,-85);victory(c,key,n,u/VD,T);c.restore();
}
