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
function rewrittenGameHtml(html,sourceUrl){
  html=String(html).replace(/(?:https?:)?\/\/[^/\s]+\/(?=(?:gh|npm)\/)/gi,'https://raw.esm.sh/');
  const baseTag=/<base\b[^>]*>/i, baseHref=/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/i;
  const match=html.match(baseHref),declared=match?(match[1]??match[2]??match[3]):'';
  let baseUrl=new URL('.',sourceUrl).href;
  if(declared){try{baseUrl=new URL(declared,baseUrl).href}catch{}}
  const tag=`<base href="${baseUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">`;
  const rewriter='<script id="gmes-cdn-rewriter">(function(){function rewrite(value){if(value instanceof URL)value=value.href;if(typeof value!=="string")return value;try{var url=new URL(value,document.baseURI);if((url.hostname==="cdn.jsdelivr.net"||url.hostname==="cdn.statically.io")&&/^\\/(gh|npm)\\//i.test(url.pathname)){url.hostname="raw.esm.sh";return url.href}}catch(e){}return value}var set=Element.prototype.setAttribute;Element.prototype.setAttribute=function(name,value){if(/^(src|href|poster)$/.test(String(name).toLowerCase()))value=rewrite(value);return set.call(this,name,value)};[[HTMLScriptElement,"src"],[HTMLLinkElement,"href"],[HTMLImageElement,"src"],[HTMLIFrameElement,"src"],[HTMLSourceElement,"src"],[HTMLMediaElement,"src"]].forEach(function(pair){var proto=pair[0].prototype,prop=pair[1],desc=Object.getOwnPropertyDescriptor(proto,prop);if(desc&&desc.set)Object.defineProperty(proto,prop,{get:desc.get,configurable:desc.configurable,enumerable:desc.enumerable,set:function(value){desc.set.call(this,rewrite(value))}})});var fetcher=window.fetch;window.fetch=function(resource,options){if(resource instanceof Request)resource=new Request(rewrite(resource.url),resource);else resource=rewrite(resource);return fetcher.call(this,resource,options)};var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url){var args=Array.prototype.slice.call(arguments);args[1]=rewrite(url);return open.apply(this,args)};var popup=window.open;window.open=function(url){var args=Array.prototype.slice.call(arguments);args[0]=rewrite(url);return popup.apply(this,args)}})();</script>';
  if(baseTag.test(html))html=html.replace(baseTag,tag+rewriter);
  else if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,head=>head+tag+rewriter);
  else if(/<html\b[^>]*>/i.test(html))html=html.replace(/<html\b[^>]*>/i,root=>root+tag+rewriter);
  else html=tag+rewriter+html;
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
