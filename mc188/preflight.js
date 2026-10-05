(() => {
  'use strict';
  const nexusURL = 'https://sparkly-bunny-a6142a.netlify.app/embed?adblock=1&codec=nx1&httpbridge=1&httpbridgews=1&longpollws=1&proxyobfuscate=1&restrict=aHR0cHM6Ly9zb21lc3R1ZmZ2Mi5uZXRsaWZ5LmFwcC9tYzE4OC8%3D&sseproxy=1#aHR0cHM6Ly9zb21lc3R1ZmZ2Mi5uZXRsaWZ5LmFwcC9tYzE4OC8=';

  function knownBlockedEmbed() {
    let current = window;
    try {
      while (current !== current.top) {
        const frame = current.frameElement;
        if (frame && frame.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')) return true;
        current = current.parent;
      }
    } catch (_) { /* Cross-origin parents cannot be inspected. */ }
    // Google Sites' outer frames omit allow-pointer-lock. ancestorOrigins
    // includes these parents even when Nexus is between Sites and the game.
    const ancestors = Array.from(location.ancestorOrigins || []);
    if (window !== window.top) ancestors.push(document.referrer);
    return ancestors.some(value => {
      try { return new URL(value).hostname === 'sites.google.com'; }
      catch (_) { return false; }
    });
  }

  function probeBlockedEmbed() {
    if (window === window.top) return Promise.resolve(false);
    const target = document.createElement('div');
    target.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(target);
    if (typeof target.requestPointerLock !== 'function') {
      target.remove();
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      let finished = false;
      const finish = blocked => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        document.removeEventListener('pointerlockchange', changed);
        if (document.pointerLockElement === target) document.exitPointerLock();
        target.remove();
        resolve(blocked);
      };
      const changed = () => {
        if (document.pointerLockElement === target) finish(false);
      };
      const failed = error => finish(error?.name === 'SecurityError' || /sandbox|allow-pointer-lock/i.test(error?.message || ''));
      const timer = setTimeout(() => finish(false), 1000);
      document.addEventListener('pointerlockchange', changed);
      try {
        const result = target.requestPointerLock();
        if (result && typeof result.then === 'function') result.then(() => finish(false), failed);
      } catch (error) { failed(error); }
      // No-gesture/focus errors do not establish that this embed forbids lock.
    });
  }

  function showOpen() {
    document.documentElement.dataset.mcPreflight = 'blocked';
    const dialog = document.createElement('section');
    dialog.id = 'mc-open-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'mc-open-title');
    dialog.innerHTML = '<div class="mc-open-card"><h1 id="mc-open-title">Open</h1><p>Open the game in a new tab to use full mouse controls.</p><button type="button">Open</button><p class="mc-open-status" role="status"></p></div>';
    const button = dialog.querySelector('button');
    const status = dialog.querySelector('[role="status"]');
    button.addEventListener('click', () => {
      const popup = window.open('about:blank', '_blank');
      if (!popup || popup.closed) {
        status.textContent = 'Allow popups for this site, then click Open again.';
        return;
      }
      try {
        const doc = popup.document;
        doc.title = 'somestuffv2';
        doc.documentElement.style.cssText = 'height:100%;background:#000';
        doc.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#000';
        const frame = doc.createElement('iframe');
        frame.title = 'Game';
        frame.src = nexusURL;
        frame.allow = 'fullscreen *; autoplay *; gamepad *';
        frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
        // No sandbox: the new tab must allow the game to request pointer lock.
        doc.body.appendChild(frame);
        popup.opener = null;
        status.textContent = 'Opened in a new tab.';
      } catch (_) {
        popup.close();
        status.textContent = 'Could not open the game. Please click Open again.';
      }
    });
    document.body.appendChild(dialog);
    button.focus({ preventScroll: true });
  }

  window.__mc188Preflight = async () => {
    if (knownBlockedEmbed() || await probeBlockedEmbed()) {
      showOpen();
      return false;
    }
    document.documentElement.dataset.mcPreflight = 'ready';
    return true;
  };
})();
