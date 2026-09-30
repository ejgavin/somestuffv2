const GAME_CDN_BASE='https://raw.esm.sh/gh/gn-math/html@main/';
const COVER_CDN_BASE='https://raw.esm.sh/gh/freebuisness/covers@main/';
const GAME_LIST_URL='https://raw.esm.sh/gh/freebuisness/assets@main/zones.json';
const RAW_GAME_LIST_URL='https://raw.githubusercontent.com/freebuisness/assets/main/zones.json';
const API_GAME_LIST_URL='https://api.github.com/repos/freebuisness/assets/contents/zones.json?ref=main';
const state={games:[],filtered:[],filter:'all',view:'home',query:'',current:null};
const $=selector=>document.querySelector(selector), favoritesKey='gmes-favorites', recentKey='gmes-recent';
const readStore=key=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}};
const writeStore=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const favorites=()=>readStore(favoritesKey), recent=()=>readStore(recentKey);
const fileName=url=>String(url||'').split('/').pop().split('?')[0];
function resolveFeedUrl(value,token,base){
  const path=String(value||'').replace(token,'');
  if(/^https?:\/\//i.test(path))return path;
  return new URL(path.replace(/^\/+/,''),base).href;
}
async function requestResource(url,type='json'){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)throw new Error(`Request failed (${response.status})`);
    return await response[type]();
  }finally{clearTimeout(timer)}
}
const requestJson=url=>requestResource(url,'json'), requestText=url=>requestResource(url,'text');
function decodeGitHubFile(file){
  if(file.encoding!=='base64'||!file.content)throw new Error('Game file was not available');
  const bytes=Uint8Array.from(atob(file.content.replace(/\s/g,'')),character=>character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
async function fetchGameList(){
  const stamp=Date.now();
  let lastError;
  for(const load of [
    ()=>requestJson(`${GAME_LIST_URL}?t=${stamp}`),
    ()=>requestJson(`${RAW_GAME_LIST_URL}?t=${stamp}`),
    async()=>{
      const file=await requestJson(`${API_GAME_LIST_URL}&t=${stamp}`);
      return JSON.parse(decodeGitHubFile(file));
    }
  ]){
    try{
      const games=await load();
      if(Array.isArray(games))return games;
      throw new Error('Catalog response was not a game list');
    }catch(error){lastError=error}
  }
  throw lastError||new Error('No catalog source responded');
}
function gameSourcePaths(sourceUrl){
  const path=new URL(sourceUrl).pathname.match(/^\/gh\/gn-math\/html@main\/(.+)$/)?.[1];
  if(!path)return [];
  const encodedPath=path.split('/').map(encodeURIComponent).join('/');
  return [
    `https://raw.githubusercontent.com/gn-math/html/main/${encodedPath}?t=${Date.now()}`,
    `https://api.github.com/repos/gn-math/html/contents/${encodedPath}?ref=main&t=${Date.now()}`
  ];
}
async function fetchGameHtml(game){
  const [rawUrl,apiUrl]=gameSourcePaths(game.sourceUrl);
  const sources=[()=>requestText(`${game.sourceUrl}?t=${Date.now()}`)];
  if(rawUrl)sources.push(()=>requestText(rawUrl));
  if(apiUrl)sources.push(async()=>decodeGitHubFile(await requestJson(apiUrl)));
  let lastError;
  for(const load of sources){try{return await load()}catch(error){lastError=error}}
  throw lastError||new Error('Game page was not available');
}
// YouTube Playables wrappers need a host bridge when run outside YouTube.
function standalonePlayables(gameFile){
  const key='gmes-playables-'+gameFile;
  // Some wrappers send bridge callbacks before createUnityInstance resolves.
  let instance=null;
  const pendingMessages=[],pending={SendMessage(...args){pendingMessages.push(args)}};
  Object.defineProperty(window,'unityGameInstance',{
    configurable:true,get:()=>instance||pending,
    set:value=>{
      instance=value;
      if(instance&&typeof instance.SendMessage==='function'){
        const messages=pendingMessages.splice(0);
        queueMicrotask(()=>messages.forEach(args=>instance?.SendMessage(...args)));
      }
    }
  });
  const noop=()=>{}, unavailable=()=>Promise.reject(new Error('This feature requires YouTube'));
  const subscribe=(event,callback,condition)=>{
    const listener=()=>{if(condition())callback()};
    document.addEventListener(event,listener);
    return ()=>document.removeEventListener(event,listener);
  };
  window.ytgame={
    IN_PLAYABLES_ENV:false,SDK_VERSION:'standalone-1',
    game:{
      firstFrameReady:noop,gameReady:noop,
      async loadData(){try{return localStorage.getItem(key)||''}catch{return ''}},
      async saveData(data){localStorage.setItem(key,String(data))},
      onGameDataAvailable:()=>noop,shareInviteCode:unavailable
    },
    system:{
      isAudioEnabled:()=>true,onAudioEnabledChange:()=>noop,
      onPause:callback=>subscribe('visibilitychange',callback,()=>document.hidden),
      onResume:callback=>subscribe('visibilitychange',callback,()=>!document.hidden),
      getLanguage:async()=>navigator.language||'en-US'
    },
    engagement:{sendScore:async()=>{},openYTContent:unavailable},
    ads:{AdResult:{UNKNOWN:0,SHOWED:1,DISMISSED:2,REJECTED:3},requestAd:async()=>3},
    health:{log:noop,logError:noop,logWarning:noop}
  };
}
function gameCompatibilityHtml(html,sourceUrl){
  const gameFile=fileName(sourceUrl);
  // Tag's wrapper points at a fork which no longer contains the game's assets.
  if(gameFile==='627-f.html')html=html.replaceAll('bubblfan/UGS-Assets@main/tag/','bubbls/UGS-Assets@main/tag/');
  // The catalog's Basket Random bootstrap loads an engine with broken animation callbacks.
  if(gameFile==='66.html')html=html.replace('https://cdn.jsdelivr.net/gh/bubbls/ruffle@1520d90d7b2994737acd8f7a633d018f63c22ca7/main.js','https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/scripts/main.js').replace(/<head\b[^>]*>/i,head=>head+'<base href="https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/">');
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,script=>{
    if(script.includes('bubbls/youtube-playables@')&&/\/ytgame\.js/.test(script))return `<script>(${standalonePlayables.toString()})(${JSON.stringify(gameFile)});<\/script>`;
    if(gameFile==='1-fde.html'&&/\bsrc\s*=\s*["'][^"']*unlockalllevels\.js["']/i.test(script))return '';
    // Remove the catalog uploader's advertising bootstrap, not game engine code.
    if(script.includes('ykJYJgqRQvLQ')&&script.includes('UravPbGESYjDUNqxKcf'))return '';
    if(/(?:googletagmanager\.com|pagead2\.googlesyndication\.com|cdn\.r9x\.in)\//i.test(script)||/\badsbygoogle\s*=/.test(script))return '';
    // An embedded, remotely sourced game cannot install its offline worker on our origin.
    if(/\bsrc\s*=\s*["'](?:[^"']*\/)?register-?sw\.js(?:\?[^"']*)?["']/i.test(script))return '';
    if(gameFile==='6-f.html')script=script.replace(/window\.addEventListener\("load", function \(\) \{\s*if \("serviceWorker" in navigator\) \{\s*navigator\.serviceWorker\.register\("[^"]*"\);\s*\}\s*\}\);/g,'');
    // Unity resolves this against document.URL, which is about:srcdoc in an iframe.
    // Resolve the configured path against the game base before the Unity loader sees it.
    return script.replace(/\bstreamingAssetsUrl\s*:\s*(["'])([^"'\r\n]*)\1/g,(_,quote,path)=>`streamingAssetsUrl: new URL(${quote}${path}${quote},document.baseURI).href`);
  });
}
function rewrittenGameHtml(html,sourceUrl){
  html=gameCompatibilityHtml(String(html),sourceUrl);
  const baseTag=/<base\b[^>]*>/i, baseHref=/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/i;
  const match=html.match(baseHref),declared=match?(match[1]??match[2]??match[3]):'';
  let baseUrl=new URL('.',sourceUrl).href.replace('https://raw.esm.sh/gh/','https://cdn.jsdelivr.net/gh/');
  if(declared){try{baseUrl=new URL(declared,baseUrl).href}catch{}}
  const constructFix=/<meta[^>]+content=["']Construct/i.test(html)?'<script id="gmes-construct-base">(function(){var Runtime;Object.defineProperty(window,"RuntimeInterface",{configurable:true,get:function(){return Runtime},set:function(value){Runtime=typeof value==="function"?new Proxy(value,{construct:function(Target,args,NewTarget){var options=args[0];if(options&&typeof options==="object"){if(!options.baseUrl)options.baseUrl=document.baseURI;if(!options.runtimeBaseUrl)options.runtimeBaseUrl=document.baseURI}return Reflect.construct(Target,args,NewTarget)}}):value}})})();</script>':'';
  const tag=`<base href="${baseUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${constructFix}`;
  // Preserve upstream asset hosts: forcing modules, WASM and compressed data
  // through one mirror can break MIME types, imports and available file paths.
  if(baseTag.test(html))html=html.replace(baseTag,tag);
  else if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,head=>head+tag);
  else if(/<html\b[^>]*>/i.test(html))html=html.replace(/<html\b[^>]*>/i,root=>root+tag);
  else html=tag+html;
  const hideAdChrome='<style id="gmes-hide-ad-chrome">#sidebarad1,#sidebarad2,.sidebar-close{display:none!important;visibility:hidden!important}</style>';
  if(/<\/head\s*>/i.test(html))return html.replace(/<\/head\s*>/i,style=>hideAdChrome+style);
  return hideAdChrome+html;
}
const escapeHtml=value=>String(value||'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const isFavorite=game=>favorites().includes(game.url), gameFromUrl=url=>state.games.find(game=>game.url===url);

function showToast(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2500)}
async function loadGames(){
  const grid=$('#gmesGrid');
  grid.innerHTML='<div class="loading"><span class="loader"></span><p>Loading games…</p></div>';
  try{
    const raw=await fetchGameList();
    const playable=raw.filter(game=>game&&String(game.id)!=='-1'&&game.url&&game.name);
    state.games=playable.map((game,index)=>{
      const sourceUrl=resolveFeedUrl(game.url,'{HTML_URL}',GAME_CDN_BASE);
      const cover=game.cover?resolveFeedUrl(game.cover,'{COVER_URL}',COVER_CDN_BASE):'';
      return {...game,id:String(game.id??index),url:fileName(sourceUrl)||String(game.id??index),sourceUrl,cover,port:Array.isArray(game.special)&&game.special.includes('port'),featured:Boolean(game.featured)||index<12};
    });
    applyFilters();
  }catch(error){
    state.games=[];
    grid.innerHTML='<div class="empty-state"><h3>Could not load the game list</h3><p>Check your connection, then try again.</p><button id="retryCatalog">Try again</button></div>';
    $('#retryCatalog').onclick=loadGames;
    $('#resultCount').textContent='';
    $('#favoriteCount').textContent='';
    showToast('The game list could not be loaded.');
    console.error('[Games] Catalog load failed',error);
  }
}
function applyFilters(){let games=[...state.games],query=state.query.toLowerCase().trim();if(state.filter==='featured')games=games.filter(game=>game.featured);if(state.filter==='port')games=games.filter(game=>game.port);if(state.view==='favorites')games=games.filter(isFavorite);if(state.view==='recent')games=recent().map(url=>gameFromUrl(url)).filter(Boolean);if(query)games=games.filter(game=>game.name.toLowerCase().includes(query));const saved=favorites();games.sort((a,b)=>Number(saved.includes(b.url))-Number(saved.includes(a.url)));state.filtered=games;renderGames();$('#favoriteCount').textContent=saved.length||'';$('#resultCount').textContent=`${games.length} ${games.length===1?'game':'games'}`}
function renderGames(){
  const grid=$('#gmesGrid');
  if(!state.filtered.length){
    grid.innerHTML='<div class="empty-state"><div class="empty-icon" aria-hidden="true">⌕</div><h3>No games found</h3><p>Try a different search or filter.</p><button id="clearFilters">Clear filters</button></div>';
    $('#clearFilters').onclick=()=>{state.query='';$('#hinput').value='';updateView('home')};
    return;
  }
  grid.innerHTML=state.filtered.map(game=>{
    const saved=isFavorite(game),kind=game.port?'Port':game.featured?'Featured':'Browser game';
    return `<article class="gme-card" data-url="${escapeHtml(game.url)}"><button class="play-button" type="button" aria-label="Open ${escapeHtml(game.name)}"><span class="gme-image"><img src="${escapeHtml(game.cover||'')}" alt="" loading="lazy" onerror="this.parentElement.classList.add('cover-missing');this.remove()"><span class="cover-fallback" aria-hidden="true"></span><span class="play-overlay" aria-hidden="true">Open game</span></span><span class="gme-info"><span class="game-name">${escapeHtml(game.name)}</span><span class="game-kind">${kind}</span></span></button><button class="favorite-btn ${saved?'is-favorite':''}" type="button" data-favorite="${escapeHtml(game.url)}" aria-label="${saved?'Remove from favorites':'Add to favorites'}" aria-pressed="${saved}">${saved?'★':'☆'}</button></article>`;
  }).join('');
  // The catalog is rendered dynamically; rescan it immediately when Nexus obfuscation is ready.
  window.nexusFontObfuscation?.sweep();
  grid.querySelectorAll('.play-button').forEach(button=>button.addEventListener('click',()=>{
    const game=gameFromUrl(button.closest('.gme-card').dataset.url);
    if(game)playGame(game);
  }));
  grid.querySelectorAll('[data-favorite]').forEach(button=>button.addEventListener('click',event=>{
    event.stopPropagation();
    toggleFavorite(button.dataset.favorite);
  }));
}
function updateSection(){const title=state.view==='favorites'?'Favorites':state.view==='recent'?'Recently played':'All games';$('#sectionTitle').textContent=title}
function setActiveFilter(filter){document.querySelectorAll('.filter-chip[data-filter]').forEach(button=>button.classList.toggle('active',button.dataset.filter===filter))}
function setActiveView(view){document.querySelectorAll('.primary-nav [data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===view))}
function toggleFavorite(url){const saved=favorites(),index=saved.indexOf(url);if(index===-1){saved.push(url);showToast('Added to favorites')}else{saved.splice(index,1);showToast('Removed from favorites')}writeStore(favoritesKey,saved);applyFilters()}
function addRecent(url){const played=recent().filter(item=>item!==url);played.unshift(url);writeStore(recentKey,played.slice(0,12))}
function clearFrame(){const frame=$('#fr');frame.onload=null;frame.onerror=null;frame.removeAttribute('srcdoc');frame.src='about:blank'}
async function loadGameDocument(game){
  const frame=$('#fr');
  $('#frame-message').textContent='Opening game…';
  $('#frame-retry').hidden=true;
  $('#frame-loading').classList.remove('hidden');
  frame.onload=()=>{frame.onload=null;setTimeout(()=>$('#frame-loading').classList.add('hidden'),350)};
  try{
    const html=await fetchGameHtml(game);
    frame.srcdoc=rewrittenGameHtml(html,game.sourceUrl);
  }catch(error){
    frame.onload=null;
    $('#frame-message').textContent='Game could not load';
    $('#frame-retry').hidden=false;
    showToast('This game could not be loaded.');
    console.error('[Games]',error);
  }
}
function playGame(game){addRecent(game.url);state.current=game;$('#home').style.display='none';$('#fw').classList.add('on');$('#fw').setAttribute('aria-hidden','false');$('#viewerTitle').textContent=game.name;document.title=`${game.name} · Games`;loadGameDocument(game)}
function closeGame(){clearFrame();state.current=null;$('#fw').classList.remove('on');$('#fw').setAttribute('aria-hidden','true');$('#home').style.display='block';$('#viewerTitle').textContent='Game';document.title='Games'}
function updateView(view){state.view=view;state.filter='all';setActiveView(view);setActiveFilter('all');updateSection();applyFilters()}
document.addEventListener('DOMContentLoaded',()=>{loadGames();$('#hinput').addEventListener('input',event=>{state.query=event.target.value;applyFilters()});document.querySelectorAll('.filter-chip[data-filter]').forEach(button=>button.addEventListener('click',()=>{state.view='home';state.filter=button.dataset.filter;setActiveView('home');setActiveFilter(state.filter);updateSection();applyFilters()}));document.querySelectorAll('.primary-nav [data-view]').forEach(button=>button.addEventListener('click',()=>updateView(button.dataset.view)));$('#homeLink').onclick=event=>{event.preventDefault();closeGame();updateView('home')};$('#viewerBack').onclick=closeGame;$('#viewerRefresh').onclick=()=>state.current&&loadGameDocument(state.current);$('#viewerFull').onclick=()=>$('#fw').requestFullscreen?.();$('#frame-retry').onclick=()=>state.current&&loadGameDocument(state.current);$('#surpriseButton').onclick=()=>{const pool=state.filtered.length?state.filtered:state.games;if(pool.length)playGame(pool[Math.floor(Math.random()*pool.length)])};document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.current)closeGame();if(event.key==='/'&&document.activeElement!==$('#hinput')){event.preventDefault();$('#hinput').focus()}})});
