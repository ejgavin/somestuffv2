(function () {
  const frameOnly = new URLSearchParams(location.search).get('frameOnly') === '1';

  if (frameOnly) {
    const style = document.createElement('style');
    style.textContent =
      '.site-header,#home,.viewer-bar,#viewerExitImmersive{display:none!important}' +
      'html,body{overflow:hidden;background:#000}' +
      '#fw{position:fixed!important;inset:0!important;z-index:9999!important}' +
      '#fw .viewer-frame{position:absolute;inset:0}';
    document.documentElement.appendChild(style);
    installCloakStorageBridge();
  }

  function installCloakStorageBridge() {
    let peerStorage;
    let ownStorage;
    try {
      const peer = window.top && window.top.opener;
      if (!peer || peer.closed || peer.location.origin !== location.origin) return;
      peerStorage = peer.localStorage;
      ownStorage = window.localStorage;
      // Touch both stores now so blocked access fails before the game starts.
      peerStorage.length;
      ownStorage.length;
    } catch (_) {
      return;
    }

    function snapshot(storage) {
      const result = Object.create(null);
      try {
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (key !== null) result[key] = storage.getItem(key);
        }
      } catch (_) {}
      return result;
    }

    function valueAt(values, key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null;
    }

    function write(storage, key, value) {
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch (_) {}
    }

    // Seed the top-level copy from the Google Sites embedded copy before gme.js
    // starts the selected game. This also carries saves kept by srcdoc games.
    const openerValues = snapshot(peerStorage);
    Object.keys(openerValues).forEach(key => write(ownStorage, key, openerValues[key]));

    let lastPeer = snapshot(peerStorage);
    let lastOwn = snapshot(ownStorage);
    function syncStorage() {
      try {
        const nextPeer = snapshot(peerStorage);
        const nextOwn = snapshot(ownStorage);
        const keys = new Set([...Object.keys(lastPeer), ...Object.keys(lastOwn), ...Object.keys(nextPeer), ...Object.keys(nextOwn)]);
        keys.forEach(key => {
          const peerChanged = valueAt(nextPeer, key) !== valueAt(lastPeer, key);
          const ownChanged = valueAt(nextOwn, key) !== valueAt(lastOwn, key);
          if (peerChanged && !ownChanged) write(ownStorage, key, valueAt(nextPeer, key));
          else if (ownChanged && !peerChanged) write(peerStorage, key, valueAt(nextOwn, key));
          else if (peerChanged && ownChanged && valueAt(nextPeer, key) !== valueAt(nextOwn, key)) {
            // If both copies changed between checks, keep the embedded copy.
            write(ownStorage, key, valueAt(nextPeer, key));
          }
        });
        lastPeer = snapshot(peerStorage);
        lastOwn = snapshot(ownStorage);
      } catch (_) {}
    }

    const timer = window.setInterval(() => {
      try {
        if (window.top.opener.closed) {
          window.clearInterval(timer);
          return;
        }
      } catch (_) {
        window.clearInterval(timer);
        return;
      }
      syncStorage();
    }, 700);
    window.addEventListener('pagehide', syncStorage, { once: true });
  }

  function cloak() {
    const game = typeof state !== 'undefined' ? state.current : null;

    if (!game) {
      alert('Open a game first, then click Cloak.');
      return;
    }

    const win = window.open('about:blank', '_blank');
    if (!win || win.closed) {
      alert('Please allow popups for this site, then click Cloak again.');
      return;
    }

    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('testGame', game.id);
    url.searchParams.set('frameOnly', '1');

    const doc = win.document;
    doc.title = 'Google Classroom';
    doc.body.style.margin = '0';
    doc.body.style.background = '#000';

    const icon = doc.createElement('link');
    icon.rel = 'icon';
    icon.href = 'https://ssl.gstatic.com/classroom/favicon.png';
    doc.head.appendChild(icon);

    const iframe = doc.createElement('iframe');
    iframe.src = url.href;
    iframe.allow = 'fullscreen *; autoplay *; gamepad *';
    iframe.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;';
    doc.body.appendChild(iframe);
  }

  window.cloak = cloak;
})();
