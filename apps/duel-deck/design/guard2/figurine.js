// Figurine: a glazed chess piece described by distance functions and lit in one shader. No mesh, no texture.
{let st;const FS=`precision highp float;varying vec2 q;uniform vec4 A,B;uniform vec3 T;
mat2 R(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r;}
float bx(vec3 p,vec3 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,max(p.y,p.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return length(max(d,0.))+min(max(d.x,d.y),0.)-e;}
float tor(vec3 p,float r,float w){return length(vec2(length(p.xz)-r,p.y))-w;}
vec2 mn(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){
 p.x-=B.x;p.y-=B.w*.55;p.xy=R(B.w*1.45)*p.xy;p.y-=B.y;p.xy=R(-A.x)*p.xy;p.xz=R(-A.y)*p.xz;
 float y=p.y,l=length(p.xz);
 vec2 d=vec2(cyl(p-vec3(0,.13,0),.8,.13,.07),0.);
 d=mn(d,vec2(tor(p-vec3(0,.31,0),.66,.055),2.));
 float t=clamp((y-.3)/1.3,0.,1.),fl=1.+.035*cos(atan(p.x,p.z)*12.)*(1.-t);
 float b=max(l-mix(.66,.33,sqrt(t))*fl,abs(y-.95)-.68)*.75;
 b=sm(b,length((p-vec3(0,1.6,0))*vec3(1.,1.9,1.15))*.62-.33,.22);
 d=mn(d,vec2(b,0.));d=mn(d,vec2(tor(p-vec3(0,1.83,0),.27,.06),2.));
 vec3 h=p-vec3(0,2.22,0);
 float e=sm(length(h*vec3(1.,.92,.96))-.41,cap(h,vec3(0,.3,0),vec3(0,.6,0),.035),.3);
 float sl=min(max(abs(h.y-.02)-.045,abs(h.x)-.3),max(abs(h.x)-.04,abs(h.y+.14)-.17));sl=max(sl,-h.z+.1);
 float cut=max(e+.0,-sl);d=mn(d,vec2(max(e,-max(sl,-(e+.07))),1.));d=mn(d,vec2(e+.069,3.));
 d=mn(d,vec2(max(abs(length(h.yz-vec2(.02,-.05))-.5)-.13,max(abs(h.x)-.055,max(-h.y-.25,h.z-.2-h.y*.3)))*.8,0.));
 d=mn(d,vec2(tor(h-vec3(0,.12,0),.4,.035),2.));
 vec3 H=vec3(-.68+max(A.w,0.)*.35,1.12+abs(A.w)*.45,.3+A.w*.55);
 d=mn(d,vec2(cap(p,vec3(-.42,1.55,0),H,.12),0.));d=mn(d,vec2(length(p-H)-.16,1.));
 vec3 s=p-H;s.yz=R(A.z)*s.yz;
 d=mn(d,vec2(bx(s-vec3(0,.85,0),vec3(.085-.05*smoothstep(1.2,1.5,s.y),.66,.03),.02)*.9,1.));
 d=mn(d,vec2(min(bx(s-vec3(0,.2,0),vec3(.24,.045,.06),.04),cap(s,vec3(0,-.25,0),vec3(0,.2,0),.05)),2.));
 vec3 z=p-vec3(.52-B.z*.15,1.05+B.z*.22,.66+B.z*.16);z.xz=R(-.3+B.z*.3)*z.xz;z.z+=dot(z.xy,z.xy)*.16;
 float k=max(length(vec2(abs(z.x)+.42,z.y-.18))-.9,z.y-.52);
 float w=max(k,abs(z.z)-.05)-.025;d=mn(d,vec2(w*.8,k>-.075?2.:abs(z.y+.05-abs(z.x)*.8)<.085?1.:0.));
 return d;}
void main(){
 vec3 ro=vec3(q.x*.84,q.y*.84+2.65,5.),rd=normalize(vec3(0,-.16,-1.));float t=2.,m=0.,near=9.;vec2 d;bool hit=false;
 for(int i=0;i<72;i++){d=map(ro+rd*t);near=min(near,d.x);if(d.x<.003){hit=true;break;}t+=d.x;if(t>8.)break;}
 if(!hit){gl_FragColor=vec4(0);return;}
 vec3 p=ro+rd*t;vec2 e=vec2(.004,-.004);vec3 n=normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
 vec3 c=d.y<.5?T:d.y<1.5?vec3(.93,.88,.8):d.y<2.5?vec3(.95,.62,.2):vec3(.03,.02,.06),L=normalize(vec3(.45,.8,.7));
 float sh=1.,s=.06;for(int i=0;i<14;i++){float h=map(p+n*.02+L*s).x;sh=min(sh,7.*h/s);s+=clamp(h,.04,.25);}sh=clamp(sh,0.,1.);
 float ao=clamp(map(p+n*.16).x/.16,0.,1.)*.6+.4,df=max(dot(n,L),0.)*sh,fr=pow(1.-max(dot(n,-rd),0.),3.);
 vec3 rf=reflect(rd,n);float sp=pow(max(dot(rf,L),0.),60.)*sh,win=smoothstep(.55,.62,rf.y)*smoothstep(.2,.0,abs(rf.x+.35))*.35;
 bool g=d.y>1.5&&d.y<2.5;
 c=c*(vec3(.3,.27,.44)*ao+vec3(1.02,.94,.82)*df)+(g?c:vec3(1))*(sp*.9+win*ao)+vec3(.45,.4,.8)*fr*.5*ao;
 gl_FragColor=vec4(pow(c,vec3(.86)),1.);}`;
GUARDS.push({id:'figurine',draw(c,anim,t,foe){
  if(!st){st=glStage('attribute vec2 a;varying vec2 q;void main(){q=a*2.5;gl_Position=vec4(a,0.,1.);}',FS);const g=st.g;g.bindBuffer(34962,g.createBuffer());g.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);const l=g.getAttribLocation(st.P,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,5126,false,0,0)}
  const p=pose(anim,t),f=bounce((p.k-.05)/.7);shadow(c,p.dx*.7-f*30,44+f*8);
  const hop=anim=='attack'?Math.sin(clamp((t-.24)/.24)*PI)*.22:0;
  st.show(c,anim+t+foe,()=>{const g=st.g;g.uniform4f(st.u('A'),p.lean,.72+p.r*.25,p.sw+.1,p.r);g.uniform4f(st.u('B'),p.dx/60+f*.75,p.y*.008+hop-p.cr*.03,p.sh,f);g.uniform3f(st.u('T'),...(foe?[.72,.07,.09]:[.05,.24,.78]));g.drawArrays(4,0,3)});
}});}
