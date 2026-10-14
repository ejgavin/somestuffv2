const pokerLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
window.SUNDAY_POKER_CONFIG = {
  apiBase: pokerLocalHost ? 'http://127.0.0.1:8787/api/poker' : 'https://somestuffserver.koyeb.app/api/poker'
};
