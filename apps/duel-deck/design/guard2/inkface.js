// Faces for the ink units. F maps face space (centre 0,0, looking right, about 30 wide) onto the head; s is its scale.
DK['#f6cfae']='#b9705a';DK['#f7ead8']='#a58fb0';
function inkHead(c,B,F,s,o){if(isDark(o.V))return inkDark(c,B,F,s,o);
  const{V,hair:H,fringe,T,shut,fierce=0,m=0}=o;
  const side=V=='C',SK=V=='D'?'#f7ead8':'#f6cfae',INK='#2a2140',al=1-ss(0,.4,m);
  const E=(x,y,rx,ry,col,o=1)=>{c.globalAlpha=al*o;c.fillStyle=col;c.beginPath();c.ellipse(...F(x,y),rx*s,ry*s,0,0,TAU);c.fill();c.globalAlpha=1};
  const L=(p,w,col=INK,o=1)=>{const q=p.map(z=>F(...z));c.globalAlpha=al*o;c.strokeStyle=col;c.lineWidth=w*s;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(...q[0]);if(q.length==3)c.quadraticCurveTo(q[1][0]*2-(q[0][0]+q[2][0])/2,q[1][1]*2-(q[0][1]+q[2][1])/2,...q[2]);else q.slice(1).forEach(z=>c.lineTo(...z));c.stroke();c.globalAlpha=1};
  if(H){B(H,17,[F(-3,-16),F(-13,-3),F(-12,14)],22,'m');B(SK,9,[F(-1,10),F(-2,23)],21,'a')}
  if(m)B(SK,20,[F(-8,2),F(2,4),F(11,3)],23,'m');
  if(al>0){
    const O=(side?[[-12,-10],[-2,-21],[11,-19],[15.500,-8],[14,-2],[20.500,4.500],[14,6.500],[16.500,10.500],[13,12.500],[12.500,18.500],[3,19],[-9,9]]:[[-13,-10],[-3,-21],[12,-19],[17,-6],[16.500,5],[13,14],[6,19.500],[-3,17],[-11,8]]).map(z=>F(...z)),n=O.length,mid=(i)=>[(O[i%n][0]+O[(i+1)%n][0])/2,(O[i%n][1]+O[(i+1)%n][1])/2];
    c.save();c.globalAlpha=al;c.beginPath();c.moveTo(...mid(n-1));for(let i=0;i<n;i++)c.quadraticCurveTo(...O[i],...mid(i));c.closePath();c.fillStyle=SK;c.fill();c.lineWidth=1.5*s;c.strokeStyle=DK[SK];c.globalAlpha=al*.8;c.stroke();c.clip();
    // washes: shade at the jaw and under the hair, light on the cheek
    E(-10,7,9,13,DK[SK],.26);E(2,-13,18,8,DK[SK],.3);if(FINE){E(-7,12,6,6,DK[SK],.16);E(8,5,6,4.5,'#fff',.2)}
    if(V!='D'&&V!='F'){E(0,7.500,3.6,2.4,'#e5654f',.32);if(!side)E(14,7,2.6,2.2,'#e5654f',.32)}
    if(V=='E'){const p=F(2,-12),q=F(0,10),g=c.createLinearGradient(...p,...q);g.addColorStop(0,'rgba(42,33,64,.95)');g.addColorStop(.55,'rgba(42,33,64,.85)');g.addColorStop(1,'rgba(42,33,64,0)');c.globalAlpha=al;c.fillStyle=g;c.beginPath();c.arc(...F(2,-2),30*s,0,TAU);c.fill()}
    if(V=='G'){L([[-7,5],[4.500,7.500]],3,T,.9);L([[10.5,7.500],[18,5.500]],3,T,.9)}
    c.restore();
    const f=fierce*1.8,X=side?[9]:[2,11];
    if(V!='F')for(const x of X){const far=!side&&x>8?.82:1,i=x<8||side?1:-1,y=side?-1:1;
      const brow=(h,w,col)=>L([[x-3.4*far,y-h+(i<0?f:-f*.2)],[x,y-h-1.2+f*.35],[x+3.400*far,y-h+(i<0?-f*.2:f)]],w,col);
      if(shut){L([[x-2.8*far,y],[x,y+1.8],[x+2.8*far,y]],1.5,V=='E'?T:INK);continue}
      if(V=='A'){E(x,y,1.75*far,2.400,INK);E(x+.5,y-.9,.6,.7,'#fff');brow(6,1.1,DK[H]||INK)}
      else if(V=='D'){L([[x-3.6*far,y+.5],[x,y-.9],[x+3.6*far,y-.6]],1.500);E(x+.5,y+.6,1.5*far,1.500,INK);brow(6.500,.9)}
      else if(V=='E')E(x,y-.4,1.9*far,2.4,T);
      else{ // a painted eye: white, iris in the team colour, lid and lash
        E(x+.2,y,2.900*far,3.300,'#fffaf2');E(x+.7,y+.2,2*far,2.9,DK[T]);E(x+.7,y+1,1.4*far,1.7,T);E(x+.6,y-.2,.95*far,1.4,INK);E(x+1.400,y-1.2,.75,.8,'#fff');
        L([[x-3.500*far,y-1.4],[x,y-3.9],[x+3.1*far,y-1.900]],1.600);if(H)i>0?L([[x-3.300,y-1.5],[x-4.900,y-2.500]],1.1):L([[x+2.700,y-2],[x+3.900,y-3]],1);brow(7,1.500,DK[H]||INK)}
    }
    // nose and mouth
    const lip='#a8433f';
    if(side)L([[14,11],[11.500,11.900],[9,10.600]],1.300,lip);
    else if(V=='D'){L([[8.600,2],[9.600,5.800],[7.800,6.300]],.9,DK['#f6cfae']);E(7.1,11,1.900,1.200,'#c4423c')}
    else if(V!='F'&&V!='H'){if(V!='A')L([[8.600,4.500],[9.800,6.4],[8.2,6.900]],1,DK[SK]);fierce>.5?L([[5,11.800],[10,11.4]],1.300,lip):L([[4.600,10.800],[7.4,12.6],[10.2,10.800]],1.300,lip)}
  }
  if(V=='H'){B(T,17,[F(-13,7),F(3,13),F(16,8)],37,'m');B(T,9,[F(-10,14),F(3,18),F(12,15)],39,'m');B(T,7,[F(-13,9),F(-19,18),F(-24,27)],38,'t')}
  if(!H)return;
  // hair over the face: a cap swept over the crown, then the fringe
  B(H,13,[F(-15,3),F(-14,-11),F(-2,-20),F(13,-13)],24,'m');
  if(fringe=='round')B(H,10,[F(-11,-9),F(3,-12.500),F(16,-8)],25,'m');
  if(fringe=='side'){B(H,10,[F(-9,-17),F(4,-13),F(14,-6)],25,'m');B(H,6.500,[F(-9,-8),F(-10,6),F(-13,24)],26,'t')}
  if(fringe=='back'){B(H,8,[F(12,-15),F(0,-14),F(-12,-3)],25,'m');E(-7,3,3,4,SK);L([[-7.5,1],[-6,2.500],[-7.200,5]],1,DK[SK])}
  if(fringe=='blunt'){B(H,14,[F(-14,-10),F(0,-11.500),F(16,-10)],25,'m');B(H,8,[F(-10,-9),F(-10.500,6),F(-10,20)],26,'a')}
  if(fringe=='low'){B(H,13,[F(-12,-8),F(3,-10),F(17,-6)],25,'m');B(H,7,[F(-10,-6),F(-12,8),F(-9,22)],26,'t')}
  if(fringe=='part'){B(H,9,[F(4,-19),F(-5,-11),F(-11,6)],25,'m');B(H,7,[F(4,-19),F(12,-13),F(16,-1)],26,'m')}
}
const FRINGE={A:'round',B:'side',C:'back',D:'blunt',E:'low',F:'part',G:'back',H:'side'};
