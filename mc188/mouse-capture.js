(() => {
  'use strict';

  const canvasSelector = 'canvas._eaglercraftX_canvas_element';
  let canvas = null;
  let grabbed = false;
  let pending = false;
  let sandboxDenied = false;
  let previouslyLocked = false;
  let originalCursor = '';

  function focusCanvas(target) {
    if (target.tabIndex < 0) target.tabIndex = 0;
    try { target.focus({ preventScroll: true }); }
    catch (_) { target.focus(); }
  }

  function isFallback(target) {
    return target === canvas && grabbed && document.pointerLockElement !== target;
  }

  function syncCursor() {
    if (!canvas) return;
    canvas.style.cursor = grabbed ? 'none' : originalCursor;
    canvas.dataset.mcMouseMode = !grabbed ? 'menu'
      : document.pointerLockElement === canvas ? 'locked' : 'inside-embed';
  }

  function failed(error) {
    pending = false;
    if (error && error.name === 'SecurityError' && /sandbox|allow-pointer-lock/i.test(error.message)) {
      if (!sandboxDenied) console.info('[MC188] Embed blocks pointer lock; mouse look remains available inside the game.');
      sandboxDenied = true;
    }
    syncCursor();
  }

  function requestNative() {
    if (!canvas || !grabbed || pending || sandboxDenied ||
        document.pointerLockElement === canvas ||
        typeof canvas.requestPointerLock !== 'function') return;
    // Retry a real lock only while a user gesture is active. Normal mouse
    // events still drive the game if the parent embed forbids pointer lock.
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    pending = true;
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(failed);
    } catch (error) { failed(error); }
  }

  function setGrabbed(target, value) {
    if (target !== canvas) {
      if (canvas) canvas.style.cursor = originalCursor;
      canvas = target;
      originalCursor = target.style.cursor;
    }
    grabbed = Boolean(value);
    syncCursor();
    if (grabbed) {
      focusCanvas(canvas);
      requestNative();
    } else if (document.pointerLockElement === canvas) {
      try { document.exitPointerLock(); } catch (_) {}
    }
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = !!canvas && document.pointerLockElement === canvas;
    pending = false;
    if (locked && !grabbed) {
      document.exitPointerLock();
      return;
    }
    // Esc releasing a real lock must return to the menu, rather than silently
    // enabling the fallback and immediately taking over the mouse again.
    if (previouslyLocked && !locked) grabbed = false;
    previouslyLocked = locked;
    syncCursor();
  });
  document.addEventListener('pointerlockerror', () => {
    pending = false;
    syncCursor();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isFallback(canvas)) {
      grabbed = false;
      syncCursor();
    }
  }, true);
  document.addEventListener('pointerdown', event => {
    if (!event.isTrusted || event.button !== 0 || !event.target.matches?.(canvasSelector)) return;
    focusCanvas(event.target);
    if (event.target === canvas) requestNative();
  }, true);

  window.__mc188Mouse = { setGrabbed, isFallback };

  function replaceOnce(source, before, after) {
    if (source.indexOf(before) === -1 || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error('Unsupported MC188 mouse runtime: expected one matching patch location');
    }
    return source.replace(before, after);
  }

  window.__mc188PrepareLoader = bytes => {
    try {
      return replaceOnce(new TextDecoder().decode(bytes),
        'new Blob([v[A[a]]],{type:"text/javascript;charset=utf-8"})',
        'new Blob([window.__mc188PrepareRuntime(v[A[a]])],{type:"text/javascript;charset=utf-8"})');
    } catch (error) {
      console.warn('[MC188] Mouse fallback loader patch skipped', error);
      return bytes;
    }
  };

  window.__mc188PrepareRuntime = bytes => {
    try {
      let source = new TextDecoder().decode(bytes);
      source = replaceOnce(source,
        'function t(l){if(Ba){Ca=!!l;var A=performance.now()|0;if(l){xa=!0;try{R.requestPointerLock()}catch(T){}-1!==ua&&window.clearTimeout(ua);ua=-1;3E3>A-fb&&(ua=window.setTimeout(function(){try{R.requestPointerLock()}catch(T){}},3100-(A-fb)))}else if(-1!==ua&&window.clearTimeout(ua),ua=-1,!xa)try{document.exitPointerLock()}catch(T){}}}',
        'function t(l){Ca=!!l;xa=!1;window.__mc188Mouse.setGrabbed(R,Ca)}');
      source = replaceOnce(source,
        'const l=document.pointerLockElement===R;l||Ca&&(fb=performance.now()|0);Ca=l',
        'const l=document.pointerLockElement===R;l||Ca&&(fb=performance.now()|0);Ca=l||window.__mc188Mouse.isFallback(R)');
      source = replaceOnce(source,
        'I.isPointerLocked=function(){return Ba&&(xa||document.pointerLockElement===R)}',
        'I.isPointerLocked=function(){return Ba&&(xa||document.pointerLockElement===R)||window.__mc188Mouse.isFallback(R)}');
      // The native handler consumes clicks while waiting for pointer lock.
      // During the embed fallback, send both mouse buttons to the game instead.
      source = replaceOnce(source,
        'Ba&&Ca&&document.pointerLockElement!==R?t(1):Z(0,0,{eventType:0,posX:l.offsetX,posY:l.offsetY,button:l.button})',
        'Ba&&Ca&&document.pointerLockElement!==R&&!window.__mc188Mouse.isFallback(R)?t(1):Z(0,0,{eventType:0,posX:l.offsetX,posY:l.offsetY,button:l.button})');
      source = replaceOnce(source,
        'I.isMouseGrabSupported=function(){return Ba}',
        'I.isMouseGrabSupported=function(){return Ba||!!window.__mc188Mouse}');
      console.info('[MC188] Embedded mouse-look fallback installed');
      return source;
    } catch (error) {
      console.warn('[MC188] Mouse fallback runtime patch skipped', error);
      return bytes;
    }
  };
})();
