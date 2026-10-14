(() => {
  'use strict';
  const API = String(window.SUNDAY_POKER_CONFIG && window.SUNDAY_POKER_CONFIG.apiBase || 'https://somestuffserver.koyeb.app/api/poker').replace(/\/+$/, '');
  const SESSION_KEY = 'sunday-club-private-table';
  const $ = (id) => document.getElementById(id);
  const home = $('homeScreen'), roomScreen = $('roomScreen'), preGameLobby = $('preGameLobby'), roomLayout = $('roomLayout'), toast = $('toast');
  let session = null, room = null, pollController = null, toastTimer = 0, pollGeneration = 0, raiseTarget = 0, busy = false;
  let lastLobbySeatsMarkup = '', lastLobbyRosterMarkup = '', lastRoomRosterMarkup = '';

  function notify(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function safeText(value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
  }

  async function request(path, options) {
    options = options || {};
    let response;
    try {
      response = await fetch(API + path, {
        method: options.method || 'GET',
        cache: 'no-store',
        headers: options.body ? { 'Content-Type': 'application/json' } : {},
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: options.signal
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new Error('Can’t reach the table server right now. Try again in a moment.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || 'That table request did not go through.');
    return data;
  }

  function saveSession() {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }
  function switchToRoom() {
    home.hidden = true; roomScreen.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function switchHome() {
    roomScreen.hidden = true; home.hidden = false; room = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function setConnectionState(connected) {
    const label = connected ? 'CONNECTED' : 'RECONNECTING';
    $('connectionLabel').textContent = label;
    $('lobbyConnectionLabel').textContent = connected ? 'LIVE TABLE' : 'RECONNECTING';
    $('connectionLabel').previousElementSibling.classList.toggle('offline', !connected);
  }
  function receiveRoom(nextRoom) {
    if (!nextRoom) return false;
    if (room && room.code === nextRoom.code && Number(nextRoom.revision) < Number(room.revision)) return false;
    room = nextRoom;
    renderRoom();
    return true;
  }
  function beginPolling() {
    if (!session) return;
    if (pollController) pollController.abort();
    const controller = new AbortController();
    pollController = controller;
    const generation = ++pollGeneration;
    let revision = room ? Number(room.revision) || 0 : -1;
    const loop = async () => {
      while (session && !controller.signal.aborted && generation === pollGeneration) {
        try {
          const query = '?token=' + encodeURIComponent(session.token) + '&since=' + revision + '&wait=1';
          const data = await request('/room/' + encodeURIComponent(session.code) + query, { signal: controller.signal });
          if (generation !== pollGeneration) return;
          receiveRoom(data.room);
          revision = Math.max(revision, Number(data.room.revision) || 0);
          setConnectionState(true);
        } catch (error) {
          if (controller.signal.aborted || error.name === 'AbortError') return;
          setConnectionState(false);
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      }
    };
    loop();
  }

  async function enterRoom(result) {
    session = { code: result.room.code, token: result.token };
    room = result.room;
    saveSession(); switchToRoom(); renderRoom(); beginPolling();
  }
  async function submitForm(form, endpoint, bodyBuilder) {
    if (busy) return;
    busy = true;
    form.querySelector('button[type="submit"]').disabled = true;
    try {
      const data = await request(endpoint, { method: 'POST', body: bodyBuilder(new FormData(form)) });
      await enterRoom(data);
    } catch (error) {
      notify(error.message);
    } finally {
      busy = false;
      form.querySelector('button[type="submit"]').disabled = false;
    }
  }

  $('createForm').addEventListener('submit', (event) => {
    event.preventDefault();
    submitForm(event.currentTarget, '/create', (form) => ({
      name: form.get('name'), startingStack: Number(form.get('stack')), smallBlind: Number(form.get('blind'))
    }));
  });
  $('joinForm').addEventListener('submit', (event) => {
    event.preventDefault();
    submitForm(event.currentTarget, '/join', (form) => ({
      name: form.get('name'), code: String(form.get('code') || '').trim().toUpperCase()
    }));
  });
  $('joinCode').addEventListener('input', (event) => {
    event.currentTarget.value = event.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  });

  function cardMarkup(card, back, empty) {
    if (empty) return '<span class="poker-card empty" aria-hidden="true"></span>';
    if (back || !card) return '<span class="poker-card back" aria-label="Hidden card"></span>';
    const red = card.red || card.suit === '♥' || card.suit === '♦';
    return '<span class="poker-card' + (red ? ' red' : '') + '" aria-label="' + safeText(card.rank) + ' of ' + safeText(card.suit) + '"><span class="rank">' + safeText(card.rank) + '</span><span class="suit">' + safeText(card.suit) + '</span><span class="mini-suit">' + safeText(card.suit) + '</span></span>';
  }

  function renderRoom() {
    if (!room || !session) return;
    const me = room.players.find((player) => player.you);
    const hand = room.hand;
    const handLive = room.phase === 'playing', ended = room.phase === 'hand-end', inLobby = room.phase === 'waiting';
    const host = Boolean(me && me.host);
    preGameLobby.hidden = !inLobby;
    roomLayout.hidden = inLobby;
    $('roomCode').textContent = room.code;
    $('roomTitle').textContent = room.name || 'Sunday Club';
    $('roomStatusLabel').textContent = inLobby ? 'PRIVATE TABLE' : 'HAND ' + (hand ? hand.number : 1);
    $('roomSubTitle').textContent = inLobby ? 'Send the code around. The game starts when everyone is seated.' : (hand && hand.message || (handLive ? (hand.turnPlayerName || 'Hand in progress') : 'Hand complete.'));
    $('handNumber').textContent = inLobby ? 'LOBBY' : 'HAND ' + (hand ? hand.number : 1);
    $('blindLabel').textContent = 'BLINDS ' + room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('sideBlindLabel').textContent = room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('buyInLabel').textContent = Number(room.settings.startingStack).toLocaleString();
    $('seatCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers;
    $('lobbyRosterCount').textContent = room.players.length + (room.players.length === 1 ? ' PLAYER' : ' PLAYERS');
    $('lobbyStageCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' SEATS';
    $('lobbyBuyIn').textContent = Number(room.settings.startingStack).toLocaleString();
    $('lobbyBlinds').textContent = room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('potAmount').textContent = Number(hand && hand.pot || 0).toLocaleString();
    $('tableMessage').textContent = hand && hand.message || (inLobby ? 'Invite your friends, then deal in.' : handLive ? (hand.turnPlayerName ? hand.turnPlayerName + ' is up' : 'Cards on the table') : 'The hand is in the books.');
    renderPlayers();
    renderSeats(hand);
    renderBoard(hand);
    renderActions(me, hand, handLive);
    $('hostStartPanel').hidden = !host;
    $('guestStartPanel').hidden = host;
    const hostPlayer = room.players.find((player) => player.host);
    $('guestWaitMessage').textContent = hostPlayer ? hostPlayer.name + ' will start once everyone is ready.' : 'Waiting for the host to start the game.';
    $('readyCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' seats filled';
    $('readyHint').textContent = room.players.length < 2 ? 'Invite one friend to unlock the first deal.' : room.players.length >= room.settings.maxPlayers ? 'Full table. You are ready to deal.' : 'Your crew is here. Start whenever you are ready.';
    $('lobbyStageMessage').textContent = room.players.length < 2 ? 'Share the code and bring your crew in.' : host ? 'Your crew is here. Ready when you are.' : 'You are in. The host will deal the first hand.';
    $('startGame').disabled = busy || !host || room.players.length < 2;
    $('nextHandRow').hidden = !ended;
    $('resultMessage').textContent = hand && hand.message || 'Hand complete.';
    $('nextHand').hidden = !host || !(hand && hand.canDealNext);
    $('nextHand').disabled = busy || !host || !(hand && hand.canDealNext);
    $('playerArea').hidden = !handLive && !ended;
    $('actionArea').hidden = !handLive;
    const cards = me && me.cards || [];
    $('privateCards').innerHTML = cards.length ? cards.map((card) => cardMarkup(card)).join('') : cardMarkup(null, true) + cardMarkup(null, true);
    $('handStrength').textContent = me && me.handName || (handLive ? 'BUILDING' : '');
  }

  function renderPlayers() {
    const roomRosterMarkup = room.players.map((player) => {
      return '<div class="roster-row"><span class="roster-avatar">' + safeText((player.name || '?').slice(0, 1).toUpperCase()) + '</span>' +
        '<span class="roster-name">' + safeText(player.name) + (player.you ? ' <span class="you-tag">(YOU)</span>' : '') + '</span>' +
        (player.host ? '<span class="roster-host">HOST</span>' : '') +
        '<span class="roster-online' + (player.online ? '' : ' offline') + '" title="' + (player.online ? 'Online' : 'Away') + '"></span></div>';
    }).join('') || '<p class="empty-roster">Waiting for the first player.</p>';
    if (roomRosterMarkup !== lastRoomRosterMarkup) {
      $('playerList').innerHTML = roomRosterMarkup;
      lastRoomRosterMarkup = roomRosterMarkup;
    }

    const lobbyRosterMarkup = room.players.map((player) => {
      const status = player.host ? 'HOSTING' : player.online ? 'IN THE ROOM' : 'RECONNECTING';
      return '<div class="lobby-player-row"><span class="lobby-roster-avatar tone-' + (Number(player.seat) % 5) + '">' + safeText((player.name || '?').slice(0, 1).toUpperCase()) + '</span>' +
        '<span class="lobby-roster-info"><strong>' + safeText(player.name) + (player.you ? ' <em>YOU</em>' : '') + '</strong><small>' + status + '</small></span>' +
        '<span class="lobby-roster-dot' + (player.online ? '' : ' offline') + '" aria-label="' + (player.online ? 'Connected' : 'Reconnecting') + '"></span></div>';
    }).join('') || '<p class="lobby-empty-list">Waiting for the host to arrive.</p>';
    if (lobbyRosterMarkup !== lastLobbyRosterMarkup) {
      $('lobbyPlayerList').innerHTML = lobbyRosterMarkup;
      lastLobbyRosterMarkup = lobbyRosterMarkup;
    }

    const capacity = Number(room.settings.maxPlayers) || 6;
    const seated = new Map(room.players.map((player) => [Number(player.seat), player]));
    const seatMarkup = Array.from({ length: capacity }, (_, seat) => {
      const player = seated.get(seat);
      if (!player) return '<article class="lobby-seat-card open" data-seat="' + seat + '"><span class="lobby-seat-avatar">+</span><span class="lobby-seat-info"><strong>Open seat</strong><small>Invite a friend</small></span><span class="lobby-seat-badge">OPEN</span></article>';
      const presence = player.online ? 'Here now' : 'Reconnecting';
      return '<article class="lobby-seat-card occupied tone-' + (seat % 5) + '" data-seat="' + seat + '"><span class="lobby-seat-avatar">' + safeText((player.name || '?').slice(0, 1).toUpperCase()) + '</span><span class="lobby-seat-info"><strong>' + safeText(player.name) + (player.you ? ' <em>YOU</em>' : '') + '</strong><small>' + (player.host ? 'Host · ' : '') + presence + '</small></span><span class="lobby-seat-badge' + (player.online ? ' online' : '') + '">' + (player.host ? 'HOST' : player.online ? 'HERE' : 'AWAY') + '</span></article>';
    }).join('');
    if (seatMarkup !== lastLobbySeatsMarkup) {
      $('lobbySeatGrid').innerHTML = seatMarkup;
      lastLobbySeatsMarkup = seatMarkup;
    }
  }

  function renderSeats(hand) {
    $('seatLayer').innerHTML = room.players.map((player) => {
      const currentBet = Number(player.streetBet || 0);
      const status = player.folded ? 'Folded' : player.allIn ? 'All in' : currentBet ? 'Bet <span class="bet-amount">' + currentBet.toLocaleString() + '</span>' : player.online ? 'Ready' : 'Away';
      const reveal = (player.cards || []).length > 0 && (player.you || hand && hand.showdownCards && hand.showdownCards.includes(player.id));
      const cards = hand && room.phase !== 'waiting'
        ? '<span class="seat-mini-cards">' + (reveal ? player.cards.map((card) => cardMarkup(card)).join('') : cardMarkup(null, true) + cardMarkup(null, true)) + '</span>' : '';
      return '<article class="player-seat' + (player.you ? ' me' : '') + (player.turn ? ' turn' : '') + (player.folded ? ' folded' : '') + '" data-seat="' + player.seat + '">' +
        '<span class="seat-avatar tone-' + (Number(player.seat) % 5) + '">' + safeText((player.name || '?').slice(0, 1).toUpperCase()) + (player.dealer ? '<i class="dealer-badge">D</i>' : '') + '</span>' +
        '<span class="seat-info"><span class="seat-name">' + safeText(player.name) + (player.you ? '<small class="you-tag">YOU</small>' : '') + '</span>' +
        '<span class="seat-stack">' + Number(player.stack || 0).toLocaleString() + ' chips</span><span class="seat-state">' + status + '</span>' + cards + '</span></article>';
    }).join('');
  }

  function renderBoard(hand) {
    const cards = hand && hand.board || [];
    $('communityCards').innerHTML = Array.from({ length: 5 }, (_, index) => cards[index] ? cardMarkup(cards[index]) : cardMarkup(null, false, true)).join('');
    $('dealerChip').hidden = true;
  }

  function renderActions(me, hand, handLive) {
    if (!handLive || !hand) return;
    const myTurn = Boolean(me && me.turn), canAct = myTurn && !me.folded && !me.allIn;
    const owed = Math.max(0, Number(hand.currentBet || 0) - Number(me && me.streetBet || 0));
    const toCall = Math.min(owed, Number(me && me.stack || 0));
    $('turnLabel').textContent = myTurn ? 'Your turn' : (hand.turnPlayerName || 'Waiting') + '’s turn';
    $('toCallLabel').textContent = owed ? owed.toLocaleString() + ' to call' : 'No bet to call';
    const checkButton = document.querySelector('[data-action="check"]');
    const callButton = document.querySelector('[data-action="call"]');
    checkButton.hidden = owed > 0;
    callButton.hidden = owed === 0;
    callButton.querySelector('b').textContent = toCall.toLocaleString();
    const raiseButton = document.querySelector('[data-action="raise"]');
    const range = $('raiseRange');
    const min = Number(hand.minRaiseTo || hand.bigBlind || 1);
    const max = Number(me && me.streetBet || 0) + Number(me && me.stack || 0);
    const canRaise = max >= min && canAct && hand.raiseAllowed !== false;
    range.min = String(Math.min(min, max || min));
    range.max = String(Math.max(max, min));
    if (!raiseTarget || raiseTarget < min || raiseTarget > max) raiseTarget = Math.min(max, min);
    range.value = String(raiseTarget);
    range.disabled = !canRaise || busy;
    $('raiseValue').textContent = Number(range.value).toLocaleString();
    raiseButton.disabled = !canRaise || busy;
    document.querySelectorAll('#actionArea [data-action="fold"], #actionArea [data-action="check"], #actionArea [data-action="call"]')
      .forEach((button) => { button.disabled = !canAct || busy; });
  }

  $('raiseRange').addEventListener('input', (event) => {
    raiseTarget = Number(event.currentTarget.value);
    $('raiseValue').textContent = raiseTarget.toLocaleString();
  });

  async function act(action, extra) {
    if (!session || busy) return;
    busy = true;
    document.querySelectorAll('#actionArea button').forEach((button) => { button.disabled = true; });
    try {
      const data = await request('/action', { method: 'POST', body: Object.assign({ code: session.code, token: session.token, action }, extra || {}) });
      receiveRoom(data.room);
    } catch (error) { notify(error.message); }
    finally { busy = false; if (room) renderRoom(); }
  }

  document.querySelectorAll('#actionArea [data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      act(action, action === 'raise' ? { to: Number($('raiseRange').value) } : {});
    });
  });
  $('startGame').addEventListener('click', () => act('start'));
  $('nextHand').addEventListener('click', () => act('next-hand'));
  $('copyCode').addEventListener('click', async () => {
    if (!room) return;
    const invite = location.origin + location.pathname + '?room=' + encodeURIComponent(room.code);
    try { await navigator.clipboard.writeText(room.code + ' · ' + invite); notify('Invite code and link copied.'); }
    catch { notify('Your table code is ' + room.code); }
  });

  async function leaveRoom() {
    if (session) {
      const old = session;
      session = null;
      if (pollController) pollController.abort();
      pollGeneration++;
      saveSession();
      request('/action', { method: 'POST', body: { code: old.code, token: old.token, action: 'leave' } }).catch(() => {});
    }
    switchHome();
  }
  $('leaveRoom').addEventListener('click', leaveRoom);
  $('backHome').addEventListener('click', leaveRoom);
  function openRules() { $('rulesDialog').showModal(); }
  $('rulesButton').addEventListener('click', openRules);
  $('showRules').addEventListener('click', openRules);

  async function restoreSession() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { saved = null; }
    if (!saved || !saved.code || !saved.token) return;
    session = saved;
    switchToRoom();
    setConnectionState(false);
    try {
      const data = await request('/room/' + encodeURIComponent(session.code) + '?token=' + encodeURIComponent(session.token) + '&since=-1&wait=0');
      receiveRoom(data.room); beginPolling();
    } catch {
      session = null; saveSession(); switchHome();
    }
  }

  const queryCode = new URLSearchParams(location.search).get('room');
  if (queryCode) $('joinCode').value = queryCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  restoreSession();
})();
