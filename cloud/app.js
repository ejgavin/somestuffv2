'use strict';
(() => {
  const BASE = 'https://browser.40-160-103-55.sslip.io/api/v1/cloud/';
  const GATEWAY = new URL(BASE).origin;
  const $ = id => document.getElementById(id);
  let token = '', generation = 0, games = [], status = null, frame = null;
  let pollTimer = 0, expiryTimer = 0, busy = false, checking = false, embedding = false;
  let sessionRevision = 0;
  let viewerAttempted = false, clockOffset = 0, lastActivity = 0, catalogGeneration = 0;
  const text = (id, value) => { $(id).textContent = value; };
  const notify = message => { text('notice', message); $('notice').hidden = !message; };
  const duration = seconds => {
    const n = Math.max(0, Math.ceil(Number(seconds) || 0));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  };
  function removeViewer() {
    if (frame) { frame.remove(); frame = null; }
    $('viewer-note').hidden = false;
  }
  function reset() {
    token = ''; generation++; catalogGeneration++;
    clearTimeout(pollTimer); clearTimeout(expiryTimer);
    games = []; status = null; busy = false; checking = false; embedding = false;
    viewerAttempted = false; removeViewer();
    $('games').replaceChildren(); $('portal').hidden = true;
    $('login-panel').hidden = false; $('logout').hidden = true;
    $('player-shell').hidden = true; $('password').value = ''; $('email').value = '';
    $('login-button').disabled = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  async function api(path, body) {
    const requestToken = token;
    const headers = { Accept: 'application/json', 'X-Still-Client': 'web-v1' };
    if (requestToken) headers.Authorization = `Bearer ${requestToken}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(BASE + path, {
        method: body === undefined ? 'GET' : 'POST', headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: 'omit', cache: 'no-store', redirect: 'error',
        referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000)
      });
    } catch (_) { throw new Error('Could not reach the gateway. Check your connection and try again.'); }
    let data;
    try { data = await response.json(); } catch (_) { throw new Error('The gateway returned an unreadable response. Try again.'); }
    if (!response.ok) {
      if (response.status === 401 && requestToken && requestToken === token) {
        reset(); notify('Your sign-in has expired. Sign in again to continue.');
      }
      throw new Error(typeof data?.error?.message === 'string' ? data.error.message : 'The request could not be completed. Try again.');
    }
    return data;
  }
  function controls() {
    const idle = status?.state === 'idle';
    $('region').disabled = busy || !idle;
    $('end').hidden = !status || idle;
    $('end').disabled = busy;
    $('end').textContent = status?.state === 'queued' ? 'Leave queue' : 'End session';
    $('logout').disabled = busy;
    $('reload').disabled = busy || !['active', 'starting'].includes(status?.state);
    $('reconnect').disabled = busy || !status?.can_embed;
    $('status-refresh').disabled = checking || busy;
    $('fullscreen').disabled = !frame;
    for (const button of $('games').children) button.disabled = busy || !idle || status?.ready !== true;
    text('selection-hint', !idle ? 'End this session to switch games or regions' : 'Select a game to join the queue');
  }
  function renderGames() {
    const query = $('search').value.trim().toLocaleLowerCase();
    const filtered = games.filter(g => g.title.toLocaleLowerCase().includes(query));
    const fragment = document.createDocumentFragment();
    for (const game of filtered) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'game'; button.dataset.game = game.id;
      if (status?.state !== 'idle' && status?.game?.id === game.id) button.classList.add('selected');
      const art = document.createElement('span'); art.className = 'game-art'; art.textContent = game.title.slice(0, 1).toUpperCase();
      try {
        const url = new URL(game.icon);
        if (url.protocol === 'https:' && !url.username && !url.password) {
          const img = document.createElement('img'); img.className = 'game-art'; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
          img.addEventListener('error', () => img.replaceWith(art), { once: true });
          img.src = url.href; button.append(img);
        } else button.append(art);
      } catch (_) { button.append(art); }
      const title = document.createElement('span'); title.className = 'game-title'; title.textContent = game.title;
      const action = document.createElement('span'); action.className = 'game-action'; action.textContent = 'Play game ↗';
      button.append(title, action); button.setAttribute('aria-label', `Play ${game.title}`);
      button.addEventListener('click', () => actionRequest(async () => {
        await api('session/join', { game: game.id, region: Number($('region').value) });
        viewerAttempted = false; status = { ...status, state: 'queued', can_embed: false }; renderStatus(); await checkStatus();
      }));
      fragment.append(button);
    }
    $('games').replaceChildren(fragment); $('empty').hidden = filtered.length !== 0;
    text('empty', games.length ? 'No games match your search. Try another title.' : 'No games available. Try refreshing the library.');
    text('game-count', `${filtered.length} ${filtered.length === 1 ? 'game' : 'games'}`); controls();
  }
  async function catalog() {
    const version = generation, request = ++catalogGeneration;
    $('refresh').disabled = true;
    try {
      const result = await api('catalog');
      if (version !== generation || request !== catalogGeneration) return;
      if (!Array.isArray(result.games)) throw new Error('The library could not be read. Refresh to try again.');
      games = result.games.filter(g => typeof g.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,199}$/.test(g.id) && typeof g.title === 'string' && g.title.length > 0 && g.title.length < 256).slice(0, 1000);
      renderGames();
    } catch (error) { if (version === generation) { notify(error.message); text('game-count', 'Library unavailable — refresh to retry'); } }
    finally { if (request === catalogGeneration) $('refresh').disabled = false; }
  }
  function tick() {
    if (!token || !status) return;
    const now = Date.now() + clockOffset;
    const expires = Date.parse(status.expires_at);
    const timed = ['starting', 'active', 'stopping'].includes(status.state) && Number.isFinite(expires) && expires > 0;
    text('timer', duration(timed ? (expires - now) / 1000 : status.session_seconds || 1800));
    text('timer-label', timed ? 'remaining' : 'per session');
    if (timed && expires <= now) {
      removeViewer(); text('viewer-note', 'Session time has ended. Checking status…');
      status.can_embed = false; controls();
    }
  }
  function renderStatus() {
    const s = status, state = s.state;
    const titles = { idle: 'Ready when you are', queued: `You’re #${s.position || '—'} in the queue`, starting: 'Getting your game ready', active: 'Your session is live', stopping: 'Ending your session' };
    text('state-badge', state === 'idle' ? 'Session availability' : state || 'Unknown status');
    text('session-title', titles[state] || 'Checking your session');
    let detail = state === 'queued' ? `Estimated wait: ${duration(s.estimated_wait_seconds)} · Keep this page open to hold your place.` : state === 'starting' ? 'Your cloud device is starting. This can take a moment.' : state === 'active' ? `${s.game?.title || 'Your game'} · Enjoy your session.` : state === 'stopping' ? 'Releasing your cloud device. Please wait.' : 'Choose a game and region below to start a 30-minute session.';
    if (s.ready === false) detail = 'Cloud devices are warming up. Please wait before joining.';
    if (s.launch_error) detail = String(s.launch_error);
    text('session-detail', detail);
    const slots = Array.isArray(s.slots) ? s.slots : [];
    text('capacity-text', `${slots.filter(slot => slot.state === 'available').length} of ${Number(s.capacity) || 0} devices free · ${Number(s.waiting) || 0} waiting`);
    const fragment = document.createDocumentFragment();
    for (const slot of slots.slice(0, 100)) { const el = document.createElement('span'); el.className = `slot${slot.state === 'available' ? ' available' : ''}${slot.yours === true ? ' yours' : ''}`; fragment.append(el); }
    $('slots').replaceChildren(fragment);
    const showPlayer = state === 'active' || state === 'starting'; $('player-shell').hidden = !showPlayer;
    text('playing-title', s.game?.title || 'Your game');
    if (!s.can_embed || !showPlayer) { removeViewer(); text('viewer-note', s.launch_error ? 'Game launch failed. Choose Reload game to try again.' : 'Preparing your cloud device…'); }
    if (!showPlayer) viewerAttempted = false;
    tick();
    for (const button of $('games').children) button.classList.toggle('selected', state !== 'idle' && button.dataset.game === s.game?.id);
    controls();
  }
  async function connectViewer() {
    if (embedding || !status?.can_embed || !token) return;
    const version = generation, revision = sessionRevision; embedding = true; viewerAttempted = true;
    try {
      const data = await api('embed-ticket', {});
      if (version !== generation || revision !== sessionRevision || !status?.can_embed) return;
      const url = new URL(data.embed_url);
      const fragment = new URLSearchParams(url.hash.slice(1));
      if (url.origin !== GATEWAY || url.pathname !== '/cloud/embed/' || url.search || url.username || url.password || !fragment.get('ticket') || [...fragment.keys()].some(key => key !== 'ticket')) throw new Error('The gateway returned an unexpected viewer address.');
      removeViewer();
      const iframe = document.createElement('iframe'); iframe.title = 'Cloudmoon game viewer';
      iframe.referrerPolicy = 'no-referrer'; iframe.allow = 'fullscreen; autoplay; gamepad'; iframe.allowFullscreen = true;
      iframe.src = url.href; frame = iframe; $('viewer').append(iframe); $('viewer-note').hidden = true;
      // No access token is sent to the frame. Only this one-use ticket is in its fragment.
      // There is no postMessage receiver: untrusted frames cannot trigger portal actions.
    } catch (error) { if (version === generation) { notify(error.message); text('viewer-note', 'Could not open the viewer. Choose Reconnect to try again.'); } }
    finally { if (version === generation) { embedding = false; controls(); } }
  }
  async function checkStatus() {
    if (!token || checking) return;
    const version = generation, revision = sessionRevision; checking = true; controls();
    try {
      const data = await api('session'); if (version !== generation || revision !== sessionRevision) return;
      const serverTime = Date.parse(data.server_time); clockOffset = Number.isFinite(serverTime) ? serverTime - Date.now() : 0;
      status = data; renderStatus();
      if (data.can_embed === true && !frame && !viewerAttempted) await connectViewer();
    } catch (error) { if (version === generation) notify(`${error.message} Status will retry automatically.`); }
    finally { if (version === generation) { checking = false; controls(); } }
  }
  async function poll() {
    const version = generation; await checkStatus();
    if (token && version === generation) pollTimer = setTimeout(poll, 5000);
  }
  async function actionRequest(action) {
    if (busy || !token) return;
    const version = generation; sessionRevision++; busy = true; notify(''); controls();
    try { await action(); } catch (error) { if (version === generation) notify(error.message); }
    finally { if (version === generation) { busy = false; controls(); } }
  }
  $('login-form').addEventListener('submit', async event => {
    event.preventDefault(); if ($('login-button').disabled) return;
    $('login-button').disabled = true; notify('');
    const version = generation;
    const payload = { email: $('email').value.trim(), password: $('password').value };
    $('password').value = '';
    try {
      const result = await api('auth/login', payload); payload.password = ''; if (version !== generation) return;
      if (typeof result.access_token !== 'string' || !result.access_token) throw new Error('Sign-in returned an invalid session. Try again.');
      token = result.access_token; generation++;
      $('email').value = ''; $('login-panel').hidden = true; $('portal').hidden = false; $('logout').hidden = false;
      text('account', typeof result.email === 'string' ? result.email : payload.email);
      expiryTimer = setTimeout(() => { reset(); notify('Your sign-in has expired. Sign in again to continue.'); }, Math.min(Math.max(Number(result.expires_in) || 2700, 1), 2700) * 1000);
      await Promise.allSettled([catalog(), poll()]);
    } catch (error) { notify(error.message); }
    finally { payload.password = ''; $('login-button').disabled = false; }
  });
  $('search').addEventListener('input', renderGames);
  $('refresh').addEventListener('click', () => { notify(''); catalog(); });
  $('status-refresh').addEventListener('click', () => { notify(''); checkStatus(); });
  $('end').addEventListener('click', () => actionRequest(async () => {
    await api('session/leave', {}); removeViewer(); viewerAttempted = false;
    status = { ...status, state: 'stopping', can_embed: false }; renderStatus(); await checkStatus();
  }));
  $('logout').addEventListener('click', () => actionRequest(async () => {
    // Keep the token if logout fails so the user can retry ending the remote session.
    await api('auth/logout', {}); reset(); notify('Signed out. Your cloud session has ended.');
  }));
  $('reload').addEventListener('click', () => actionRequest(async () => {
    await api('session/reload', {}); removeViewer(); viewerAttempted = false;
    status.can_embed = false; status.state = 'starting'; renderStatus(); await checkStatus();
  }));
  $('reconnect').addEventListener('click', () => actionRequest(async () => { await connectViewer(); }));
  $('fullscreen').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('player-shell').requestFullscreen(); }
    catch (_) { notify('Fullscreen is unavailable in this browser.'); }
  });
  document.addEventListener('fullscreenchange', () => text('fullscreen', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'));
  // Activity is tied to real user interaction, never a timer that keeps idle sessions alive.
  function activity(event) {
    if (!event.isTrusted || !token || !status?.can_embed || busy || Date.now() - lastActivity < 15000) return;
    lastActivity = Date.now(); const version = generation;
    api('session/activity', {}).catch(error => { if (version === generation) notify(error.message); });
  }
  document.addEventListener('pointerdown', activity, { passive: true });
  document.addEventListener('keydown', activity);
  window.addEventListener('pagehide', () => { reset(); });
  setInterval(tick, 1000);
})();
