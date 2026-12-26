// "Mountains, rivers and valleys": the land scene of the Unreal project, redrawn with three.js.
// The drawing code, captions and camera (js/hills-data.js) and the maps (earth/hills-*.webp) are made by earth/make_hills.py.
// T is the story time: 0 to 6, one unit a stage. Sizes here are in km; the land is 72 x 48 km and heights are drawn 1.7 times too tall.
(()=>{
const{TONE,loadPixels,toHalf,clamp,story}=window.Story3D,D=window.LAZYMC_HILLS_DATA,V3=(x,y,z)=>new THREE.Vector3(x,y,z),W=576,H=384,N=64;
const cam={yaw:-84,pitch:-24,zoom:98,x:0,y:0,z:0,fov:42,auto:true,snap:true};

const HEAD=`precision highp float;precision highp int;precision highp sampler2DArray;
#define saturate(x) clamp(x,0.,1.)
uniform float T,Time;uniform vec3 Cam;uniform sampler2DArray HTex,LTex;uniform sampler2D UTex,NTex,Surf,Slope,Soft,Fine;
`+D.glsl.common+'\n';
// Unreal: x right, y towards the front, z up, 100 units a km. three.js: x right, y up, z towards the front.
const vert=move=>HEAD+`varying vec3 vLP,vWP;
#ifdef RAIN
attribute float Id;
#endif
vec3 move(vec3 WP,vec3 LP){${move}}
void main(){vLP=position;vec3 b=position*100.;
#ifdef RAIN
b=vec3(0.);
#endif
vWP=b+move(b,position);gl_Position=projectionMatrix*viewMatrix*vec4(vWP.x,vWP.z,vWP.y,100.);
#ifdef SKY
gl_Position.z=gl_Position.w*.99999;
#endif
}`;
const frag=(body,alpha)=>HEAD+TONE+`varying vec3 vLP,vWP;uniform float uDirect;
vec3 shade(vec3 LP,vec3 WP,vec3 V){${body}}
vec3 cover(vec3 WP){${alpha||'return vec3(1.);'}}
void main(){vec3 c=shade(vLP,vWP,normalize(Cam-vWP));gl_FragColor=vec4(uDirect>.5?tone(c):c,cover(vWP).x);}`;

// The four pictures are read one after another, so a phone never has to hold all of them open.
// Each holds 64 moments in 8 rows of 8; they become a stack of 64 layers. The height is saved as the change since the moment before.
async function loadMaps(){
  const h=new Uint16Array(W*H*N),look=new Uint8Array(W*H*N*4),each=(p,f)=>{for(let n=0,o=0;n<N;n++){const x0=(n%8)*W,y0=(n>>3)*H;for(let y=0;y<H;y++)for(let x=0,k=((y0+y)*p.width+x0)*4;x<W;x++,k+=4)f(o++,p.data,k)}};
  const half=new Uint16Array(4096);for(let i=0;i<4096;i++)half[i]=toHalf(i/4095*8-1);
  let p=await loadPixels('earth/hills-height.webp');const was=new Uint16Array(W*H);let j=0;
  each(p,(o,d,k)=>{const q=was[j]=was[j]+(d[k]<<4|d[k+1]>>4)&4095;h[o]=half[q];if(++j===W*H)j=0});
  p=null;p=await loadPixels('earth/hills-look.webp');each(p,(o,d,k)=>{o*=4;look[o]=d[k];look[o+1]=d[k+1];look[o+2]=d[k+2]});
  p=null;p=await loadPixels('earth/hills-light.webp');each(p,(o,d,k)=>{look[o*4+3]=d[k]});
  p=null;p=await loadPixels('earth/hills-push.webp');const u=new Uint16Array(p.width*p.height);for(let i=0;i<u.length;i++)u[i]=toHalf((p.data[i*4]<<4|p.data[i*4+1]>>4)/4095*10-1);
  const ht=new THREE.DataTexture2DArray(h,W,H,N),lt=new THREE.DataTexture2DArray(look,W,H,N),ut=new THREE.DataTexture(u,p.width,p.height,THREE.RedFormat,THREE.HalfFloatType);
  ht.format=THREE.RedFormat;ht.type=THREE.HalfFloatType;lt.format=THREE.RGBAFormat;lt.type=THREE.UnsignedByteType;
  for(const t of[ht,lt,ut]){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.unpackAlignment=2;t.needsUpdate=true;t.onUpdate=()=>{t.image={data:null,width:t.image.width,height:t.image.height,depth:t.image.depth};t.onUpdate=null}}
  const nz=new Uint8Array(1<<20),fr=x=>x-Math.floor(x);for(let y=0,i=0;y<1024;y++)for(let x=0;x<1024;x++){let a=fr((x+200)*.1031),b=fr((y+200)*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);nz[i++]=fr((a+b+2*d)*(c+d))*255}
  const nt=new THREE.DataTexture(nz,1024,1024,THREE.RedFormat);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.magFilter=nt.minFilter=THREE.LinearFilter;nt.needsUpdate=true;
  // Fine: a pattern of three sizes that repeats after 64 steps (red), and its small slopes to the side and up (blue, alpha)
  const fb=new Float32Array(1<<20),fine=new Uint8Array(1<<22),sm=new Float32Array(16);for(let i=0;i<16;i++)sm[i]=(i/16)**2*(3-i/8);
  for(let o=0;o<3;o++){const cell=16>>o,mask=(64<<o)-1,am=[4,2,1][o]/7/255,off=o*211;for(let y=0,i=0;y<1024;y++){const j=y/cell|0,fy=sm[(y%cell)*(16/cell)],r0=(j+off)*1024,r1=((j+1&mask)+off)*1024;
    for(let x=0;x<1024;x++){const k=x/cell|0,k1=k+1&mask,fx=sm[(x%cell)*(16/cell)],a=nz[r0+k+off],b=nz[r1+k+off];fb[i++]+=am*(a+(nz[r0+k1+off]-a)*fx+(b+(nz[r1+k1+off]-b)*fx-a-(nz[r0+k1+off]-a)*fx)*fy)}}}
  for(let y=0,i=0;y<1024;y++)for(let x=0;x<1024;x++,i++){const r=y*1024;fine[i*4]=fb[i]*255;fine[i*4+2]=127.5+137*(fb[(y+4&1023)*1024+x]-fb[(y-4&1023)*1024+x]);fine[i*4+3]=127.5+137*(fb[r+(x+4&1023)]-fb[r+(x-4&1023)])}
  const ft=new THREE.DataTexture(fine,1024,1024,THREE.RGBAFormat);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.magFilter=THREE.LinearFilter;ft.minFilter=THREE.LinearMipmapLinearFilter;ft.generateMipmaps=true;ft.anisotropy=4;ft.needsUpdate=true;
  return[ht,lt,ut,nt,ft];
}

// A flat sheet for the ground and a wall round its edge. The drawing code lifts both to the height of the land.
function shapes(nx=384,ny=256){
  const g=(v,f)=>{const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(v,3));o.setIndex(new THREE.BufferAttribute(Uint32Array.from(f),1));return o};
  const v=[],f=[],X=i=>i/nx*72-36,Y=j=>j/ny*48-24;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)v.push(X(i),Y(j),0);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;f.push(a,a+1,b+1,a,b+1,b)}
  const ring=[],w=[],e=[];for(let i=0;i<=nx;i++)ring.push([X(i),-24]);for(let j=0;j<=ny;j++)ring.push([36,Y(j)]);for(let i=nx;i>=0;i--)ring.push([X(i),24]);for(let j=ny;j>=0;j--)ring.push([-36,Y(j)]);
  for(const z of[0,-7.2])for(const p of ring)w.push(p[0],p[1],z);const n=ring.length;for(let a=0;a<n-1;a++)e.push(a,a+1,a+1+n,a,a+1+n,a+n);
  return[g(v,f),g(w,e)];
}

async function build(r,hdr){
  const[HTex,LTex,UTex,NTex,Fine]=await loadMaps(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(cam.fov,1,3,600);
  const U={T:{value:0},Time:{value:0},Cam:{value:V3()},uDirect:{value:hdr?0:1},HTex:{value:HTex},LTex:{value:LTex},UTex:{value:UTex},NTex:{value:NTex},Surf:{value:null},Slope:{value:null},Soft:{value:null},Fine:{value:Fine}},still='return vec3(0.);';
  const mat=(code,move,def,o={})=>new THREE.ShaderMaterial({vertexShader:vert(move),fragmentShader:frag(D.glsl[code],o.alpha),uniforms:U,defines:{...def,...(hdr?{BAKED:1}:{})},side:THREE.DoubleSide,blending:THREE.NoBlending,...o.set});
  const add=(g,m,order)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);return o},[sheet,wall]=shapes();
  const ground=add(sheet,mat('land',D.glsl.land_move),0),side=add(wall,mat('wall',D.glsl.wall_move),0),sky=add(new THREE.SphereGeometry(300,48,32),mat('sky',still,{SKY:1},{set:{depthWrite:false}}),1);
  const box=new THREE.BoxGeometry(100,100,100),rg=new THREE.InstancedBufferGeometry();rg.setAttribute('position',box.attributes.position);rg.setIndex(box.index);rg.setAttribute('Id',new THREE.InstancedBufferAttribute(Float32Array.from({length:900},(_,i)=>i),1));rg.instanceCount=900;
  const rain=add(rg,mat('rain',D.glsl.rain_move,{RAIN:1},{set:{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}}),2);
  const pg=new THREE.PlaneGeometry(72,48);pg.translate(0,0,14.8);const cloud=add(pg,mat('cloud',still,null,{alpha:D.glsl.cloud_a,set:{transparent:true,depthWrite:false,blending:THREE.NormalBlending}}),3);
  const sc=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);q.frustumCulled=false;sc.add(q);
  const pic=(w,h,o)=>new THREE.WebGLRenderTarget(w,h,{format:THREE.RGBAFormat,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,generateMipmaps:false,...o}),into=(m,to)=>{q.material=m;r.setRenderTarget(to);r.render(sc,oc);r.setRenderTarget(null)};
  const m=(body,def,u)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 km;void main(){km=uv*vec2(72.,48.);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:HEAD+'varying vec2 km;void main(){'+body+'}',uniforms:u,defines:def,depthTest:false,depthWrite:false});
  // Soft: the larger patterns of the ground, drawn once
  const S=pic(2048,1365,{minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true}),ms=m('gl_FragColor=vec4(lf_fbm(km*.55,4.),lf_fbm(km*3.1+7.,4.),0.,1.);',{},{NTex:U.NTex}),mats=[ms];S.texture.anisotropy=4;U.Soft.value=S.texture;
  // The land at this moment, worked out only when the time has changed (see BAKED in js/hills-data.js)
  let was=-1,A,B,one,two;
  if(hdr){
    A=pic(768,512,{type:THREE.HalfFloatType});B=pic(768,512,{type:THREE.HalfFloatType});U.Surf.value=A.texture;U.Slope.value=B.texture;
    one=m('vec4 k=lf_look(km,T);gl_FragColor=vec4(lf_ground(km,T),k.rgb);',{},{T:U.T,HTex:U.HTex,LTex:U.LTex});
    two=m('vec2 e=vec2(72./576.,0.);\n#define UP(p) (lf_ground(p,T)+lf_look(p,T).g*.8)\nvec4 p=lf_plate(km,T);gl_FragColor=vec4(vec2(UP(km+e.xy)-UP(km-e.xy),UP(km+e.yx)-UP(km-e.yx))/(2.*e.x),p.z>.5?1.:lf_atL(p.xy,T).a,1.);',{BAKED:1},{T:U.T,LTex:U.LTex,Surf:U.Surf});mats.push(one,two);
  }
  const bake=T=>{if(was<0)into(ms,S);if(T===was)return;was=T;if(hdr){into(one,A);into(two,B)}};
  bake.first=()=>{for(const x of mats){q.material=x;r.compile(sc,oc)}};bake.mats=mats;
  return{scene,camera,U,ground,side,sky,rain,cloud,bake};
}

// The guided camera glides between the places in the list. Dragging or zooming turns it off; Play or a stage button turns it on again.
function guided(T,dt){
  const K=D.cam;let k=0;while(k<K.length-2&&T>=K[k+1][0])k++;
  let m=clamp((T-K[k][0])/(K[k+1][0]-K[k][0]),0,1);m=m*m*(3-2*m);const to=i=>K[k][i]+(K[k+1][i]-K[k][i])*m,s=cam.snap?1:clamp(dt*3.5,0,1);cam.snap=false;
  ['x','y','z','yaw','pitch','zoom'].forEach((n,i)=>{cam[n]+=(to(i+1)-cam[n])*s});
}
function place(E,T,clock,dt){
  E.U.T.value=T;E.U.Time.value=clock;E.rain.visible=E.cloud.visible=T>2&&T<3;if(cam.auto)guided(T,dt);E.bake(T);
  const y=cam.yaw*Math.PI/180,p=cam.pitch*Math.PI/180,f=V3(Math.cos(p)*Math.cos(y),Math.cos(p)*Math.sin(y),Math.sin(p)),up=V3(-Math.sin(p)*Math.cos(y),-Math.sin(p)*Math.sin(y),Math.cos(p));
  const narrow=Math.max(1,1.45/E.camera.aspect),at=V3(cam.x,cam.y,cam.z),c=at.clone().addScaledVector(f,-cam.zoom*narrow);E.U.Cam.value.copy(c).multiplyScalar(100);
  const to=v=>V3(v.x,v.z,v.y);E.camera.position.copy(to(c));E.camera.up.copy(to(up));E.camera.lookAt(to(at));
}
window.LazymcHills=story({stages:D.stages,story:D.story,end:6,cam,limits:{pitch:[-85,-4],zoom:[15,140]},place,desk:'Mountains and rivers',wait:'Preparing the land… the first time takes a few seconds',
  note:'The place is invented. Heights look 1.7 times too tall and rivers too wide.',touched:()=>{cam.auto=false},guide:()=>{cam.auto=true},
  look:{cls:'hills',label:'3D picture of mountains, rivers and valleys forming. Drag to turn, scroll or pinch to zoom.',vignette:.25,glow:.3,fov:cam.fov,scene:build}});
})();
