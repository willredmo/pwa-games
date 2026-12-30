// A WebGL canvas the 2D canvas copies from. Frames are reused, so smaller copies of a unit cost one drawImage.
function glStage(vs,fs,px=480){
  const cv=document.createElement('canvas');cv.width=cv.height=px;
  const g=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
  const P=g.createProgram();[[35633,vs],[35632,fs]].forEach(([k,s])=>{const h=g.createShader(k);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,35713))console.error(g.getShaderInfoLog(h));g.attachShader(P,h)});
  g.linkProgram(P);g.useProgram(P);g.viewport(0,0,px,px);
  let last;
  return{g,P,u:n=>g.getUniformLocation(P,n),show(c,key,f){if(key!==last){g.clearColor(0,0,0,0);g.clear(16640);f();last=key}c.drawImage(cv,-125,-150,250,250)}};
}
