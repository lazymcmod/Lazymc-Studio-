// The shared part of the 3D stories (js/earth.js and js/hills.js): opens a WebGL 2 picture, adds glow and film colours as Unreal's
// camera does, keeps it smooth on slow devices, turns and zooms the view, and gives js/app.js the same few functions for each story.
(()=>{
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const TONE=`vec3 tone(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
function loadPixels(url){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);ok(x.getImageData(0,0,i.width,i.height))};i.onerror=()=>no(new Error('A map could not load: '+url));i.src=url})}
function toHalf(v){ // 32-bit number to 16-bit
  F32[0]=v;const b=U32[0],s=b>>>16&0x8000,e=(b>>>23&255)-112;if(e<=0){return s|Math.round(Math.abs(v)*16777216)}return s|(e<<10)+((b&0x7fffff)+0x1000>>>13)}
const F32=new Float32Array(1),U32=new Uint32Array(F32.buffer);
// Some phones list the bright-light picture format but cannot really draw into it: try it once, or the picture would be black.
function canGlow(gl){
  const f=gl.createFramebuffer(),b=gl.createRenderbuffer(),t=gl.createTexture();let ok=false;
  try{
    const n=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,b);
    if(n&&n[0]>=4){
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.RGBA16F,8,8);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,b);
      ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,8,8,0,gl.RGBA,gl.HALF_FLOAT,null);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
      ok=ok&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    }
  }catch(_){ok=false}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.deleteFramebuffer(f);gl.deleteRenderbuffer(b);gl.deleteTexture(t);
  while(gl.getError());return ok;
}

// Preparing the drawing code takes a graphics chip several seconds the first time, and three.js freezes the page while it waits.
// So: let three.js write its code without compiling it, compile that code in the background, then let three.js pick up the finished result.
async function warmUp(r,mats,compile){
  const gl=r.getContext(),par=gl.getExtension('KHR_parallel_shader_compile');r.debug.checkShaderErrors=false;
  if(par){
    const code=new Map(),src=new Map(),skip={shaderSource:(s,t)=>{src.set(s,t)},compileShader(){},linkProgram(){},attachShader:(p,s)=>{code.set(p,[...(code.get(p)||[]),src.get(s)])},getProgramParameter:()=>0};
    Object.assign(gl,skip);try{compile()}finally{for(const k in skip)delete gl[k]}
    mats.forEach(m=>m.dispose());
    const made=[...code.values()].map(two=>{const p=gl.createProgram();two.forEach((t,i)=>{const s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(s,t);gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s)});gl.linkProgram(p);return p});
    for(const t0=performance.now();performance.now()-t0<90000&&!made.every(p=>gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR));)await new Promise(ok=>setTimeout(ok,50));
    compile();made.forEach(p=>gl.deleteProgram(p));
  }else{await new Promise(ok=>setTimeout(ok,60));compile()}
  for(const p of r.info.programs)if(!gl.getProgramParameter(p.program,gl.LINK_STATUS)){console.error('Story drawing code:',gl.getProgramInfoLog(p.program));throw new Error('This device could not prepare the 3D picture')}
}

// o: cls, label, vignette, glow, fov, scene(r,hdr) -> {scene,camera,...}
async function open(mon,o){
  const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  if(!r.capabilities.isWebGL2)throw new Error('This device is too old to draw this story (it needs WebGL 2)');
  const cv=r.domElement;cv.className='c3 '+o.cls;cv.style.display='none';cv.setAttribute('aria-label',o.label);
  mon.insertBefore(cv,mon.querySelector('.status'));r.autoClear=false;r.setPixelRatio(1);
  const hdr=!window.LAZYMC_EARTH_PLAIN&&!!r.extensions.get('EXT_color_buffer_float')&&canGlow(r.getContext());
  const made=await o.scene(r,hdr),{scene,camera}=made;

  // glow, film colours and soft corners, as Unreal's camera does
  const post=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);quad.frustumCulled=false;post.add(quad);
  const pm=(f,u)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 uv0;uniform sampler2D A,B,C;uniform vec2 px;uniform float asp,expo,glow,vig;'+TONE+f,uniforms:u,depthTest:false,depthWrite:false});
  const blur=pm('void main(){vec3 s=vec3(0.);float n=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/24.);s+=min(texture2D(A,uv0+px*float(i)).rgb,vec3(12.))*w;n+=w;}gl_FragColor=vec4(s/n,1.);}',{A:{value:null},px:{value:new THREE.Vector2()}});
  const fin=pm('void main(){vec3 c=texture2D(A,uv0).rgb+glow*(texture2D(B,uv0).rgb*.45+texture2D(C,uv0).rgb*.35);vec2 q=(uv0-.5)*vec2(asp,1.)*.55;float v=1./(1.+dot(q,q));c*=mix(1.,v*v,vig);vec3 o=tone(c*expo);gl_FragColor=vec4(o+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);}',
    {A:{value:null},B:{value:null},C:{value:null},asp:{value:1},expo:{value:1},glow:{value:o.glow},vig:{value:o.vignette}});
  const rt=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false});
  let main=null;if(hdr){main=new THREE.WebGLMultisampleRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});main.samples=4}
  const b1=rt(),b2=rt(),c1=rt(),c2=rt();
  const pass=(m,to)=>{quad.material=m;r.setRenderTarget(to);r.render(post,pc)};
  await warmUp(r,[...scene.children.map(o=>o.material),...(made.bake?made.bake.mats:[]),blur,fin],()=>{if(made.bake)made.bake.first();camera.updateMatrixWorld();r.setRenderTarget(main);r.compile(scene,camera);for(const m of[blur,fin]){quad.material=m;r.compile(post,pc)}r.setRenderTarget(null)});
  return{...made,fov:o.fov,r,cv,hdr,main,b1,b2,c1,c2,blur,fin,pass,w:0,h:0,q:1,slow:0,fast:0,clock:0,ms:17,top:9,topT:0};
}

function size(V){
  const w=Math.round(V.cv.clientWidth*Math.min(devicePixelRatio||1,2)*V.q),h=Math.round(V.cv.clientHeight*Math.min(devicePixelRatio||1,2)*V.q);if(!w||!h)return false;
  if(w!==V.w||h!==V.h){V.w=w;V.h=h;V.r.setSize(w,h,false);V.camera.aspect=w/h;
    V.camera.fov=2*Math.atan(Math.tan(V.fov*Math.PI/360)/(16/9))*180/Math.PI;V.camera.updateProjectionMatrix();V.fin.uniforms.asp.value=w/h; // Unreal's angle is measured across a 16:9 picture
    if(V.hdr){V.main.setSize(w,h);for(const[a,k]of[[V.b1,4],[V.b2,4],[V.c1,16],[V.c2,16]])a.setSize(Math.max(1,w/k|0),Math.max(1,h/k|0))}}
  return true;
}
function render(V){
  const r=V.r;if(!V.hdr){r.setRenderTarget(null);r.clear();r.render(V.scene,V.camera);return}
  r.setRenderTarget(V.main);r.clear();r.render(V.scene,V.camera);
  const B=(from,to,x,y)=>{V.blur.uniforms.A.value=from.texture;V.blur.uniforms.px.value.set(x/to.width,y/to.height);V.pass(V.blur,to)};
  B(V.main,V.b1,.8,0);B(V.b1,V.b2,0,.8);B(V.b2,V.c1,.8,0);B(V.c1,V.c2,0,.8);
  const u=V.fin.uniforms;u.A.value=V.main.texture;u.B.value=V.b2.texture;u.C.value=V.c2.texture;V.pass(V.fin,null);
}
// If the device cannot keep up, draw fewer pixels; if it easily can, draw more again, but not the size that was too much a moment ago.
function pace(V,dt,T){
  if(dt<=0||dt>.6)return;V.ms+=(Math.min(dt*1000,150)-V.ms)*.15;if(Math.abs(T-V.topT)>.5)V.top=9;
  if(V.ms>27&&V.q>.35){V.fast=0;if(++V.slow>=8){V.top=V.q;V.topT=T;V.q=Math.max(.35,V.q*(V.ms>45?.65:.82));V.slow=0;V.ms=20}}
  else{V.slow=0;const up=Math.min(1,V.q*1.2);if(V.ms<18.5&&V.q<1&&up<V.top){if(++V.fast>240){V.q=up;V.fast=0}}else V.fast=0}
}

// cam: yaw, pitch, zoom. L: limits {pitch:[low,high],zoom:[near,far]}. touched() runs when a person turns or zooms.
function controls(cv,cam,L,touched){
  const zoom=f=>{cam.zoom=clamp(cam.zoom*f,...L.zoom);touched()};
  const P=new Map();let gap=0;
  const dist=()=>{const[a,b]=[...P.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  cv.addEventListener('pointerdown',e=>{P.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch(_){}if(P.size===2)gap=dist()});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(P.size===1){cam.yaw+=dx*.3;cam.pitch=clamp(cam.pitch-dy*.3,...L.pitch);if(dx||dy)touched()}
    else if(P.size===2){const g=dist();if(g>0&&gap>0)zoom(gap/g);gap=g}});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>P.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.001))},{passive:false});
}

// d: stages, story (captions), end (last story time), cam, limits, look (see open), place(V,T,clock,dt), wait, note, desk, guide()
function story(d){
  let V=null,failed='',last=0;
  return{
    stages:d.stages.map(s=>s.replace(/^\d+\s+/,'')),story:d.story,end:d.end,cam:d.cam,wait:d.wait,note:d.note,desk:d.desk,
    caption:T=>{let k=0;d.story.forEach((s,i)=>{if(T+.0005>=s.t)k=i});return k},
    get canvas(){return V&&V.cv},get state(){return failed?'failed: '+failed:V?'ready':'loading'},get info(){return V&&{fps:1000/V.ms,quality:V.q,w:V.w,h:V.h,hdr:V.hdr,x:V}},
    open(mon){if(!this.p)this.p=open(mon,d.look).then(v=>{controls(v.cv,d.cam,d.limits,()=>d.touched&&d.touched());V=v}).catch(e=>{failed=e.message;throw e});return this.p},
    show(on){if(V)V.cv.style.display=on?'block':'none';last=0},
    guide(){if(d.guide)d.guide()},
    draw(T,now=performance.now(),clock){if(!V||!size(V))return false;const dt=last?(now-last)/1000:0;last=now;V.clock=clock===undefined?V.clock+Math.min(.1,dt):clock;pace(V,dt,T);d.place(V,clamp(T,0,d.end),V.clock,dt);render(V);return true}
  };
}
window.Story3D={TONE,loadPixels,toHalf,clamp,story};
})();
