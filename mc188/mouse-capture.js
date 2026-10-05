(() => {
  'use strict';

  const selector = 'canvas._eaglercraftX_canvas_element';
  let panel;
  let button;
  let message;
  let awaitingLock = false;
  let lockDenied = false;

  function gameCanvas() {
    return document.querySelector(selector);
  }

  function focusCanvas(canvas) {
    if (canvas.tabIndex < 0) canvas.tabIndex = 0;
    try { canvas.focus({ preventScroll: true }); }
    catch (_) { canvas.focus(); }
  }

  function update() {
    const canvas = gameCanvas();
    if (!canvas) {
      if (panel) panel.hidden = true;
      return;
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'mc-mouse-capture';
      panel.style.cssText = 'position:fixed;top:10px;right:10px;z-index:2147483646;max-width:260px;font:13px/1.4 system-ui,sans-serif;color:#fff;text-align:right;';
      button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Capture mouse';
      button.title = 'Click after entering a world. Press Esc to release the mouse.';
      button.style.cssText = 'border:1px solid #ffffff40;border-radius:6px;background:#17191ce6;color:#fff;padding:7px 11px;font:inherit;cursor:pointer;';
      message = document.createElement('div');
      message.setAttribute('role', 'status');
      message.style.cssText = 'margin-top:6px;padding:6px 8px;border-radius:6px;background:#17191ce6;';
      message.hidden = true;
      button.addEventListener('click', capture);
      panel.append(button, message);
    }
    if (!panel.isConnected) document.body.appendChild(panel);
    const locked = document.pointerLockElement === canvas;
    panel.hidden = locked;
    panel.dataset.state = locked ? 'locked' : lockDenied ? 'denied' : 'ready';
    if (locked) {
      awaitingLock = false;
      lockDenied = false;
      message.hidden = true;
    }
    button.disabled = typeof canvas.requestPointerLock !== 'function';
    if (button.disabled) {
      const text = 'This browser does not support mouse capture.';
      if (message.textContent !== text) message.textContent = text;
      message.hidden = false;
    }
  }

  function denied(error) {
    if (!awaitingLock) return;
    awaitingLock = false;
    lockDenied = true;
    panel.hidden = false;
    panel.dataset.state = 'denied';
    message.textContent = 'Mouse capture was denied by the browser or embed. Try clicking again.';
    message.hidden = false;
    console.warn('[MC188] Mouse capture denied', error || 'pointerlockerror');
  }

  function capture() {
    const canvas = gameCanvas();
    if (!canvas || typeof canvas.requestPointerLock !== 'function') return;
    focusCanvas(canvas);
    awaitingLock = true;
    lockDenied = false;
    message.hidden = true;
    // Keep the native request inside the click. A timed or forwarded request
    // can run after the browser's user activation expires.
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(denied);
    } catch (error) {
      denied(error);
    }
  }

  document.addEventListener('pointerdown', event => {
    if (event.isTrusted && event.button === 0 && event.target.matches?.(selector)) {
      focusCanvas(event.target);
    }
  }, true);
  document.addEventListener('pointerlockchange', update);
  document.addEventListener('pointerlockerror', () => denied());

  function start() {
    // The EPW loader replaces the game container while starting. Mount the
    // control only once its real canvas exists, and keep it across restarts.
    new MutationObserver(update).observe(document.body, { childList: true, subtree: true });
    update();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else start();
})();
