// Lazymc Studio: the logo fades in and out once at start (about a second). A click or any key skips it.
(function(){
  const box=document.getElementById('intro');let done=false;
  function end(){if(done)return;done=true;box.classList.add('out');document.body.classList.remove('intro-on');
    removeEventListener('keydown',end,true);setTimeout(()=>box.remove(),400)}
  box.onclick=end;addEventListener('keydown',end,true);setTimeout(end,1000);
})();
