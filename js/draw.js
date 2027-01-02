// Lazymc Studio: the Draw workspace, an endless board for explaining an idea. js/app.js calls lazymcDraw.open().
// Ink outlines come from perfect-freehand (js/freehand.js). Boards are kept in IndexedDB on this device, apart
// from the notes, so a big drawing can never use up the space the notes need.
window.lazymcDraw=(function(){
  const $=s=>document.querySelector(s),app=$('#app'),stage=$('#dStage'),base=$('#dBase'),top=$('#dTop'),B=base.getContext('2d'),T=top.getContext('2d');
  const INK=['#f4f4f6','#8f8f99','#ff6b6b','#ffb454','#ffe066','#69db7c','#4dabf7','#b197fc'],INKN=['White','Grey','Red','Orange','Yellow','Green','Blue','Violet'];
  const PEN=[4,7,13,24],LINE=[2.5,4.5,8,14],FONT=[20,30,46,72],SIZEN=['Small','Medium','Large','Extra large'];
  const FACE='"IBM Plex Sans",system-ui,sans-serif',LH=1.3;
  const I=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const TOOLS=[['select','Select and move','V','<path d="M5 3l14 8-6 2-3 6z"/>'],['hand','Move the board','H','<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'],
    ['pen','Pen','D','<path d="M4 20l1-5L16 4l4 4L9 19z"/>'],['mark','Highlighter','M','<path d="M9 14l7-10 4 3-7 10-4 1zM4 21h9"/>'],['erase','Eraser','E','<path d="M8 20l-5-5L14 4l6 6-10 10zM8 20h12M9 9l6 6"/>'],
    ['line','Line','L','<path d="M5 19L19 5"/>'],['arrow','Arrow','A','<path d="M5 19L19 5M10 5h9v9"/>'],['rect','Rectangle','R','<rect x="4" y="5" width="16" height="14" rx="1"/>'],['oval','Ellipse','O','<ellipse cx="12" cy="12" rx="9" ry="7"/>'],
    ['text','Text','T','<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],['laser','Laser pointer: fades away, nothing is drawn','K','<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/>']];

  /* ---------- state ---------- */
  // shapes are never changed in place: an edit makes new objects, so an undo step is just the older list
  let shapes=[],work=null,sel=new Set(),undo=[],redo=[],cam={x:0,y:0,z:1},tool='pen',ink=0,size=1,tap=false;
  let op=null,laser=[],typing=null,clip=[],space=false,penSeen=false,hover=null,W=0,H=0,dpr=1,dirtyB=true,dirtyT=true,raf=0,board=null,boards=[],ready=false,loading=null,sure=false;
  const touches=new Map();let pinch=null;
  const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const r2=v=>Math.round(v*100)/100,toPage=(x,y)=>[x/cam.z+cam.x,y/cam.z+cam.y];
  const at=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  const say=m=>{if(typeof toast==='function')toast(m)};

  /* ---------- shapes ---------- */
  const inkCache=new WeakMap(); // keyed by the points, which stay the same object while a stroke is moved
  function inkOf(s,live){
    let c=live?null:inkCache.get(s.pts);if(c&&c.w===s.w)return c;
    const o=getStroke(s.pts,s.t==='mark'?{size:s.w,thinning:0,smoothing:.6,streamline:.5,simulatePressure:false,last:!live}:{size:s.w,thinning:s.real?.6:.35,smoothing:.6,streamline:.45,simulatePressure:!s.real,last:!live});
    const p=new Path2D();let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
    for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];x0=Math.min(x0,a[0]);y0=Math.min(y0,a[1]);x1=Math.max(x1,a[0]);y1=Math.max(y1,a[1]);
      if(!i)p.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);else p.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
    if(o.length){const a=o[0],b=o[1]||a;p.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
    p.closePath();c={w:s.w,p,b:o.length?[x0,y0,x1,y1]:[0,0,0,0]};if(!live)inkCache.set(s.pts,c);return c;
  }
  function textBox(s){B.save();B.font=`500 ${s.f}px ${FACE}`;const L=s.text.split('\n'),w=Math.max(s.f*.3,...L.map(l=>B.measureText(l).width));B.restore();return[w,L.length*s.f*LH]}
  function bounds(s){
    if(s.pts){const b=inkOf(s).b;return[s.x+b[0],s.y+b[1],s.x+b[2],s.y+b[3]]}
    if(s.t==='text'){const[w,h]=textBox(s);return[s.x,s.y,s.x+w,s.y+h]}
    const p=s.w/2;return[Math.min(s.x,s.x+s.dx)-p,Math.min(s.y,s.y+s.dy)-p,Math.max(s.x,s.x+s.dx)+p,Math.max(s.y,s.y+s.dy)+p];
  }
  const around=list=>list.map(bounds).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1/0,1/0,-1/0,-1/0]);
  function paint(c,s,live){
    c.save();c.translate(s.x,s.y);c.fillStyle=c.strokeStyle=INK[s.c];c.lineWidth=s.w||1;c.lineCap=c.lineJoin='round';
    if(s.pts){if(s.t==='mark')c.globalAlpha*=.35;c.fill(inkOf(s,live).p)}
    else if(s.t==='text'){c.font=`500 ${s.f}px ${FACE}`;c.textBaseline='middle';s.text.split('\n').forEach((l,i)=>c.fillText(l,0,(i+.5)*s.f*LH))}
    else{c.beginPath();
      if(s.t==='rect')c.roundRect(Math.min(0,s.dx),Math.min(0,s.dy),Math.abs(s.dx),Math.abs(s.dy),Math.min(8,Math.abs(s.dx)/2,Math.abs(s.dy)/2));
      else if(s.t==='oval')c.ellipse(s.dx/2,s.dy/2,Math.abs(s.dx/2),Math.abs(s.dy/2),0,0,7);
      else{c.moveTo(0,0);c.lineTo(s.dx,s.dy);
        if(s.t==='arrow'){const a=Math.atan2(s.dy,s.dx),h=Math.min(10+s.w*3,Math.hypot(s.dx,s.dy)*.6);for(const k of[-.5,.5]){c.moveTo(s.dx,s.dy);c.lineTo(s.dx-h*Math.cos(a+k),s.dy-h*Math.sin(a+k))}}}
      c.stroke()}
    c.restore();
  }
  const seg=(px,py,ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,l=vx*vx+vy*vy,t=l?Math.max(0,Math.min(1,((px-ax)*vx+(py-ay)*vy)/l)):0;return Math.hypot(px-ax-t*vx,py-ay-t*vy)};
  function touchesShape(s,x,y,tol){
    const b=bounds(s);if(x<b[0]-tol||y<b[1]-tol||x>b[2]+tol||y>b[3]+tol)return false;
    if(s.t==='text')return true;const px=x-s.x,py=y-s.y,d=(s.w||0)/2+tol;
    if(s.pts){const p=s.pts;if(p.length===1)return Math.hypot(px-p[0][0],py-p[0][1])<=d;for(let i=1;i<p.length;i++)if(seg(px,py,p[i-1][0],p[i-1][1],p[i][0],p[i][1])<=d)return true;return false}
    if(s.t==='rect')return[[0,0,s.dx,0],[s.dx,0,s.dx,s.dy],[s.dx,s.dy,0,s.dy],[0,s.dy,0,0]].some(q=>seg(px,py,...q)<=d);
    if(s.t==='oval'){let a=[s.dx,s.dy/2];for(let i=1;i<=48;i++){const t=i*Math.PI/24,n=[s.dx/2+s.dx/2*Math.cos(t),s.dy/2+s.dy/2*Math.sin(t)];if(seg(px,py,...a,...n)<=d)return true;a=n}return false}
    return seg(px,py,0,0,s.dx,s.dy)<=d;
  }
  const hit=(x,y,tol=7/cam.z)=>{for(let i=shapes.length-1;i>=0;i--)if(touchesShape(shapes[i],x,y,tol))return shapes[i];return null};

  /* ---------- history and saving ---------- */
  function commit(next){undo.push(shapes);if(undo.length>300)undo.shift();redo=[];shapes=next;work=null;changed()}
  function changed(){const ids=new Set(shapes.map(s=>s.id));sel.forEach(i=>ids.has(i)||sel.delete(i));save();draw();bar()}
  function step(from,to){stopOp();if(!from.length)return;to.push(shapes);shapes=from.pop();changed()}
  const IDB=(()=>{let db;const open=()=>db||(db=new Promise((ok,no)=>{const q=indexedDB.open('lazymc-draw',1);q.onupgradeneeded=()=>q.result.createObjectStore('boards',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
    const run=(mode,f)=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction('boards',mode),q=f(t.objectStore('boards'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)}));
    return{all:()=>run('readonly',s=>s.getAll()),put:b=>run('readwrite',s=>s.put(b)),del:i=>run('readwrite',s=>s.delete(i))}})();
  let timer=0;
  const status=(m,bad)=>{const e=$('#dSaved');e.textContent=m;e.classList.toggle('bad',!!bad)};
  function save(){if(!board)return;clearTimeout(timer);timer=setTimeout(flush,400)}
  function flush(){if(!timer||!board)return Promise.resolve();clearTimeout(timer);timer=0;Object.assign(board,{shapes,cam:{...cam}});
    return IDB.put({...board}).then(()=>status('Saved on this device'),()=>status('Not saved: storage is full or blocked',true))}
  addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});

  /* ---------- boards ---------- */
  function listBoards(){$('#dBoards').innerHTML='';boards.forEach(b=>{const o=new Option(b.name,b.id,false,b===board);$('#dBoards').add(o)});$('#dDel').textContent=sure?'Yes, delete':'Delete';try{localStorage.setItem('lazymc-draw-last',board.id)}catch(e){}}
  function use(b){stopOp();board=b;shapes=b.shapes||[];cam={x:0,y:0,z:1,...b.cam};undo=[];redo=[];sel.clear();sure=false;listBoards();draw();bar()}
  function fresh(){let n=1;while(boards.some(b=>b.name==='Board '+n))n++;const b={id:newId(),name:'Board '+n,made:Date.now(),shapes:[],cam:{x:0,y:0,z:1}};boards.push(b);return b}
  async function load(){
    try{boards=(await IDB.all()).sort((a,b)=>a.made-b.made)}catch(e){boards=[];status('Drawings cannot be saved here: storage is blocked',true)}
    let last;try{last=localStorage.getItem('lazymc-draw-last')}catch(e){}
    use(boards.find(b=>b.id===last)||boards[0]||fresh());ready=true;
  }
  $('#dBoards').onchange=async e=>{const i=e.target.value;stopOp();await flush();use(boards.find(b=>b.id===i))};
  $('#dAdd').onclick=async()=>{stopOp();await flush();use(fresh());save();say('New board')};
  $('#dName').onclick=()=>{const i=$('#dRen');i.hidden=false;i.value=board.name;$('#dBoards').hidden=true;i.focus();i.select()};
  function named(ok){const i=$('#dRen');if(i.hidden)return;i.hidden=true;$('#dBoards').hidden=false;const n=i.value.trim();if(ok&&n){board.name=n;save();listBoards()}}
  $('#dRen').onblur=()=>named(true);$('#dRen').onkeydown=e=>{if(e.key==='Enter')named(true);else if(e.key==='Escape')named(false)};
  $('#dDel').onclick=async()=>{if(!sure){sure=true;listBoards();return}
    stopOp();clearTimeout(timer);timer=0;const b=board;try{await IDB.del(b.id)}catch(e){say('Could not delete the board');return}
    boards=boards.filter(x=>x!==b);use(boards[0]||fresh());say(b.name+' deleted')};
  $('#dDel').onblur=()=>{if(sure){sure=false;$('#dDel').textContent='Delete'}};

  /* ---------- drawing the screen: saved shapes below, whatever is moving on top ---------- */
  function draw(b=true,t=true){dirtyB=dirtyB||b;dirtyT=dirtyT||t;if(!raf)raf=requestAnimationFrame(frame)}
  const view=c=>c.setTransform(dpr*cam.z,0,0,dpr*cam.z,-cam.x*cam.z*dpr,-cam.y*cam.z*dpr);
  function frame(){
    raf=0;if(!W||app.dataset.mode!=='draw')return;
    if(dirtyB){dirtyB=false;B.setTransform(1,0,0,1,0,0);B.clearRect(0,0,base.width,base.height);
      let g=28;while(g*cam.z<18)g*=4;while(g*cam.z>90)g/=4;B.setTransform(dpr,0,0,dpr,0,0);B.fillStyle='rgba(255,255,255,.13)'; // dot grid
      const q=g*cam.z;for(let x=-((cam.x*cam.z)%q+q)%q;x<W;x+=q)for(let y=-((cam.y*cam.z)%q+q)%q;y<H;y+=q)B.fillRect(x-.75,y-.75,1.5,1.5);
      view(B);const a=toPage(0,0),z=toPage(W,H);
      for(const s of work||shapes){if(typing&&typing.id===s.id)continue;const b=bounds(s);if(b[2]<a[0]||b[3]<a[1]||b[0]>z[0]||b[1]>z[1])continue;B.globalAlpha=op&&op.gone&&op.gone.has(s.id)?.2:1;paint(B,s)}
      B.globalAlpha=1}
    if(dirtyT){dirtyT=false;T.setTransform(1,0,0,1,0,0);T.clearRect(0,0,top.width,top.height);view(T);
      if(op&&op.s)paint(T,op.s,true);
      T.setTransform(dpr,0,0,dpr,0,0);
      const b=tool==='select'&&box();if(b){T.strokeStyle='#e8e8ec';T.lineWidth=1.5;T.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);T.fillStyle='#0b0b0d';for(const[x,y]of corners(b)){T.beginPath();T.rect(x-5,y-5,10,10);T.fill();T.stroke()}}
      if(op&&op.k==='brush'){const[x0,y0,x1,y1]=op.r;T.fillStyle='rgba(255,255,255,.07)';T.strokeStyle='rgba(255,255,255,.5)';T.lineWidth=1;T.beginPath();T.rect(x0,y0,x1-x0,y1-y0);T.fill();T.stroke()}
      if(tool==='erase'&&hover){T.strokeStyle='rgba(255,255,255,.7)';T.lineWidth=1.5;T.beginPath();T.arc(hover[0],hover[1],9,0,7);T.stroke()}
      if(tool==='laser'){const now=performance.now();laser=laser.filter(p=>now-p[2]<900);
        T.strokeStyle='#ff4d4d';T.lineCap='round';T.shadowColor='#ff2a2a';T.shadowBlur=12;
        for(let i=1;i<laser.length;i++){const p=laser[i-1],n=laser[i],k=1-(now-n[2])/900;T.globalAlpha=k;T.lineWidth=1+5*k;T.beginPath();T.moveTo(p[0],p[1]);T.lineTo(n[0],n[1]);T.stroke()}
        T.globalAlpha=1;if(hover){T.fillStyle='#ff5c5c';T.beginPath();T.arc(hover[0],hover[1],5,0,7);T.fill()}T.shadowBlur=0;
        if(laser.length)draw(false,true)}}
    if(typing)placeText();
    $('#dZoom').textContent=Math.round(cam.z*100)+'%';
  }
  function fitCanvas(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;dpr=Math.min(devicePixelRatio||1,3);W=r.width;H=r.height;for(const c of[base,top]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}dirtyB=dirtyT=true;cancelAnimationFrame(raf);frame()}
  new ResizeObserver(fitCanvas).observe(stage);
  if(document.fonts)document.fonts.ready.then(()=>draw());

  /* ---------- selection ---------- */
  const picked=()=>(work||shapes).filter(s=>sel.has(s.id));
  function box(){const p=picked();if(!p.length||(typing&&sel.has(typing.id)))return null;const b=around(p),k=(x,y)=>[(x-cam.x)*cam.z,(y-cam.y)*cam.z];const[a,c]=[k(b[0],b[1]),k(b[2],b[3])];return[a[0]-6,a[1]-6,c[0]+6,c[1]+6]}
  const corners=b=>[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];
  const shift=(s,dx,dy)=>({...s,x:r2(s.x+dx),y:r2(s.y+dy)});
  function scale(s,ax,ay,kx,ky){const o={...s,x:r2(ax+(s.x-ax)*kx),y:r2(ay+(s.y-ay)*ky)};if(s.pts)o.pts=s.pts.map(p=>[r2(p[0]*kx),r2(p[1]*ky),p[2]]);else if(s.t==='text')o.f=r2(s.f*kx);else{o.dx=r2(s.dx*kx);o.dy=r2(s.dy*ky)}return o}
  const remove=()=>{if(sel.size)commit(shapes.filter(s=>!sel.has(s.id)))};
  function paste(list,d){const c=list.map(s=>({...shift(s,d,d),id:newId()}));if(!c.length)return;commit([...shapes,...c]);sel=new Set(c.map(s=>s.id));setTool('select')}

  /* ---------- pointer: mouse, pen, touch and touchpad ---------- */
  const pressure=e=>e.pointerType==='pen'&&e.pressure?e.pressure:.5;
  function addPoints(e){ // the browser groups fast movement into one event; the in-between points keep curves round
    const s=op.s,list=e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e],r=stage.getBoundingClientRect();
    for(const q of list){const[x,y]=toPage(q.clientX-r.left,q.clientY-r.top),l=s.pts[s.pts.length-1],n=[r2(x-s.x),r2(y-s.y),r2(pressure(q))];if(Math.hypot(n[0]-l[0],n[1]-l[1])*cam.z>=.6)s.pts.push(n)}
  }
  function startPinch(){const[a,b]=[...touches.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,z:cam.z,p:toPage((a[0]+b[0])/2,(a[1]+b[1])/2)}}
  stage.addEventListener('pointerdown',e=>{
    if(!ready||e.target===$('#dText'))return;e.preventDefault();stage.focus({preventScroll:true});const p=at(e);
    if(e.pointerType==='pen')penSeen=true;
    if(e.pointerType==='touch'){touches.set(e.pointerId,p);if(touches.size===2){op=null;work=null;startPinch();draw();return}if(touches.size>2)return}
    if(op&&op.latched){finish();op={k:'none'};return} // touchpad mode: the second tap ends the stroke
    if(op)return;
    const wasTyping=!!typing;endText();try{stage.setPointerCapture(e.pointerId)}catch(x){}
    const g=toPage(...p);hover=p;
    if(e.button===1||e.button===2||space||tool==='hand'||(e.pointerType==='touch'&&penSeen&&tool!=='select')){op={k:'pan',p,c:{...cam}};stage.classList.add('grab');return}
    if(e.button!==0)return;
    if(tool==='pen'||tool==='mark'){op={k:'ink',p,s:{id:newId(),t:tool,x:r2(g[0]),y:r2(g[1]),pts:[[0,0,pressure(e)]],c:ink,w:PEN[size]*(tool==='mark'?4:1),real:e.pointerType==='pen'}}}
    else if(tool==='erase'){op={k:'erase',g,gone:new Set()};erase(g)}
    else if(tool==='text')op=wasTyping?{k:'none'}:{k:'text',g};
    else if(tool==='laser')op={k:'none'};
    else if(tool==='select'){
      const b=box(),i=b?corners(b).findIndex(c=>Math.abs(c[0]-p[0])<11&&Math.abs(c[1]-p[1])<11):-1;
      if(i>=0){const o=around(picked()),c=corners(o);op={k:'size',a:c[(i+2)%4],c:c[i],from:shapes}}
      else{const h=hit(...g),inside=b&&p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3];
        if(h&&e.shiftKey){sel.has(h.id)?sel.delete(h.id):sel.add(h.id);op={k:'none'}}
        else if(h||inside){if(h&&!sel.has(h.id)){sel=new Set([h.id])}op={k:'move',g}}
        else{if(!e.shiftKey)sel.clear();op={k:'brush',p,r:[...p,...p],keep:new Set(sel)}}}
      bar()}
    else op={k:'shape',s:{id:newId(),t:tool,x:r2(g[0]),y:r2(g[1]),dx:0,dy:0,c:ink,w:LINE[size]}};
    draw(tool==='erase',true);
  });
  stage.addEventListener('pointermove',e=>{
    const p=at(e);hover=e.pointerType==='touch'&&!touches.size?null:p;
    if(e.pointerType==='touch'&&touches.has(e.pointerId)){touches.set(e.pointerId,p);
      if(pinch&&touches.size>=2){const[a,b]=[...touches.values()],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];cam.z=clampZ(pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d);cam.x=pinch.p[0]-m[0]/cam.z;cam.y=pinch.p[1]-m[1]/cam.z;draw();save();return}}
    if(pinch)return;
    if(tool==='laser'){laser.push([...p,performance.now()]);draw(false,true)}
    if(!op){if(tool==='erase')draw(false,true);return}
    const g=toPage(...p);
    if(op.k==='ink'){addPoints(e);draw(false,true)}
    else if(op.k==='pan'){cam.x=op.c.x-(p[0]-op.p[0])/cam.z;cam.y=op.c.y-(p[1]-op.p[1])/cam.z;draw()}
    else if(op.k==='erase'){const d=Math.hypot(g[0]-op.g[0],g[1]-op.g[1]),n=Math.max(1,Math.ceil(d*cam.z/5)),f=op.g;for(let i=1;i<=n;i++)erase([f[0]+(g[0]-f[0])*i/n,f[1]+(g[1]-f[1])*i/n]);op.g=g;draw()}
    else if(op.k==='shape'){let dx=g[0]-op.s.x,dy=g[1]-op.s.y;
      if(e.shiftKey){if(tool==='rect'||tool==='oval'){const m=Math.max(Math.abs(dx),Math.abs(dy));dx=m*(dx<0?-1:1);dy=m*(dy<0?-1:1)}else{const a=Math.round(Math.atan2(dy,dx)/(Math.PI/12))*Math.PI/12,l=Math.hypot(dx,dy);dx=l*Math.cos(a);dy=l*Math.sin(a)}}
      op.s={...op.s,dx:r2(dx),dy:r2(dy)};draw(false,true)}
    else if(op.k==='move'){const dx=g[0]-op.g[0],dy=g[1]-op.g[1];if(!work&&Math.hypot(dx,dy)*cam.z<3)return;work=shapes.map(s=>sel.has(s.id)?shift(s,dx,dy):s);draw()}
    else if(op.k==='size'){const[ax,ay]=op.a,f=(v,a,c)=>Math.abs(c-a)<.01?1:Math.max(.05,(v-a)/(c-a));let kx=f(g[0],ax,op.c[0]),ky=f(g[1],ay,op.c[1]);
      if(e.shiftKey||picked().some(s=>s.t==='text'))kx=ky=Math.max(kx,ky);work=shapes.map(s=>sel.has(s.id)?scale(s,ax,ay,kx,ky):s);draw()}
    else if(op.k==='brush'){op.r=[Math.min(p[0],op.p[0]),Math.min(p[1],op.p[1]),Math.max(p[0],op.p[0]),Math.max(p[1],op.p[1])];const a=toPage(op.r[0],op.r[1]),z=toPage(op.r[2],op.r[3]);
      sel=new Set(op.keep);for(const s of shapes){const b=bounds(s);if(b[0]<z[0]&&b[2]>a[0]&&b[1]<z[1]&&b[3]>a[1])sel.add(s.id)}draw(false,true)}
  });
  function erase(g){for(const s of shapes)if(!op.gone.has(s.id)&&touchesShape(s,g[0],g[1],8/cam.z))op.gone.add(s.id)}
  function finish(){
    const o=op;op=null;stage.classList.remove('grab');if(!o)return;
    if(o.k==='ink')commit([...shapes,o.s]);
    else if(o.k==='shape'){if(Math.hypot(o.s.dx,o.s.dy)*cam.z>4)commit([...shapes,o.s])}
    else if(o.k==='erase'){if(o.gone.size)commit(shapes.filter(s=>!o.gone.has(s.id)))}
    else if((o.k==='move'||o.k==='size')&&work)commit(work);
    else if(o.k==='text')startText({id:newId(),t:'text',x:r2(o.g[0]),y:r2(o.g[1]-FONT[size]*LH/2),text:'',c:ink,f:FONT[size]});
    else if(o.k==='pan')save();
    draw();bar();
  }
  const stopOp=()=>{endText();if(op&&op.k==='ink')finish();op=null;work=null;pinch=null;touches.clear();stage.classList.remove('grab')};
  function up(e){
    if(e.pointerType==='touch'){touches.delete(e.pointerId);if(pinch){if(touches.size<2){pinch=null;op=touches.size?{k:'none'}:null}return}if(!touches.size)hover=null}
    if(!op||op.latched)return;
    if(op.k==='ink'&&tap&&e.type==='pointerup'&&e.pointerType==='mouse'){const p=at(e);if(Math.hypot(p[0]-op.p[0],p[1]-op.p[1])<5){op.latched=true;return}} // touchpad mode: keep drawing with no button held
    finish();
  }
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  stage.addEventListener('pointerleave',()=>{hover=null;if(op&&op.latched)finish();draw(false,true)});
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('dblclick',e=>{if(tool!=='select'||!ready)return;const h=hit(...toPage(...at(e)));if(h&&h.t==='text')startText(h)});

  /* ---------- zoom and two-finger touchpad gestures ---------- */
  const clampZ=z=>Math.min(8,Math.max(.1,z));
  function zoomTo(z,x=W/2,y=H/2){const p=toPage(x,y);cam.z=clampZ(z);cam.x=p[0]-x/cam.z;cam.y=p[1]-y/cam.z;draw();save()}
  stage.addEventListener('wheel',e=>{e.preventDefault();if(!ready)return;const k=e.deltaMode===1?16:e.deltaMode===2?H:1;
    if(e.ctrlKey||e.metaKey)zoomTo(cam.z*Math.exp(-Math.max(-24,Math.min(24,e.deltaY*k))*.01),...at(e)); // a touchpad pinch arrives as ctrl + wheel
    else{cam.x+=e.deltaX*k/cam.z;cam.y+=e.deltaY*k/cam.z;draw();save()}},{passive:false});
  let gz=1;stage.addEventListener('gesturestart',e=>{e.preventDefault();gz=cam.z});stage.addEventListener('gesturechange',e=>{e.preventDefault();if(touches.size<2)zoomTo(gz*e.scale,...at(e))}); // Mac app (WebKit)
  function fit(){if(!shapes.length){cam={x:0,y:0,z:1};draw();save();return}const b=around(shapes),w=b[2]-b[0],h=b[3]-b[1];
    const wide=W>800,l=24,r=wide?116:24,t=72,m=wide?78:180; // keep clear of the floating panels
    cam.z=clampZ(Math.min(2,(W-l-r)/Math.max(1,w),Math.max(80,H-t-m)/Math.max(1,h)));cam.x=(b[0]+b[2])/2-(l+W-r)/2/cam.z;cam.y=(b[1]+b[3])/2-(t+H-m)/2/cam.z;draw();save()}

  /* ---------- text ---------- */
  const ta=$('#dText');
  function placeText(){const[w,h]=textBox({...typing,text:ta.value+' '}),z=cam.z;Object.assign(ta.style,{left:(typing.x-cam.x)*z+'px',top:(typing.y-cam.y)*z+'px',fontSize:typing.f*z+'px',width:(w+typing.f)*z+'px',height:h*z+'px',color:INK[typing.c]})}
  function startText(s){endText();typing=s;ta.value=s.text;ta.hidden=false;placeText();draw();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}
  function endText(){if(!typing)return;const s=typing,v=ta.value.replace(/\s+$/,''),old=shapes.some(x=>x.id===s.id);typing=null;ta.hidden=true;
    if(old){if(!v)commit(shapes.filter(x=>x.id!==s.id));else if(v!==s.text)commit(shapes.map(x=>x.id===s.id?{...s,text:v}:x))}else if(v)commit([...shapes,{...s,text:v}]);draw()}
  ta.addEventListener('input',placeText);ta.addEventListener('blur',endText);
  ta.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'||(e.key==='Enter'&&(e.ctrlKey||e.metaKey))){e.preventDefault();endText();stage.focus()}});

  /* ---------- toolbar ---------- */
  $('#dTools').innerHTML=TOOLS.map(([k,n,key,d])=>`<button data-t="${k}" aria-label="${n}" title="${n} (${key})" aria-pressed="false">${I(d)}</button>`).join('');
  $('#dInk').innerHTML=INK.map((c,i)=>`<button data-c="${i}" style="--c:${c}" aria-label="${INKN[i]}" title="${INKN[i]}" aria-pressed="false"></button>`).join('');
  $('#dSize').innerHTML=SIZEN.map((n,i)=>`<button data-z="${i}" aria-label="${n}" title="${n}" aria-pressed="false"><i style="width:${5+i*5}px;height:${5+i*5}px"></i></button>`).join('');
  function bar(){
    const press=(q,f)=>document.querySelectorAll(q).forEach(b=>b.setAttribute('aria-pressed',f(b)));
    press('#dTools button',b=>b.dataset.t===tool);press('#dInk button',b=>+b.dataset.c===ink);press('#dSize button',b=>+b.dataset.z===size);
    $('#dTap').setAttribute('aria-pressed',tap);$('#dUndo').disabled=!undo.length;$('#dRedo').disabled=!redo.length;$('#dClear').disabled=!shapes.length;stage.dataset.tool=tool;
  }
  function setTool(t){stopOp();tool=t;if(t!=='select')sel.clear();laser=[];draw();bar()}
  const restyle=f=>{if(typing){typing=f(typing);placeText();return}if(sel.size)commit(shapes.map(s=>sel.has(s.id)?f(s):s))};
  const resized=s=>s.t==='text'?{...s,f:FONT[size]}:{...s,w:s.pts?PEN[size]*(s.t==='mark'?4:1):LINE[size]};
  $('#draw').addEventListener('mousedown',e=>{if(e.target.closest('.dbar button'))e.preventDefault()}); // the board keeps the keyboard
  $('#dTools').onclick=e=>{const b=e.target.closest('button');if(b)setTool(b.dataset.t)};
  $('#dInk').onclick=e=>{const b=e.target.closest('button');if(!b)return;ink=+b.dataset.c;restyle(s=>({...s,c:ink}));bar()};
  $('#dSize').onclick=e=>{const b=e.target.closest('button');if(!b)return;size=+b.dataset.z;restyle(resized);bar()};
  $('#dTap').onclick=()=>{stopOp();tap=!tap;if(tap&&tool!=='pen'&&tool!=='mark')setTool('pen');bar();say(tap?'Click once to start, move to draw, click again to stop':'Hold the button to draw')};
  $('#dUndo').onclick=()=>step(undo,redo);$('#dRedo').onclick=()=>step(redo,undo);
  $('#dClear').onclick=()=>{stopOp();if(shapes.length){commit([]);say('Board cleared. Undo brings it back')}};
  $('#dIn').onclick=()=>zoomTo(cam.z*1.25);$('#dOut').onclick=()=>zoomTo(cam.z/1.25);$('#dZoom').onclick=()=>zoomTo(1);$('#dFit').onclick=fit;

  /* ---------- picture of the board (or of the selection) ---------- */
  async function picture(){
    stopOp();const list=sel.size?picked():shapes;if(!list.length){say('Draw something first');return null}
    const b=around(list),pad=32,w=b[2]-b[0]+pad*2,h=b[3]-b[1]+pad*2,k=Math.min(2,8000/w,8000/h),c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
    const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.setTransform(k,0,0,k,(pad-b[0])*k,(pad-b[1])*k);list.forEach(s=>paint(x,s));
    return new Promise(ok=>c.toBlob(ok,'image/png'));
  }
  $('#dSave').onclick=async()=>{const p=await picture();if(!p)return;const name=board.name.replace(/[\\/:*?"<>|]+/g,' ').trim()+'.png',f=new File([p],name,{type:'image/png'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(p);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);say('Picture saved to your downloads')};
  $('#dCopy').onclick=async()=>{const p=await picture();if(!p)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':p})]);say('Picture copied')}catch(e){say('Could not copy. Use Save picture')}};

  /* ---------- keyboard ---------- */
  const inField=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  document.addEventListener('keydown',e=>{
    if(app.dataset.mode!=='draw'||!ready||inField(e)||document.body.classList.contains('intro-on'))return;
    const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;let used=true;
    if(mod){if(k==='z')e.shiftKey?step(redo,undo):step(undo,redo);else if(k==='y')step(redo,undo);else if(k==='a'){setTool('select');sel=new Set(shapes.map(s=>s.id));draw()}
      else if(k==='d')paste(picked(),20);else if(k==='c'&&sel.size)clip=picked();else if(k==='v'&&clip.length){paste(clip,20);clip=picked()}
      else if(k==='='||k==='+')zoomTo(cam.z*1.25);else if(k==='-')zoomTo(cam.z/1.25);else if(k==='0')zoomTo(1);else used=false}
    else if(e.altKey)used=false;
    else if(k===' '){if(e.target.tagName==='BUTTON')return;space=true;stage.classList.add('space')}
    else if(k==='escape'){if(op){const ink=op.k==='ink'&&op.latched;if(ink)finish();op=null;work=null;stage.classList.remove('grab')}else if(sel.size)sel.clear();else setTool('select');draw();bar()}
    else if(k==='delete'||k==='backspace')remove();
    else if(k.startsWith('arrow')&&sel.size){const d=e.shiftKey?10:1,v={arrowleft:[-d,0],arrowright:[d,0],arrowup:[0,-d],arrowdown:[0,d]}[k];commit(shapes.map(s=>sel.has(s.id)?shift(s,...v):s))}
    else{const t=TOOLS.find(t=>t[2].toLowerCase()===k);if(t&&!e.repeat)setTool(t[0]);else used=false}
    if(used)e.preventDefault();
  });
  const noSpace=()=>{space=false;stage.classList.remove('space')};
  document.addEventListener('keyup',e=>{if(e.key===' ')noSpace()});addEventListener('blur',noSpace);

  bar();
  return{open(){if(!loading)loading=load();fitCanvas();draw();stage.focus({preventScroll:true})},close(){stopOp();flush()}};
})();
