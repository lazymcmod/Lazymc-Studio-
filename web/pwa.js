// Lazymc Studio as an installable web app: offline cache (sw.js) and a one-line install hint.
// Runs only on the web (https, or localhost while testing); the desktop and Android apps skip it.
(function () {
  const web = (location.protocol === 'https:' && !location.hostname.endsWith('.internal')) ||
              ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!web) return;
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  const KEY = 'lazymc-install-hint';
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let dismissed = false;
  try { dismissed = localStorage.getItem(KEY) === 'no'; } catch (e) {}
  if (standalone || dismissed) return;

  const css = `
  .ihint{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);opacity:0;z-index:60;
    display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:9px 9px 9px 14px;
    background:#101014;border:1px solid #3a3a42;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.6);
    font:500 14px/1.3 'IBM Plex Sans',system-ui,sans-serif;color:#e8e8ee;transition:opacity .35s ease,transform .35s ease}
  .ihint.on{opacity:1;transform:translate(-50%,0)}
  .ihint img{width:30px;height:30px;border-radius:7px;flex:none}
  .ihint b{font-weight:600;color:#fff}
  .ihint button{flex:none;border:0;border-radius:10px;padding:8px 12px;font:600 14px 'IBM Plex Sans',system-ui,sans-serif;cursor:pointer}
  .ihint .go{background:linear-gradient(180deg,#fff,#b9b9c4);color:#000}
  .ihint .x{background:transparent;color:#9a9aa6;padding:8px}`;

  function show(html, onGo) {
    const wait = () => document.body.classList.contains('intro-on') ? setTimeout(wait, 500) : setTimeout(put, 1500);
    function put() {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      const box = document.createElement('div'); box.className = 'ihint'; box.setAttribute('role', 'status');
      box.innerHTML = `<img src="icons/icon-192.png" alt=""><span>${html}</span>` +
        (onGo ? '<button class="go">Install</button>' : '') + '<button class="x" aria-label="Close">&#10005;</button>';
      document.body.appendChild(box);
      requestAnimationFrame(() => box.classList.add('on'));
      const close = () => { box.classList.remove('on'); setTimeout(() => box.remove(), 400); };
      box.querySelector('.x').onclick = () => { try { localStorage.setItem(KEY, 'no'); } catch (e) {} close(); };
      if (onGo) box.querySelector('.go').onclick = () => { close(); onGo(); };
    }
    wait();
  }

  if (ios) {
    // Safari has no install button of its own: point at Share > Add to Home Screen
    show('Install on your iPhone: tap <b>Share</b> <span aria-hidden="true">&#x2191;&#xFE0E;</span> then <b>Add to Home Screen</b>');
  } else {
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      show('Install <b>Lazymc Studio</b> as an app. Works offline.', () => e.prompt());
    });
  }
})();
