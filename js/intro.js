// Lazymc Studio: intro video overlay. Plays intro.mp4 on every start, then fades into the app.
(function(){
  const box=document.getElementById('intro'),v=document.getElementById('introVid'),
        skip=document.getElementById('introSkip'),snd=document.getElementById('introSnd'),bar=document.getElementById('introBar');
  let done=false,guard;
  function end(){if(done)return;done=true;clearTimeout(guard);box.classList.add('out');document.body.classList.remove('intro-on');
    document.removeEventListener('keydown',key,true);setTimeout(()=>{v.pause();v.removeAttribute('src');v.load();box.remove()},900)}
  function key(e){e.stopPropagation();if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();end()}}
  document.addEventListener('keydown',key,true);
  skip.onclick=end; v.onended=end; v.onerror=end;
  snd.onclick=()=>{v.muted=false;snd.hidden=true};
  v.ontimeupdate=()=>{if(v.duration)bar.style.width=(100*v.currentTime/v.duration)+'%'};
  // never let the intro block the app: give up if it hasn't started in 4 s, and cap it at 14 s
  let started=false;
  v.addEventListener('playing',()=>{if(started)return;started=true;clearTimeout(guard);guard=setTimeout(end,((v.duration||10)+4)*1000)});
  guard=setTimeout(()=>{if(!started)end()},7000);
  v.play().catch(()=>{v.muted=true;snd.hidden=false;v.play().catch(end)});
  skip.focus({preventScroll:true});
})();
