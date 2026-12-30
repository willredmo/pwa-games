// Low-poly: a real 3D model built from a few turned shapes, flat-lit on the GPU. No model file.
{const mul=(a,b)=>{const o=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];return o};
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],RX=a=>{const s=Math.sin(a),c=Math.cos(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]},RY=a=>{const s=Math.sin(a),c=Math.cos(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]},RZ=a=>{const s=Math.sin(a),c=Math.cos(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]},M=(...m)=>m.reduce(mul);
const bone=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=Math.hypot(x,z),l=Math.hypot(h,y);return[M(T(...a),RY(Math.atan2(x,z)),RX(Math.atan2(h,y))),l]};
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
let st,V=[],R={};
const tri=(a,b,c,k)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];[a,b,c].forEach(p=>V.push(...p,...n,...k))};
const part=(n,f)=>{const s=V.length/9;f();R[n]=[s,V.length/9-s]};
// turn a profile [radius,height,...] around the y axis
const turn=(col,n,P,sx=1,sz=1,x=0,z=0,off=.5)=>{const k=hex(col),pt=(i,j)=>{const a=(j+off)/n*TAU;return[x+Math.sin(a)*P[i]*sx,P[i+1],z+Math.cos(a)*P[i]*sz]};
  for(let i=0;i<P.length-2;i+=2)for(let j=0;j<n;j++){const a=pt(i,j),b=pt(i,j+1),c=pt(i+2,j+1),d=pt(i+2,j);if(P[i])tri(a,b,c,k);if(P[i+2])tri(a,c,d,k)}
  [[0,1],[P.length-2,0]].forEach(([i,f])=>{if(P[i])for(let j=1;j<n-1;j++)f?tri(pt(i,0),pt(i,j+1),pt(i,j),k):tri(pt(i,0),pt(i,j),pt(i,j+1),k)})};
const slab=(col,P,z0,z1,bev=0)=>{const k=hex(col),n=P.length/2,cx=P.reduce((s,v,i)=>i%2?s:s+v,0)/n,cy=P.reduce((s,v,i)=>i%2?s+v:s,0)/n,q=(i,z,b)=>[mix(P[i%n*2],cx,b),mix(P[i%n*2+1],cy,b),z];for(let i=0;i<n;i++){tri([cx,cy,z1+bev*18],q(i,z1,bev),q(i+1,z1,bev),k);tri([cx,cy,z0],q(i+1,z0,0),q(i,z0,0),k);tri(q(i,z0,0),q(i+1,z0,0),q(i+1,z1,bev),k);tri(q(i,z0,0),q(i+1,z1,bev),q(i,z1,bev),k)}};
function build(foe){
  const [A,B,C]=foe?['#d8473f','#96283a','#ffd9a0']:['#3b7de0','#24509f','#fff0cf'],S='#c9d2e6',SD='#8b96b4',G='#f0b84a',L='#7a4a34',f=foe?'f':'p';
  part('leg'+f,()=>{turn('#3d3459',6,[7,0,7,24,9,34]);turn(L,6,[8.5,-2,8,16,9,18]);slab(L,[-7,-2,7,-2,6,8,-6,8],-4,15)});
  part('body'+f,()=>{turn(B,8,[25,30,23,40],1,.8);turn(A,8,[24,38,18,64,23,88,14,100],1,.76);turn(L,8,[19.5,60,19.5,67],1,.8);slab(G,[-5,59,5,59,5,68,-5,68],13,18);
    slab(C,[-6,30,6,30,6,58,-6,58],12,20.5);turn(S,8,[29,82,25,93,13,102,9,104],1,.76)});
  part('head'+f,()=>{turn('#f0b48a',7,[8,-2,12,4,12.5,16]);turn('#a8552f',7,[4,-7,10,-1,13.2,5,13.2,8],1,1.02,0,.8);slab('#2b1b2e',[-7,10,-3,10,-3,13.5,-7,13.5],10,13.4);slab('#2b1b2e',[7,13.5,3,13.5,3,10,7,10],10,13.4);
    turn(G,8,[16,14,16,19]);turn(S,8,[15.5,19,14.5,29,8,41,0,50]);slab(SD,[-2.6,3,2.6,3,2.6,19,-2.6,19],12,17);turn(SD,8,[15.2,2,15.6,15],1,.72,0,-4)});
  part('cape'+f,()=>{slab(B,[-20,0,-26,-34,-31,-72,-10,-78,10,-74,31,-80,26,-34,20,0],3,-2,-.12)});
  part('arm'+f,()=>{turn(A,6,[7.5,0,7,.5,5.5,1])});part('hand'+f,()=>{turn(L,6,[3,-6,6.5,-2,6,4,3,7])});
  part('sword'+f,()=>{turn(L,5,[2.4,-10,2.4,8]);turn(G,5,[0,-15,4,-12,2,-8]);slab(G,[-13,7,13,7,11,12,-11,12],-3,3);slab('#eef3ff',[-5,12,5,12,4.6,58,0,70,-4.6,58],-.4,.4,.02)});
  part('shield'+f,()=>{const P=[-21,30,-23,-14,0,-42,23,-14,21,30,0,36];slab(G,P,-3,0);slab(A,P.map(v=>v*.86),-1,2,.16);slab(C,[-19,6,0,-9,0,2,-19,17],2,5.5);slab(C,[0,-9,19,6,19,17,0,2],2,5.5);turn(S,6,[0,-4,6,-3,6,8,0,9],1,.9,0,4)});
}
GUARDS.push({id:'lowpoly',draw(c,anim,t,foe){
  if(!st){st=glStage('attribute vec3 a,n,k;uniform mat4 m,v;varying vec3 N,K;varying float H;void main(){vec4 w=m*vec4(a,1.);N=mat3(m)*n;K=k;H=w.y;gl_Position=v*w;}',
    'precision mediump float;varying vec3 N,K;varying float H;void main(){vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(.35,.8,.75))),0.),b=max(dot(n,normalize(vec3(-.9,.25,-.1))),0.);vec3 c=K*(vec3(.36,.33,.52)+vec3(.9,.82,.66)*d+vec3(.3,.22,.5)*b);c*=.72+.28*smoothstep(0.,70.,H);gl_FragColor=vec4(c,1.);}');
    build(0);build(1);const g=st.g;g.bindBuffer(34962,g.createBuffer());g.bufferData(34962,new Float32Array(V),35044);['a','n','k'].forEach((n,i)=>{const l=g.getAttribLocation(st.P,n);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,5126,false,36,i*12)});g.enable(2929);st.m=st.u('m');st.tris=V.length/54}
  const p=pose(anim,t),k=p.k,f=foe?'f':'p';shadow(c,p.dx*.6-4,36+ss(.2,.6,k)*14);
  st.show(c,anim+t+foe,()=>{const g=st.g,D=(n,m)=>{g.uniformMatrix4fv(st.m,false,m);g.drawArrays(4,...R[n+f])};
    const e=.24,cy=.0,view=M(T(0,-.88,0),[.0092,0,0,0,0,.0092,0,0,0,0,-.003,0,0,0,0,1],RX(e));g.uniformMatrix4fv(st.u('v'),false,view);
    const fall=bounce((k-.08)/.7),W=M(T(p.dx*.87+fall*42,0,0),RY(.62+p.r*.25),T(0,fall*11,0),RX(-1.42*fall)),cr=p.cr*7,U=M(W,T(0,p.y-cr,0),RX(p.lean));
    D('leg',M(W,T(-10,0,-2-p.r*5)));D('leg',M(W,T(10,0,4+p.r*6+p.cr*5)));D('body',U);
    const q=pose(anim,t-.09);D('head',M(U,T(0,105,1),RX(q.lean*.5),RY(-.12+Math.sin(t*1.3)*.05)));
    D('cape',M(U,T(0,97,-13),RX(.16+(p.dx-q.dx)*.035+Math.sin(t*2.6)*.05+Math.max(0,p.lean)*.8)));
    const limb=(a,b)=>{const[m,l]=bone(a,b);D('arm',M(U,m,[1,0,0,0,0,l,0,0,0,0,1,0,0,0,0,1]))};
    const h=[-30+Math.max(0,p.r)*14,66+Math.abs(p.r)*20,8+p.r*27],s=[-25,90,0],el=[(h[0]+s[0])/2-7,(h[1]+s[1])/2-7,(h[2]+s[2])/2-5];limb(s,el);limb(el,h);D('hand',M(U,T(...h)));
    D('sword',M(U,T(...h),RZ(.12),RX(p.sw+.15)));
    const z=[23-p.sh*7,60+p.sh*13,25+p.sh*7];limb([25,90,0],[27,70,12]);limb([27,70,12],z);
    D('shield',M(U,T(z[0],z[1],z[2]+3),RY(.18-p.sh*.25),RX(-.06-fall*.1)));
  })}});
}
