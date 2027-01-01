// Lazymc Studio: the Notes workspace. One note and one to-do list per day, saved on this device.
// Every day has its own localStorage key, lazymc-note-YYYY-MM-DD: {html, todos:[{id,text,done,high,moved}]}.
// js/app.js calls lazymcNotes.open() when the Notes button is pressed.
window.lazymcNotes=(function(){
  const $=s=>document.querySelector(s),KEY='lazymc-note-';
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ed=$('#nEd'),list=$('#nTodos'),days=$('#nDays'),cal=$('#nCal'),tools=$('#nTools'),saved=$('#nSaved');

  /* ---------- dates: always local, never UTC ---------- */
  const two=n=>String(n).padStart(2,'0');
  const keyOf=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
  const dateOf=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
  const today=()=>keyOf(new Date());
  const shift=(k,n)=>{const d=dateOf(k);d.setDate(d.getDate()+n);return keyOf(d)};
  const long=k=>dateOf(k).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const short=k=>dateOf(k).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});

  /* ---------- storage ---------- */
  // only the formatting the toolbar can make is kept; anything else becomes plain text
  const OK=new Set(['B','STRONG','I','EM','U','S','STRIKE','DIV','P','BR','H3','UL','OL','LI','SPAN']);
  function clean(html){
    const doc=new DOMParser().parseFromString(html||'','text/html');
    doc.body.querySelectorAll('*').forEach(el=>{
      if(!OK.has(el.tagName)){el.replaceWith(...el.childNodes);return}
      const hi=el.tagName==='SPAN'&&/background-color/.test(el.getAttribute('style')||'')&&!/transparent|rgba\(0, 0, 0, 0\)/.test(el.getAttribute('style'));
      const cls=el.tagName==='UL'&&el.classList.contains('ck')?'ck':el.tagName==='LI'&&el.classList.contains('done')?'done':'';
      [...el.attributes].forEach(a=>el.removeAttribute(a.name));
      if(cls)el.className=cls;if(hi)el.style.backgroundColor=HI;
    });
    return doc.body.innerHTML.replace(/\u200b/g,'');
  }
  const HI='rgb(106, 84, 18)';
  const plain=html=>{const b=new DOMParser().parseFromString((html||'').replace(/<(div|p|li|h3|br)\b/g,' <$1'),'text/html').body;return b.textContent.replace(/\u200b/g,'').replace(/\s+/g,' ').trim()};
  function load(k){
    try{const d=JSON.parse(localStorage.getItem(KEY+k));if(d)return{html:String(d.html||''),todos:Array.isArray(d.todos)?d.todos:[]}}catch(e){}
    return{html:'',todos:[]};
  }
  function store(k,d){
    try{
      if(!plain(d.html)&&!d.todos.length)localStorage.removeItem(KEY+k);else localStorage.setItem(KEY+k,JSON.stringify(d));
      saved.textContent='Saved on this device';saved.classList.remove('bad');return true;
    }catch(e){saved.textContent='Not saved: storage is full or blocked';saved.classList.add('bad');return false}
  }
  function allDays(){
    const out=[];
    try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(KEY)&&/^\d{4}-\d\d-\d\d$/.test(k.slice(KEY.length)))out.push(k.slice(KEY.length))}}catch(e){}
    return out.sort().reverse();
  }

  /* ---------- state ---------- */
  let day=today(),data=load(day),month=day.slice(0,7),query='';
  const save=()=>{data.html=ed.innerHTML;store(day,data);renderSide();count()};
  function count(){const n=(ed.innerText.replace(/\u200b/g,'').match(/\S+/g)||[]).length;$('#nWords').textContent=n+(n===1?' word':' words');ed.classList.toggle('blank',!ed.textContent.trim()&&!ed.querySelector('li,h3'))}

  /* ---------- left: calendar, search, past days ---------- */
  function renderCal(have){
    const[y,m]=month.split('-').map(Number),first=new Date(y,m-1,1),lead=(first.getDay()+6)%7,n=new Date(y,m,0).getDate(),now=today();
    $('#nMonth').textContent=first.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    let h=['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>`<span class="nwd">${d}</span>`).join('')+'<span></span>'.repeat(lead);
    for(let d=1;d<=n;d++){const k=month+'-'+two(d);h+=`<button data-day="${k}" class="${have.has(k)?'has':''}${k===now?' now':''}" aria-pressed="${k===day}" aria-label="${long(k)}${have.has(k)?', has notes':''}">${d}</button>`}
    cal.innerHTML=h;
  }
  function renderSide(){
    const keys=allDays();renderCal(new Set(keys));
    const q=query.toLowerCase(),rows=[];
    for(const k of keys){
      const d=k===day?data:load(k),text=plain(d.html),tasks=d.todos.filter(t=>!t.moved);
      if(q&&!(text+' '+d.todos.map(t=>t.text).join(' ')+' '+long(k)).toLowerCase().includes(q))continue;
      const hit=q?text.toLowerCase().indexOf(q):-1,from=Math.max(0,hit-20),snip=(from?'…':'')+text.slice(from,from+90);
      rows.push(`<button class="nday" data-day="${k}" aria-pressed="${k===day}"><strong>${k===today()?'Today':short(k)}</strong>${tasks.length?`<em>${tasks.filter(t=>t.done).length}/${tasks.length} done</em>`:''}<span>${esc(snip||(tasks[0]||d.todos[0]||{text:''}).text)}</span></button>`);
    }
    days.innerHTML=rows.join('')||`<p class="hint">${q?'No notes match your search.':'Days you write in will be listed here.'}</p>`;
  }
  function go(k){
    day=k;data=load(k);month=k.slice(0,7);
    ed.innerHTML=clean(data.html);$('#nDate').textContent=long(k);$('#nToday').hidden=k===today();
    saved.textContent='Saves as you type';saved.classList.remove('bad');
    renderSide();renderTodos();count();marks();
  }
  const pick=e=>{const b=e.target.closest('[data-day]');if(b)go(b.dataset.day)};
  cal.addEventListener('click',pick);days.addEventListener('click',pick);
  $('#nPrevM').onclick=()=>moveMonth(-1);$('#nNextM').onclick=()=>moveMonth(1);
  function moveMonth(n){const[y,m]=month.split('-').map(Number);month=keyOf(new Date(y,m-1+n,1)).slice(0,7);renderCal(new Set(allDays()))}
  $('#nSearch').oninput=e=>{query=e.target.value.trim();renderSide()};
  $('#nPrev').onclick=()=>go(shift(day,-1));$('#nNext').onclick=()=>go(shift(day,1));$('#nToday').onclick=()=>go(today());

  /* ---------- middle: the note ---------- */
  const cmd=(c,v)=>document.execCommand(c,false,v);
  const at=sel=>{const s=getSelection();if(!s.rangeCount)return null;let n=s.anchorNode;if(n&&n.nodeType!==1)n=n.parentElement;if(!n||!ed.contains(n))return null;const f=n.closest(sel);return f&&f!==ed&&ed.contains(f)?f:null};
  const lit=()=>!!at('span[style*="background-color"]:not([style*="transparent"])');
  function stepOut(){ // highlight off at the cursor: split the highlight there, so what is typed next is plain
    const sp=at('span[style*="background-color"]'),s=getSelection(),r=s.getRangeAt(0),gap=document.createTextNode('\u200b');
    r.setEndAfter(sp);const rest=r.extractContents();sp.after(gap,...[...rest.childNodes].filter(n=>n.textContent));
    if(!sp.textContent)sp.remove();s.collapse(gap,1);
  }
  const act={
    bold:()=>cmd('bold'),italic:()=>cmd('italic'),underline:()=>cmd('underline'),strike:()=>cmd('strikeThrough'),
    mark:()=>{const on=lit();if(on&&getSelection().isCollapsed){stepOut();return}cmd('styleWithCSS',true);cmd('hiliteColor',on?'transparent':HI);cmd('styleWithCSS',false)},
    head:()=>cmd('formatBlock',at('h3')?'div':'h3'),
    ul:()=>{const u=at('ul');if(u&&u.classList.contains('ck')){u.classList.remove('ck');u.querySelectorAll('.done').forEach(l=>l.classList.remove('done'))}else cmd('insertUnorderedList')},
    ol:()=>cmd('insertOrderedList'),
    check:()=>{const u=at('ul');if(u&&u.classList.contains('ck')){cmd('insertUnorderedList');return}if(!u)cmd('insertUnorderedList');const v=at('ul');if(v)v.classList.add('ck')},
    undo:()=>cmd('undo'),redo:()=>cmd('redo'),
  };
  function marks(){
    const inside=ed.contains(getSelection().anchorNode),u=inside&&at('ul'),st=c=>{try{return inside&&document.queryCommandState(c)}catch(e){return false}};
    const on={bold:st('bold'),italic:st('italic'),underline:st('underline'),strike:st('strikeThrough'),mark:inside&&lit(),head:!!(inside&&at('h3')),ul:!!u&&!u.classList.contains('ck'),check:!!u&&u.classList.contains('ck'),ol:!!(inside&&at('ol'))};
    tools.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',!!on[b.dataset.act]));
  }
  tools.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()}); // keep the text selection
  tools.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;
    if(!ed.contains(getSelection().anchorNode)||document.activeElement!==ed){ed.focus()}
    act[b.dataset.act]();save();marks()});
  document.addEventListener('selectionchange',()=>{if(document.activeElement===ed)marks()});
  ed.addEventListener('focus',()=>cmd('defaultParagraphSeparator','div'));
  ed.addEventListener('input',e=>{
    if(e.inputType==='insertParagraph'){const l=at('li.done');if(l&&!l.textContent.trim())l.classList.remove('done')} // a new line starts unticked
    save();
  });
  ed.addEventListener('click',e=>{const l=e.target.closest('ul.ck>li');if(l&&e.clientX<l.getBoundingClientRect().left+26){l.classList.toggle('done');save()}});
  ed.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){const l=at('ul.ck>li');if(l){e.preventDefault();l.classList.toggle('done');save()}}});
  ed.addEventListener('paste',e=>{e.preventDefault();cmd('insertText',e.clipboardData.getData('text/plain'))});
  ed.addEventListener('drop',e=>e.preventDefault());

  /* ---------- right: to-do list ---------- */
  const TICK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>';
  const live=()=>data.todos.filter(t=>!t.moved);
  function waiting(){ // unfinished tasks from days before today
    const now=today(),out=[];if(day!==now)return out;
    for(const k of allDays())if(k<now)load(k).todos.forEach(t=>{if(!t.done&&!t.moved)out.push({k,t})});
    return out;
  }
  function renderTodos(){
    const L=live(),done=L.filter(t=>t.done).length,order=t=>t.moved?3:t.done?2:t.high?0:1;
    $('#nProg').textContent=L.length?`${done} of ${L.length} done`:'Nothing to do yet';
    $('#nBar').style.width=(L.length?100*done/L.length:0)+'%';
    list.innerHTML=data.todos.map((t,i)=>({t,i})).sort((a,b)=>order(a.t)-order(b.t)||a.i-b.i).map(({t})=>t.moved
      ?`<li class="moved"><span class="ttext">${esc(t.text)}</span><small>moved to ${short(t.moved)}</small></li>`
      :`<li data-id="${esc(t.id)}" class="${t.done?'done':''}${t.high?' high':''}"><button class="tick" role="checkbox" aria-checked="${!!t.done}" aria-label="Done: ${esc(t.text)}">${TICK}</button><input class="ttext" value="${esc(t.text)}" aria-label="Edit task" maxlength="300"><button class="ico star" aria-pressed="${!!t.high}" aria-label="Important" title="Important"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.4 6.5 20.4l1-6.3L3 9.7l6.2-.9z"/></svg></button><button class="ico del" aria-label="Delete task" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`).join('');
    const w=waiting().length,c=$('#nCarry');c.hidden=!w;c.textContent=`Bring ${w} unfinished ${w===1?'task':'tasks'} from earlier days`;
  }
  const changed=()=>{save();renderTodos()};
  const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  $('#nAdd').addEventListener('submit',e=>{e.preventDefault();const i=$('#nTask'),text=i.value.trim();if(!text)return;data.todos.push({id:newId(),text,done:false,high:false});i.value='';changed();i.focus()});
  const todoOf=e=>{const l=e.target.closest('li[data-id]');return l&&data.todos.find(t=>t.id===l.dataset.id)};
  list.addEventListener('click',e=>{const t=todoOf(e),b=e.target.closest('button');if(!t||!b)return;
    const what=b.classList.contains('tick')?'.tick':b.classList.contains('star')?'.star':'';
    if(what==='.tick')t.done=!t.done;else if(what)t.high=!t.high;else data.todos=data.todos.filter(x=>x!==t);
    changed();const again=what&&list.querySelector(`li[data-id="${t.id}"] ${what}`);if(again)again.focus();else if(!what)$('#nTask').focus()});
  list.addEventListener('input',e=>{const t=todoOf(e);if(t&&e.target.value.trim()){t.text=e.target.value.trim();save()}});
  list.addEventListener('focusout',e=>{const t=todoOf(e);if(t&&e.target.matches('input'))e.target.value=t.text}); // an emptied box gets its text back
  list.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()});
  $('#nCarry').addEventListener('click',()=>{
    const w=waiting(),now=day;w.slice().reverse().forEach(({t})=>data.todos.push({id:newId(),text:t.text,done:false,high:!!t.high}));
    data.html=ed.innerHTML;if(!store(now,data))return; // today is written first, so a failed save never loses a task
    new Set(w.map(x=>x.k)).forEach(k=>{const d=load(k);d.todos.forEach(t=>{if(!t.done&&!t.moved)t.moved=now});store(k,d)});
    renderSide();renderTodos();
  });

  /* ---------- copy the day as plain text, to send as an update ---------- */
  function asText(root){
    let out='';const nl=()=>{if(out&&!out.endsWith('\n'))out+='\n'};
    (function walk(n){n.childNodes.forEach(c=>{
      if(c.nodeType===3){out+=c.data.replace(/\u200b/g,'').replace(/\u00a0/g,' ');return}
      if(c.nodeType!==1)return;if(c.tagName==='BR'){out+='\n';return}
      const block=/^(DIV|P|H3|UL|OL|LI)$/.test(c.tagName);if(block)nl();
      if(c.tagName==='LI'){const p=c.parentElement;out+=p.classList.contains('ck')?(c.classList.contains('done')?'✓ ':'☐ '):p.tagName==='OL'?([...p.children].indexOf(c)+1)+'. ':'• '}
      walk(c);if(block)nl();
    })})(root);
    return out.replace(/\n{3,}/g,'\n\n').trim();
  }
  function update(){
    const L=live(),part=(h,a,m)=>a.length?[h+'\n'+a.map(t=>m+' '+t.text).join('\n')]:[];
    return['Daily update: '+long(day),asText(ed),...part('Done',L.filter(t=>t.done),'✓'),...part('To do',L.filter(t=>!t.done),'☐')].filter(Boolean).join('\n\n');
  }
  $('#nCopy').onclick=async()=>{
    const text=update();let ok=false;
    try{await navigator.clipboard.writeText(text);ok=true}catch(e){const a=document.createElement('textarea');a.value=text;document.body.appendChild(a);a.select();ok=cmd('copy');a.remove()}
    toast(ok?'Daily update copied':'Could not copy');
  };

  // a second window changed a note: show the new version
  addEventListener('storage',e=>{if(!e.key||e.key===KEY+day)go(day);else if(e.key.startsWith(KEY)){renderSide();renderTodos()}});
  let lastToday=today();
  addEventListener('focus',()=>{const n=today();if(n!==lastToday){const follow=day===lastToday;lastToday=n;if(follow)go(n);else{renderSide();$('#nToday').hidden=day===n}}}); // app left open overnight

  return{open(){go(day)}};
})();
