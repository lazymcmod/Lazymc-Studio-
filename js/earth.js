// "How the Earth formed": the Earth Formation project made in Unreal Engine, redrawn with three.js.
// The drawing code and captions (js/earth-data.js) and the maps (earth/) are generated from that project. T is the story time: 0 to 5, one unit a stage.
{
const D=window.LAZYMC_EARTH_DATA,V3=(x,y,z)=>new THREE.Vector3(x,y,z),SUN=V3(-.62,-.70,.36).normalize(),HIT=V3(-.4527,.8551,.2515);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),map=(x,a,b,c,d)=>c+(d-c)*clamp((x-a)/(b-a),0,1);
let E=null,failed='',onChange=()=>{};
const cam={yaw:0,pitch:-17,zoom:5.7,x:0,y:0,fov:42};   // the same view angles as in Unreal; 1 = the final radius of the Earth

const HEAD=`precision highp float;precision highp int;
#define saturate(x) clamp(x,0.,1.)
#define sincos(a,s,c) s=sin(a);c=cos(a)
uniform float T,Spin,Time,Kind,uScale;uniform vec3 Sun,Cam,Pos;
`;
// Unreal: x forward, y right, z up. three.js: x right, y up, z back.
const VERT=HEAD+D.glsl.common+`
varying vec3 vLP,vWP;
#ifdef ROCK
attribute float Id;vec3 rockMove(vec3 LP){${D.glsl.rock_move}}
#endif
void main(){vLP=position;
#ifdef ROCK
vWP=(position+rockMove(position))/1000.;
#else
vWP=position*uScale+Pos;
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(vWP.y,vWP.z,-vWP.x,1.);
#ifdef SKY
gl_Position.z=gl_Position.w*.99999;
#endif
}`;
const TONE=`vec3 tone(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
const frag=(body,before='')=>HEAD+D.glsl.common+TONE+before+`
varying vec3 vLP,vWP;uniform float uDirect;
vec3 shade(vec3 LP,vec3 WP,vec3 V){${body}}
void main(){vec3 c=shade(vLP,vWP*1000.,normalize(Cam-vWP));gl_FragColor=vec4(uDirect>.5?tone(c*uDirect):c,1.);}`;

function loadPixels(url){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);ok(x.getImageData(0,0,i.width,i.height))};i.onerror=()=>no(new Error('The Earth map could not load: '+url));i.src=url})}
function toHalf(v){ // 32-bit number to 16-bit
  F32[0]=v;const b=U32[0],s=b>>>16&0x8000,e=(b>>>23&255)-112;if(e<=0){return s|Math.round(Math.abs(v)*16777216)}return s|(e<<10)+((b&0x7fffff)+0x1000>>>13)}
const F32=new Float32Array(1),U32=new Uint32Array(F32.buffer);
async function loadMaps(){
  const[H,L]=await Promise.all([loadPixels('earth/height.webp'),loadPixels('earth/land.webp')]);let w=H.width,h=H.height;
  const land=new Uint8Array(w*h*4);let a=new Float32Array(w*h);
  for(let i=0;i<w*h;i++){const k=i*4;a[i]=((H.data[k]*16+(H.data[k+1]>>4))/4095-.5)/.8;land[k]=L.data[k];land[k+1]=L.data[k+1];land[k+2]=L.data[k+2];land[k+3]=H.data[k+2]}
  const mips=[],half=x=>{const o=new Uint16Array(x.length);for(let i=0;i<x.length;i++)o[i]=toHalf(x[i]);return o};
  for(;;){mips.push({data:half(a),width:w,height:h});if(w===1&&h===1)break;const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),b=new Float32Array(nw*nh),sx=w>1?1:0,sy=h>1?w:0;
    for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const p=y*(sy?2:1)*w+x*(sx+1);b[y*nw+x]=(a[p]+a[p+sx]+a[p+sy]+a[p+sx+sy])/4}a=b;w=nw;h=nh}
  const ht=new THREE.DataTexture(mips[0].data,H.width,H.height,THREE.RedFormat,THREE.HalfFloatType),lt=new THREE.DataTexture(land,H.width,H.height,THREE.RGBAFormat);
  ht.mipmaps=mips;lt.generateMipmaps=true;
  for(const t of[ht,lt]){t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true}
  return[ht,lt];
}

// Some phones list the bright-light picture format but cannot really draw into it: try it once, or the Earth would be black.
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

async function build(mon){
  const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  if(!r.capabilities.isWebGL2)throw new Error('This device is too old to draw the Earth (it needs WebGL 2)');
  const cv=r.domElement;cv.className='c3 earth';cv.style.display='none';cv.setAttribute('aria-label','3D picture of the Earth forming. Drag to turn, scroll or pinch to zoom.');
  mon.insertBefore(cv,mon.querySelector('.status'));r.autoClear=false;r.setPixelRatio(1);
  const hdr=!window.LAZYMC_EARTH_PLAIN&&!!r.extensions.get('EXT_color_buffer_float')&&canGlow(r.getContext());
  const [HTex,STex]=await loadMaps();
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(cam.fov,1,.05,200);
  const U={T:{value:0},Spin:{value:0},Time:{value:0},Sun:{value:SUN},Cam:{value:V3()},uDirect:{value:hdr?0:1},HTex:{value:HTex},STex:{value:STex}};
  const mat=(n,o={},before='')=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag(D.glsl[n],before),uniforms:{...U,Kind:{value:o.kind||0},uScale:{value:1},Pos:{value:V3()}},defines:o.def||{},
    side:o.side===undefined?THREE.BackSide:o.side,transparent:!!o.add,blending:o.add?THREE.CustomBlending:THREE.NoBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthWrite:!o.add&&!o.sky,depthTest:!o.top});
  const ball=new THREE.SphereGeometry(1,192,128),small=new THREE.SphereGeometry(1,96,64);
  const add=(g,m,order)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);return o};
  const globe=add(ball,mat('planet',{},'uniform sampler2D HTex,STex;'),0),moon=add(small,mat('body',{kind:1}),0),theia=add(small,mat('body'),0);
  const rg=new THREE.InstancedBufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(D.rock.v,3));rg.setIndex(D.rock.f);
  rg.setAttribute('Id',new THREE.InstancedBufferAttribute(Float32Array.from({length:1900},(_,i)=>i),1));rg.instanceCount=1900;
  const rocks=add(rg,mat('rock_look',{side:THREE.DoubleSide,def:{ROCK:1}}),0);
  const sky=add(new THREE.SphereGeometry(100,48,32),mat('sky',{side:THREE.DoubleSide,sky:1,def:{SKY:1}}),1);
  const disk=add(new THREE.PlaneGeometry(100,100),mat('disk',{side:THREE.DoubleSide,add:1}),2),air=add(ball,mat('air',{add:1}),3),flash=add(small,mat('flash',{add:1,top:1}),4);
  disk.material.uniforms.uScale.value=.13;

  // glow, film colours and soft corners, as Unreal's camera does
  const post=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);quad.frustumCulled=false;post.add(quad);
  const pm=(f,u)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 uv0;uniform sampler2D A,B,C;uniform vec2 px;uniform float asp,expo,glow;'+TONE+f,uniforms:u,depthTest:false,depthWrite:false});
  const blur=pm('void main(){vec3 s=vec3(0.);float n=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/24.);s+=min(texture2D(A,uv0+px*float(i)).rgb,vec3(12.))*w;n+=w;}gl_FragColor=vec4(s/n,1.);}',{A:{value:null},px:{value:new THREE.Vector2()}});
  const fin=pm('void main(){vec3 c=texture2D(A,uv0).rgb+glow*(texture2D(B,uv0).rgb*.45+texture2D(C,uv0).rgb*.35);vec2 q=(uv0-.5)*vec2(asp,1.)*.55;float v=1./(1.+dot(q,q));c*=mix(1.,v*v,.6);vec3 o=tone(c*expo);gl_FragColor=vec4(o+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);}',
    {A:{value:null},B:{value:null},C:{value:null},asp:{value:1},expo:{value:1},glow:{value:.55}});
  const rt=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false});
  let main=null;if(hdr){main=new THREE.WebGLMultisampleRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});main.samples=4}
  const b1=rt(),b2=rt(),c1=rt(),c2=rt();
  const pass=(m,to)=>{quad.material=m;r.setRenderTarget(to);r.render(post,pc)};
  await warmUp(r,[...scene.children.map(o=>o.material),blur,fin],()=>{camera.updateMatrixWorld();r.setRenderTarget(main);r.compile(scene,camera);for(const m of[blur,fin]){quad.material=m;r.compile(post,pc)}r.setRenderTarget(null)});
  E={r,cv,scene,camera,U,globe,moon,theia,rocks,sky,disk,air,flash,hdr,main,b1,b2,c1,c2,blur,fin,pass,w:0,h:0,q:1,slow:0,fast:0,clock:0,ms:17,top:9,topT:0};
  controls(cv);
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
  for(const p of r.info.programs)if(!gl.getProgramParameter(p.program,gl.LINK_STATUS)){console.error('Earth drawing code:',gl.getProgramInfoLog(p.program));throw new Error('This device could not prepare the Earth picture')}
}

function controls(cv){
  const P=new Map();let gap=0;
  const dist=()=>{const[a,b]=[...P.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  cv.addEventListener('pointerdown',e=>{P.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch(_){}if(P.size===2)gap=dist()});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(P.size===1){cam.yaw+=dx*.3;cam.pitch=clamp(cam.pitch-dy*.3,-80,80)}
    else if(P.size===2){const g=dist();if(g>0&&gap>0)zoom(gap/g);gap=g}});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>P.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.001))},{passive:false});
}
const zoom=f=>{cam.zoom=clamp(cam.zoom*f,1.7,12)};

function place(T,clock){
  const s=(o,scale,pos,on)=>{o.visible=on!==false;o.material.uniforms.uScale.value=scale;if(pos)o.material.uniforms.Pos.value.copy(pos)};
  E.U.T.value=T;E.U.Time.value=clock;E.U.Spin.value=2.73+.5*T+clock*.004;
  const R=map(T,0,1,.16,.95)+map(T,1.4,1.6,0,.05),d=map(T,1.08,1.4,9.5,1.15);
  s(E.globe,R);s(E.air,R*1.12,null,T>.55);E.disk.visible=T<1.97;
  s(E.theia,.53,HIT.clone().multiplyScalar(1.15).add(V3(.88,.30,-.12).multiplyScalar(d-1.15)),T>1.08&&T<1.403);
  s(E.flash,map(T,1.395,1.52,.35,3.4),HIT,T>1.394&&T<1.65);
  const a=2.6+clock*.05+T*1.1,m=map(T,1.55,5,2.15,3.3);s(E.moon,map(T,1.56,1.92,.03,.27),V3(Math.cos(a)*m,Math.sin(a)*m,Math.cos(a)*.22*m),T>1.56);
  E.rocks.visible=T<3.4;
  const y=cam.yaw*Math.PI/180,p=cam.pitch*Math.PI/180,f=V3(Math.cos(p)*Math.cos(y),Math.cos(p)*Math.sin(y),Math.sin(p)),rt=V3(-Math.sin(y),Math.cos(y),0),up=V3(-Math.sin(p)*Math.cos(y),-Math.sin(p)*Math.sin(y),Math.cos(p));
  const narrow=Math.max(1,.95/E.camera.aspect),c=f.clone().multiplyScalar(-cam.zoom*narrow).addScaledVector(rt,cam.x).addScaledVector(up,cam.y);E.U.Cam.value.copy(c);
  const to=(v)=>V3(v.y,v.z,-v.x);E.camera.position.copy(to(c));E.camera.up.copy(to(up));E.camera.lookAt(to(c.clone().add(f)));
}
function size(){
  const w=Math.round(E.cv.clientWidth*Math.min(devicePixelRatio||1,2)*E.q),h=Math.round(E.cv.clientHeight*Math.min(devicePixelRatio||1,2)*E.q);if(!w||!h)return false;
  if(w!==E.w||h!==E.h){E.w=w;E.h=h;E.r.setSize(w,h,false);E.camera.aspect=w/h;
    E.camera.fov=2*Math.atan(Math.tan(cam.fov*Math.PI/360)/(16/9))*180/Math.PI;E.camera.updateProjectionMatrix();E.fin.uniforms.asp.value=w/h; // Unreal's 42 degrees is measured across a 16:9 picture
    if(E.hdr){E.main.setSize(w,h);for(const[a,k]of[[E.b1,4],[E.b2,4],[E.c1,16],[E.c2,16]])a.setSize(Math.max(1,w/k|0),Math.max(1,h/k|0))}}
  return true;
}
function render(){
  const r=E.r;if(!E.hdr){r.setRenderTarget(null);r.clear();r.render(E.scene,E.camera);return}
  r.setRenderTarget(E.main);r.clear();r.render(E.scene,E.camera);
  const B=(from,to,x,y)=>{E.blur.uniforms.A.value=from.texture;E.blur.uniforms.px.value.set(x/to.width,y/to.height);E.pass(E.blur,to)};
  B(E.main,E.b1,.8,0);B(E.b1,E.b2,0,.8);B(E.b2,E.c1,.8,0);B(E.c1,E.c2,0,.8);
  const u=E.fin.uniforms;u.A.value=E.main.texture;u.B.value=E.b2.texture;u.C.value=E.c2.texture;E.pass(E.fin,null);
}
// If the device cannot keep up, draw fewer pixels; if it easily can, draw more again, but not the size that was too much a moment ago.
function pace(dt,T){
  if(dt<=0||dt>.6)return;E.ms+=(Math.min(dt*1000,150)-E.ms)*.15;if(Math.abs(T-E.topT)>.5)E.top=9;
  if(E.ms>27&&E.q>.35){E.fast=0;if(++E.slow>=8){E.top=E.q;E.topT=T;E.q=Math.max(.35,E.q*(E.ms>45?.65:.82));E.slow=0;E.ms=20}}
  else{E.slow=0;const up=Math.min(1,E.q*1.2);if(E.ms<18.5&&E.q<1&&up<E.top){if(++E.fast>240){E.q=up;E.fast=0}}else E.fast=0}
}
let lastDraw=0;
window.LazymcEarth={
  stages:D.stages.map(s=>s.replace(/^\d+\s+/,'')),story:D.story,cam,
  caption:T=>{let k=0;D.story.forEach((s,i)=>{if(T+.0005>=s.t)k=i});return k},
  get canvas(){return E&&E.cv},get state(){return failed?'failed: '+failed:E?'ready':'loading'},get info(){return E&&{fps:1000/E.ms,quality:E.q,w:E.w,h:E.h,hdr:E.hdr,x:E}},
  open(mon){if(!this.p)this.p=build(mon).catch(e=>{failed=e.message;throw e});return this.p},
  show(on){if(E)E.cv.style.display=on?'block':'none';lastDraw=0},
  draw(T,now=performance.now(),clock){if(!E||!size())return false;const dt=lastDraw?(now-lastDraw)/1000:0;lastDraw=now;E.clock=clock===undefined?E.clock+Math.min(.1,dt):clock;pace(dt,T);place(clamp(T,0,5),E.clock);render();return true}
};
}
