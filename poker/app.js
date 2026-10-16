(() => {
  'use strict';
  const API = String(window.SOME_STUFF_POKER_CONFIG && window.SOME_STUFF_POKER_CONFIG.apiBase || 'https://somestuffserver.koyeb.app/api/poker').replace(/\/+$/, '');
  const SESSION_KEY = 'sunday-club-private-table';
  const $ = (id) => document.getElementById(id);
  const home = $('homeScreen'), roomScreen = $('roomScreen'), preGameLobby = $('preGameLobby'), roomLayout = $('roomLayout'), toast = $('toast');
  let session = null, room = null, pollController = null, toastTimer = 0, pollGeneration = 0, raiseTarget = 0, busy = false;
  let lastLobbyRosterMarkup = '', lastRoomRosterMarkup = '';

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
    document.body.classList.remove('in-game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function setConnectionState(connected) {
    const label = connected ? 'CONNECTED' : 'RECONNECTING';
    $('connectionLabel').textContent = label;
    $('blackjackConnection').textContent = label;
    $('lobbyConnectionLabel').textContent = connected ? 'LIVE TABLE' : 'RECONNECTING';
    $('connectionLabel').previousElementSibling.classList.toggle('offline', !connected);
    $('blackjackConnection').previousElementSibling.classList.toggle('offline', !connected);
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
    saveSession();
    setConnectionState(true);
    switchToRoom();
    renderRoom();
    beginPolling();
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
      name: form.get('name'), startingStack: Number(form.get('stack')),
      smallBlind: form.get('gameMode') === 'blackjack' ? 5 : Number(form.get('blind')),
      blackjackBet: form.get('gameMode') === 'blackjack' ? Number(form.get('blind')) : 20,
      gameMode: form.get('gameMode'), maxPlayers: Number(form.get('maxPlayers'))
    }));
  });
  const createMode = $('createGameMode'), createBet = $('createBet');
  const pokerBetOptions = [['10', '5 / 10'], ['20', '10 / 20'], ['5', '2 / 5']];
  const blackjackBetOptions = [['10', '10 chips'], ['20', '20 chips'], ['50', '50 chips'], ['100', '100 chips']];
  let lastCreateMode = 'poker', selectedPokerBet = '10', selectedBlackjackBet = '20';
  function updateCreateMode() {
    if (lastCreateMode === 'blackjack') selectedBlackjackBet = createBet.value;
    else selectedPokerBet = createBet.value;
    const blackjack = createMode.value === 'blackjack';
    const options = blackjack ? blackjackBetOptions : pokerBetOptions;
    createBet.innerHTML = options.map(([value, label]) => '<option value="' + value + '">' + label + '</option>').join('');
    createBet.value = blackjack
      ? (blackjackBetOptions.some(([value]) => value === selectedBlackjackBet) ? selectedBlackjackBet : '20')
      : (pokerBetOptions.some(([value]) => value === selectedPokerBet) ? selectedPokerBet : '10');
    $('createBetLabel').textContent = blackjack ? 'BET PER ROUND' : 'BLINDS';
    $('createDescription').textContent = blackjack
      ? 'Choose a table bet and play together against the dealer.'
      : 'Choose a stack and blinds. We’ll make a code to share.';
    lastCreateMode = blackjack ? 'blackjack' : 'poker';
  }
  createMode.addEventListener('change', updateCreateMode);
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
    if (room.settings.gameMode === 'blackjack') { renderBlackjackRoom(); return; }
    $('blackjackLayout').hidden = true;
    const me = room.players.find((player) => player.you);
    const hand = room.hand;
    const handLive = room.phase === 'playing', ended = room.phase === 'hand-end', inLobby = room.phase === 'waiting';
    const host = Boolean(me && me.host);
    $('startGame').querySelector('span:first-child').textContent = 'Start the game';
    $('lobbyTableName').textContent = 'SOME STUFF POKER';
    $('lobbyGameName').textContent = 'TEXAS HOLD’EM';
    $('lobbyGameMark').textContent = '♠';
    $('lobbyBuyLabel').textContent = 'BUY-IN';
    $('lobbyBetLabel').textContent = 'BLINDS';
    preGameLobby.hidden = !inLobby;
    roomLayout.hidden = inLobby;
    document.body.classList.toggle('in-game', !inLobby);
    $('roomCode').textContent = room.code;
    $('roomTitle').textContent = room.name || 'Some Stuff Poker';
    $('roomStatusLabel').textContent = inLobby ? 'PRIVATE TABLE' : 'HAND ' + (hand ? hand.number : 1);
    $('roomSubTitle').textContent = inLobby ? 'Send the code around. The game starts when everyone is seated.' : (hand && hand.message || (handLive ? (hand.turnPlayerName || 'Hand in progress') : 'Hand complete.'));
    $('handNumber').textContent = inLobby ? 'LOBBY' : 'HAND ' + (hand ? hand.number : 1);
    $('blindLabel').textContent = 'BLINDS ' + room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('sideBlindLabel').textContent = room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('buyInLabel').textContent = Number(room.settings.startingStack).toLocaleString();
    $('seatCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers;
    $('lobbyRosterCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' SEATED';
    $('lobbyStageCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' SEATS';
    $('lobbyBuyIn').textContent = Number(room.settings.startingStack).toLocaleString();
    $('lobbyBlinds').textContent = room.settings.smallBlind + ' / ' + room.settings.bigBlind;
    $('lobbySeatLimit').value = String(room.settings.maxPlayers);
    $('lobbySeatLimit').disabled = !host || busy;
    $('potAmount').textContent = Number(hand && hand.pot || 0).toLocaleString();
    $('tableMessage').textContent = hand && hand.message || (inLobby ? 'Invite your friends, then deal in.' : handLive ? (hand.turnPlayerName ? hand.turnPlayerName + ' is up' : 'Cards on the table') : 'The hand is in the books.');
    renderPlayers();
    renderSeats(hand);
    renderBoard(hand);
    renderActions(me, hand, handLive);
    $('hostStartPanel').hidden = !host;
    $('guestStartPanel').hidden = host;
    const hostPlayer = room.players.find((player) => player.host);
    $('guestWaitMessage').textContent = hostPlayer ? hostPlayer.name + ' will start the first hand.' : 'Waiting for the host to start.';
    $('readyCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' seats filled';
    $('readyHint').textContent = room.players.length < 2 ? 'One more player is needed.' : host ? 'Start whenever you’re ready.' : 'Waiting for the host to start.';
    $('lobbyStageMessage').textContent = room.players.length < 2 ? 'Invite a friend to get the game going.' : host ? 'Your table is set.' : 'You’re in. Waiting on the host.';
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

  function renderBlackjackRoom() {
    const me = room.players.find((player) => player.you);
    const hand = room.hand;
    const inLobby = room.phase === 'waiting';
    const handLive = room.phase === 'playing';
    const ended = room.phase === 'hand-end';
    const host = Boolean(me && me.host);
    const bet = Number(room.settings.blackjackBet || 20);
    preGameLobby.hidden = !inLobby;
    roomLayout.hidden = true;
    $('blackjackLayout').hidden = inLobby;
    document.body.classList.toggle('in-game', !inLobby);
    $('roomCode').textContent = room.code;
    $('roomTitle').textContent = room.name || 'Some Stuff Blackjack';
    $('roomStatusLabel').textContent = inLobby ? 'BLACKJACK TABLE' : 'BLACKJACK · ROUND ' + (hand ? hand.number : 1);
    $('roomSubTitle').textContent = inLobby ? 'Share the code. Everyone takes a turn against the dealer.' : (hand && hand.message || 'Round in progress.');
    $('roomCode').textContent = room.code;
    $('lobbyTableName').textContent = 'SOME STUFF';
    $('lobbyGameName').textContent = 'BLACKJACK';
    $('lobbyGameMark').textContent = '♣';
    $('lobbyBuyLabel').textContent = 'START STACK';
    $('lobbyBetLabel').textContent = 'BET';
    $('handNumber').textContent = inLobby ? 'LOBBY' : 'ROUND ' + (hand ? hand.number : 1);
    $('blindLabel').textContent = 'BET ' + bet + ' PER ROUND';
    $('sideBlindLabel').textContent = bet + ' CHIPS';
    $('buyInLabel').textContent = Number(room.settings.startingStack).toLocaleString();
    $('seatCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers;
    $('lobbyRosterCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' SEATED';
    $('lobbyStageCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' SEATS';
    $('lobbyBuyIn').textContent = Number(room.settings.startingStack).toLocaleString();
    $('lobbyBlinds').textContent = bet + ' chips';
    $('lobbySeatLimit').value = String(room.settings.maxPlayers);
    $('lobbySeatLimit').disabled = !host || busy;
    $('hostStartPanel').hidden = !host;
    $('guestStartPanel').hidden = host;
    $('readyCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers + ' seats filled';
    $('readyHint').textContent = host ? 'Start when everyone is ready.' : 'Waiting for the host to deal.';
    $('guestWaitMessage').textContent = 'The host will deal the first round.';
    $('lobbyStageMessage').textContent = room.players.length === 1 ? 'Invite friends or start a solo round.' : 'Your table is ready. Deal whenever you like.';
    $('startGame').querySelector('span:first-child').textContent = 'Deal first round';
    $('startGame').disabled = busy || !host || !room.players.some((player) => player.stack > 0);
    $('blackjackSeatCount').textContent = room.players.length + ' / ' + room.settings.maxPlayers;
    $('blackjackBetMeta').textContent = 'BET ' + bet;
    $('blackjackBetValue').textContent = bet + ' chips';
    $('blackjackStackValue').textContent = Number(me && me.stack || 0).toLocaleString() + ' chips';
    $('blackjackRound').textContent = 'ROUND ' + (hand ? hand.number : 1);
    $('blackjackMessage').textContent = hand && hand.message || (inLobby ? 'Waiting for the host to deal.' : 'Round complete.');
    $('dealerCards').innerHTML = hand && hand.dealerCards
      ? hand.dealerCards.map((card) => cardMarkup(card)).join('') + (hand.dealerHidden ? cardMarkup(null, true) : '')
      : '';
    $('dealerTotal').textContent = hand && hand.dealerCards && hand.dealerCards.length ? String(hand.dealerTotal) : '—';
    const statusLabels = { playing: 'IN HAND', stood: 'STAND', bust: 'BUST', blackjack: 'BLACKJACK', won: 'WIN', lost: 'DEALER WINS', push: 'PUSH' };
    $('blackjackHands').innerHTML = room.players.map((player) => {
      const status = statusLabels[player.blackjackStatus] || (handLive ? 'WAITING' : 'READY');
      const cards = (player.cards || []).map((card) => cardMarkup(card)).join('') || '<span class="blackjack-no-cards">Next round</span>';
      const total = player.cards && player.cards.length ? '<strong>' + Number(player.blackjackTotal || 0) + '</strong>' : '<strong>—</strong>';
      return '<article class="blackjack-hand' + (player.you ? ' you' : '') + (player.turn ? ' active' : '') + '">' +
        '<div class="blackjack-hand-top"><span class="blackjack-hand-name">' + safeText(player.name) + (player.you ? ' · YOU' : '') + '</span><span class="blackjack-hand-status ' + safeText(player.blackjackStatus || '') + '">' + status + '</span></div>' +
        '<div class="blackjack-hand-cards">' + cards + '</div>' +
        '<div class="blackjack-hand-meta"><span>BET ' + Number(player.wager || 0).toLocaleString() + '</span><span>TOTAL ' + total + '</span></div></article>';
    }).join('');
    const actionTurn = handLive && Boolean(me && me.turn && me.blackjackStatus === 'playing');
    $('blackjackControls').hidden = !handLive;
    $('blackjackTurnLabel').textContent = actionTurn ? 'Your turn' : handLive ? (hand.turnPlayerName || 'Waiting') + '’s turn' : 'Round complete';
    $('blackjackTurnNote').textContent = actionTurn ? 'You have ' + me.blackjackTotal + ' · bet ' + Number(me.wager || 0).toLocaleString() : '';
    $('blackjackHit').disabled = busy || !actionTurn;
    $('blackjackStand').disabled = busy || !actionTurn;
    $('blackjackDouble').disabled = busy || !actionTurn || !me || me.cards.length !== 2 || me.stack < me.wager;
    $('blackjackNextRow').hidden = !ended;
    $('blackjackResult').textContent = ended ? hand.message : '';
    $('blackjackNext').hidden = !host || !hand || !hand.canDealNext;
    $('blackjackNext').disabled = busy || !host || !hand || !hand.canDealNext;
    $('blackjackRoster').innerHTML = room.players.map((player) => {
      const label = player.host ? 'HOST' : player.online ? 'IN THE ROOM' : 'RECONNECTING';
      return '<div class="roster-row"><span class="roster-avatar">' + safeText((player.name || '?').slice(0, 1).toUpperCase()) + '</span><span class="roster-name">' + safeText(player.name) + (player.you ? ' <small>(YOU)</small>' : '') + '</span><span class="roster-host">' + label + '</span><span class="roster-online' + (player.online ? '' : ' offline') + '"></span></div>';
    }).join('');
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
    const openSeats = Math.max(0, Number(room.settings.maxPlayers) - room.players.length);
    $('lobbyOpenSeats').innerHTML = openSeats
      ? '<span class="open-seat-plus">+</span><span>' + openSeats + ' open ' + (openSeats === 1 ? 'seat' : 'seats') + '</span>'
      : '<span class="open-seat-plus full">✓</span><span>Table is full</span>';
  }

  function renderSeats(hand) {
    const seatCount = Math.max(2, Number(room.settings.maxPlayers) || 6);
    $('seatLayer').innerHTML = room.players.map((player) => {
      const currentBet = Number(player.streetBet || 0);
      const status = player.folded ? 'Folded' : player.allIn ? 'All in' : currentBet ? 'Bet <span class="bet-amount">' + currentBet.toLocaleString() + '</span>' : player.online ? 'Ready' : 'Away';
      const reveal = (player.cards || []).length > 0 && (player.you || hand && hand.showdownCards && hand.showdownCards.includes(player.id));
      const cards = hand && room.phase !== 'waiting'
        ? '<span class="seat-mini-cards">' + (reveal ? player.cards.map((card) => cardMarkup(card)).join('') : cardMarkup(null, true) + cardMarkup(null, true)) + '</span>' : '';
      const angle = -Math.PI / 2 + Number(player.seat) * Math.PI * 2 / seatCount;
      const left = (50 + Math.cos(angle) * 37).toFixed(2);
      const top = (50 + Math.sin(angle) * 39).toFixed(2);
      const position = ' style="left:' + left + '%;top:' + top + '%;transform:translate(-50%,-50%)"';
      return '<article class="player-seat' + (player.you ? ' me' : '') + (player.turn ? ' turn' : '') + (player.folded ? ' folded' : '') + '" data-seat="' + player.seat + '"' + position + '>' +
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
    document.querySelectorAll('#actionArea button, #blackjackControls button, #blackjackNext, #nextHand, #startGame').forEach((button) => { button.disabled = true; });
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
  document.querySelectorAll('[data-blackjack-action]').forEach((button) => {
    button.addEventListener('click', () => act(button.dataset.blackjackAction));
  });
  $('startGame').addEventListener('click', () => act('start'));
  $('nextHand').addEventListener('click', () => act('next-hand'));
  $('blackjackNext').addEventListener('click', () => act('next-hand'));
  $('lobbySeatLimit').addEventListener('change', (event) => {
    act('set-seats', { maxPlayers: Number(event.currentTarget.value) });
  });
  $('copyCode').addEventListener('click', async () => {
    if (!room) return;
    try { await navigator.clipboard.writeText(room.code); notify('Invite code copied.'); }
    catch { notify('Your table code is ' + room.code); }
  });

  async function completeLeaveRoom() {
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
  function leaveRoom() {
    if (!session) { switchHome(); return; }
    $('leaveDialog').showModal();
  }
  $('stayAtTable').addEventListener('click', () => $('leaveDialog').close());
  $('confirmLeave').addEventListener('click', () => {
    $('leaveDialog').close();
    completeLeaveRoom();
  });
  $('leaveRoom').addEventListener('click', leaveRoom);
  $('blackjackLeave').addEventListener('click', leaveRoom);
  $('backHome').addEventListener('click', leaveRoom);
  function openRules() {
    const blackjack = room ? room.settings.gameMode === 'blackjack' : createMode.value === 'blackjack';
    $('pokerRulesContent').hidden = blackjack;
    $('blackjackRulesContent').hidden = !blackjack;
    $('rulesTitle').textContent = blackjack ? 'Blackjack rules' : 'Hand rankings';
    $('rulesIntro').textContent = blackjack ? 'Aces count as 1 or 11. The dealer stands on 17.' : 'From strongest to highest card. The best five cards play.';
    $('rulesDialog').showModal();
  }
  $('rulesButton').addEventListener('click', openRules);
  $('showRules').addEventListener('click', openRules);
  $('blackjackRulesLink').addEventListener('click', openRules);

  async function restoreSession() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { saved = null; }
    if (!saved || !saved.code || !saved.token) return;
    session = saved;
    switchToRoom();
    setConnectionState(false);
    try {
      const data = await request('/room/' + encodeURIComponent(session.code) + '?token=' + encodeURIComponent(session.token) + '&since=-1&wait=0');
      receiveRoom(data.room);
      setConnectionState(true);
      beginPolling();
    } catch {
      session = null; saveSession(); switchHome();
    }
  }

  const queryCode = new URLSearchParams(location.search).get('room');
  if (queryCode) $('joinCode').value = queryCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  restoreSession();
})();
