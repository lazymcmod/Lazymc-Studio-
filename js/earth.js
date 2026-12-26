// "How the Earth formed": the Earth Formation project made in Unreal Engine, redrawn with three.js.
// The drawing code and captions (js/earth-data.js) and the maps (earth/) are generated from that project. T is the story time: 0 to 5, one unit a stage.
(()=>{
const{TONE,loadPixels,toHalf,clamp,story}=window.Story3D,D=window.LAZYMC_EARTH_DATA,V3=(x,y,z)=>new THREE.Vector3(x,y,z),SUN=V3(-.62,-.70,.36).normalize(),HIT=V3(-.4527,.8551,.2515);
const map=(x,a,b,c,d)=>c+(d-c)*clamp((x-a)/(b-a),0,1);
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
const frag=(body,before='')=>HEAD+D.glsl.common+TONE+before+`
varying vec3 vLP,vWP;uniform float uDirect;
vec3 shade(vec3 LP,vec3 WP,vec3 V){${body}}
void main(){vec3 c=shade(vLP,vWP*1000.,normalize(Cam-vWP));gl_FragColor=vec4(uDirect>.5?tone(c*uDirect):c,1.);}`;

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

async function build(r,hdr){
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

  return{scene,camera,U,globe,moon,theia,rocks,sky,disk,air,flash};
}

function place(E,T,clock){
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
window.LazymcEarth=story({stages:D.stages,story:D.story,end:5,cam,limits:{pitch:[-80,80],zoom:[1.7,12]},place,desk:'Earth story',wait:'Preparing the Earth… the first time takes a few seconds',
  note:'Colours, sizes and land shapes are simplified.',look:{cls:'earth',label:'3D picture of the Earth forming. Drag to turn, scroll or pinch to zoom.',vignette:.6,glow:.55,fov:cam.fov,scene:build}});
})();
