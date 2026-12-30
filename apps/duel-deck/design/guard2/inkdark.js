// The dark face, eight ways, and the hoods that go with it (no hair). F maps face space as in inkface.js.
const isDark=V=>V>'0'&&V<='8';
function inkDark(c,B,F,s,{V,T,shut,fierce=0,m=0,hood:H,t=0,lag=0}){
  const N='#2a2140',al=1,big=1+fierce*.14,sy=shut?.18:1;
  if(H){
    if(H.veil)B(H.back,19,[F(-3,-17),F(-14,-2),F(-17+lag*.4,14),F(-21+lag+Math.sin(t*2.6)*1.500,33)],22,'c');
    else{B(H.back,15,[F(-2,-20),F(-17,-20+lag*.2),F(-33+lag*.8,-9+Math.sin(t*2.6)*1.200)],21,'t');B(H.back,19,[F(0,-17),F(-14,-3),F(-9,19)],22,'m')}
    B(N,27,[F(1,-14),F(2,0),F(2,15)],23,'m')}
  if(al>0){
    c.save();c.fillStyle=c.strokeStyle=T;c.lineCap=c.lineJoin='round';
    const E=(x,y,rx,ry,col=T,o=1)=>{c.globalAlpha=al*o;c.fillStyle=col;c.beginPath();c.ellipse(...F(x,y),rx*s*big,ry*s*big*sy,0,0,TAU);c.fill()};
    const P=(p,o=1)=>{c.globalAlpha=al*o;c.fillStyle=T;c.beginPath();p.forEach(([x,y])=>c.lineTo(...F(x,1+(y-1)*sy*big)));c.closePath();c.fill()};
    const glow=(x,y,r,o)=>{if(shut)o*=.6;const q=F(x,y),g=c.createRadialGradient(...q,0,...q,r*s);g.addColorStop(0,T);g.addColorStop(1,T+'00');c.globalAlpha=al*o;c.fillStyle=g;c.beginPath();c.arc(...q,r*s,0,TAU);c.fill()};
    if(V=='1')E(5,1,3.200,3.200);
    if(V=='2'){E(2,1,2.300,3);E(10,1,1.900,2.800)}
    if(V=='3'){P([[-2.500,-2.500],[5,1.200],[3.500,3],[-.500,2]]);P([[13.500,-2],[8.300,1.200],[9.400,3],[12.500,1.900]])}
    if(V=='4'){P([[-7,.6],[3,-1],[14,.4],[14,1.600],[3,3],[-7,1.400]]);if(!shut)E(5,1,3.200,.7,'#fffaf2',.85)}
    if(V=='5'){glow(4,2,13,.85);E(4,2,1.700,1.700,'#fffaf2',.95)}
    if(V=='7'){c.globalAlpha=al;c.lineWidth=1.600*s;c.beginPath();const p=(...q)=>q.flatMap(z=>F(...z));c.moveTo(...F(4,-13));c.quadraticCurveTo(...p([9,-9],[8.500,-3]));c.quadraticCurveTo(...p([10,0],[12.200,2.600]));c.quadraticCurveTo(...p([12,4.200],[9.500,4.300]));c.quadraticCurveTo(...p([11.600,6.200],[9.300,7.800]));c.quadraticCurveTo(...p([11,10],[8.500,12]));c.quadraticCurveTo(...p([6,14.500],[1,14]));c.stroke();E(3.500,-.5,2.100,2.300)}
    if(V=='8'){const w=Math.sin(t*7)*1.300,W=(y0,x,y,y1,o)=>{c.globalAlpha=al*o;c.fillStyle=T;c.beginPath();c.moveTo(...F(7.500,y0));c.quadraticCurveTo(...F(0,y0-1.500),...F(x,y));c.quadraticCurveTo(...F(1,y1),...F(7.500,y1));c.fill()};if(!shut){W(-1.900,-11,-7+w,1,.6);W(1,-8,3.500-w,3.900,.45)}E(7.500,1,3,3);if(!shut)E(8.100,.5,1.200,1.200,'#fffaf2',.9)}
    c.restore();c.globalAlpha=1;
  }
  if(!H)return;
  // the hood's edge wraps the face: over the crown, down behind, under the chin
  B(H.rim,6.500,[F(11,-19),F(18,-5),F(16,8),F(8,18)],27,'m');B(H.rim,9,[F(-10,13),F(1,20),F(12,13)],24,'m');B(H.rim,12,[F(17,-13),F(8,-20),F(-6,-18),F(-12,-3),F(-9,15)],25,'m');
  if(H.trim&&m<.25)B(H.trim,3*(1-m*4),[F(14,-9),F(7,-14),F(-2,-12),F(-6,-1),F(-3,12)],26,'m');
}
