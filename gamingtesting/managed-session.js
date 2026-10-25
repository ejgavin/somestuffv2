'use strict';
// This mode is entered only by the server-owned browser handoff.
if (new URLSearchParams(location.search).get('managed') === '1') {
  document.documentElement.dataset.cloudManaged = 'true';
  const style = document.createElement('style');
  style.textContent = 'html[data-cloud-managed] #app{display:none!important}html[data-cloud-managed] #player-toolbar{display:none!important}html[data-cloud-managed] #player-frame{height:100%!important}#managed-status{position:fixed;inset:0;display:grid;place-content:center;text-align:center;padding:24px;background:#101215;color:#eee;font:16px system-ui;z-index:100}#managed-status[hidden]{display:none}#managed-status button{padding:12px;margin:16px;background:#eee;border:0;border-radius:10px}';
  document.head.append(style);
  document.addEventListener('DOMContentLoaded', () => {
    const config = window.__SOME_STUFF_CLOUD_SESSION__;
    const box = document.createElement('section'), message = document.createElement('p'), retry = document.createElement('button');
    box.id = 'managed-status'; retry.textContent = 'Retry this game'; retry.hidden = true;
    box.append(message, retry); document.body.append(box);
    const show = text => {box.hidden = false; message.textContent = text;};
    // Override before the original page's DOMContentLoaded handler runs.
    App.init = async () => {};
    App.showLogin = App.signOut = () => {show('Your Cloudmoon sign-in has expired. End this session and sign in again from Cloud.');};
    if (!config || typeof config.token !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,199}$/.test(config.game)) {
      show('Start your game from the Some Stuff Cloud page.'); return;
    }
    localStorage.setItem('cm_auth_token', config.token);
    localStorage.setItem('cm_device_id', config.device);
    localStorage.setItem('selectedServer', String(config.region));
    App.token = config.token;
    // Use the same authenticated provider as the verified login.
    App.currentApiHost = 'https://api.prod.cloudmoonapp.com';
    let connecting = false, ended = false;
    const launch = CloudGamingOneFile.launch.bind(CloudGamingOneFile);
    CloudGamingOneFile.launch = sid => {launch(sid); box.hidden = true;};
    CloudGamingOneFile.close = () => {
      document.getElementById('player-frame').srcdoc = '';
      document.getElementById('player-shell').style.display = 'none';
      localStorage.removeItem('cm_launch_data');
      show('The game has ended. You can reopen this same game.'); retry.hidden = false;
    };
    async function connect() {
      if (connecting || ended) return;
      connecting = true; retry.hidden = true; show('Connecting to your selected game…');
      try {
        const phones = await App.customFetch('/phone/list');
        const phone = phones.code === 0 && phones.data?.list?.[0];
        if (!phone) throw Error('No Cloudmoon device is available for this account.');
        const deadline = Date.now() + 25 * 60 * 1000;
        while (!ended && Date.now() < deadline) {
          const response = await App.customFetch('/phone/connect', {method:'POST', body:JSON.stringify({android_id:phone.android_id, game_name:config.game, screen_res:'720x1280', server_id:config.region, params:JSON.stringify({language:'en',locale:'us'}), ad_unblock:false})});
          if (response.code !== 0 || !response.data) throw Error(response.message || 'Cloudmoon could not open this game.');
          if (response.data.android_instance_id && response.data.sid) {App.launchGameAction(response.data.sid); return;}
          if (!response.data.position) throw Error('Cloudmoon did not return a game session.');
          show('Waiting for Cloudmoon · position ' + String(response.data.position));
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
        if (!ended) throw Error('The Cloudmoon queue took too long. Retry this game.');
      } catch (error) {show(error.message || 'Could not connect.'); retry.hidden = false;}
      finally {connecting = false;}
    }
    retry.onclick = connect;
    Object.defineProperty(window, 'SomeStuffManaged', {value:Object.freeze({ready:true, game:config.game, reload() {
      const frame = document.getElementById('player-frame');
      try {
        const roots = frame.contentDocument?.querySelectorAll('*') || [];
        for (const element of roots) {
          const vm = element.__vue__;
          if (typeof vm?.sendDataChannelMessage === 'function') {vm.sendDataChannelMessage('game>restart'); return true;}
        }
      } catch (_) {return false;}
      if (!connecting) {connect(); return true;}
      return false;
    }}), configurable:false});
    window.addEventListener('pagehide', () => {ended = true;});
    connect();
  }, {once:true});
}
