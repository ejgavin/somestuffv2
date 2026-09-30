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
async function requestResource(url,type='json',timeoutMs=7000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)throw new Error(`Request failed (${response.status})`);
    return await response[type]();
  }finally{clearTimeout(timer)}
}
const requestJson=(url,timeoutMs)=>requestResource(url,'json',timeoutMs), requestText=(url,timeoutMs)=>requestResource(url,'text',timeoutMs);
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
async function fetchGameHtml(game,timeoutMs=7000){
  const [rawUrl,apiUrl]=gameSourcePaths(game.sourceUrl),stamp=Date.now();
  const sources=[function(budget){return requestText(game.sourceUrl+'?t='+stamp,budget)}];
  if(rawUrl)sources.push(function(budget){return requestText(rawUrl,budget)});
  if(apiUrl)sources.push(function(budget){return requestText(apiUrl,budget).then(function(value){return decodeGitHubFile(JSON.parse(value))})});
  const shares=sources.length===1?[1]:sources.length===2?[0.68,0.32]:[0.55,0.28,0.17];
  const deadline=Date.now()+timeoutMs;
  let lastError;
  for(let index=0;index<sources.length;index++){
    const remaining=deadline-Date.now();
    if(remaining<250)break;
    const budget=index===sources.length-1?remaining:Math.min(remaining,Math.max(250,timeoutMs*shares[index]));
    try{return await sources[index](budget)}catch(error){lastError=error}
  }
  throw lastError||new Error('Game page was not available within '+Math.round(timeoutMs/1000)+'s');
}

// YouTube Playables wrappers need a small standalone bridge outside YouTube.
function standalonePlayables(gameFile){
  var key='gmes-playables-'+gameFile,instance=null,pendingMessages=[];
  var pending={SendMessage:function(){pendingMessages.push(Array.from(arguments))}};
  Object.defineProperty(window,'unityGameInstance',{configurable:true,get:function(){return instance||pending},set:function(value){instance=value;if(instance&&typeof instance.SendMessage==='function'){var messages=pendingMessages.splice(0);queueMicrotask(function(){messages.forEach(function(args){if(instance)instance.SendMessage.apply(instance,args)})})}}});
  var noop=function(){},unavailable=function(){return Promise.reject(new Error('This feature requires YouTube'))};
  var subscribe=function(event,callback,condition){var listener=function(){if(condition())callback()};document.addEventListener(event,listener);return function(){document.removeEventListener(event,listener)}};
  window.ytgame={
    IN_PLAYABLES_ENV:false,SDK_VERSION:'standalone-1',
    game:{firstFrameReady:noop,gameReady:noop,loadData:async function(){try{return localStorage.getItem(key)||''}catch(e){return ''}},saveData:async function(data){localStorage.setItem(key,String(data))},onGameDataAvailable:function(){return noop},shareInviteCode:unavailable},
    system:{isAudioEnabled:function(){return true},onAudioEnabledChange:function(){return noop},onPause:function(callback){return subscribe('visibilitychange',callback,function(){return document.hidden})},onResume:function(callback){return subscribe('visibilitychange',callback,function(){return !document.hidden})},getLanguage:async function(){return navigator.language||'en-US'}},
    engagement:{sendScore:async function(){},openYTContent:unavailable},
    ads:{AdResult:{UNKNOWN:0,SHOWED:1,DISMISSED:2,REJECTED:3},requestAd:async function(){return 3}},
    health:{log:noop,logError:noop,logWarning:noop}
  };
}
function standalonePokiSdk(){
  var noop=function(){},sdk={
    init:function(){return Promise.resolve()},
    gameLoadingStart:noop,gameLoadingFinished:noop,
    gameplayStart:noop,gameplayStop:noop,
    commercialBreak:function(){return Promise.resolve()},
    rewardedBreak:function(){return Promise.resolve(false)},
    setDebug:noop,
    getURLParam:function(name){return new URLSearchParams(location.search).get(name)}
  };
  window.PokiSDK=new Proxy(sdk,{get:function(target,key){return key in target?target[key]:noop}});
}
function rewriteHostedGameUrl(value){
  try{
    var url=new URL(value),path=url.pathname;
    if(url.hostname==='cdn.jsdelivr.net'){
      if(/^\/[^/@][^/]*\/[^/@][^/]*@[^/]+(?:\/|$)/.test(path)&&!path.startsWith('/gh/'))path='/gh'+path;
      url.hostname='raw.esm.sh';url.pathname=path;
    }else if(url.hostname==='rawcdn.githack.com'){
      var match=path.match(/^\/([^/]+)\/([^/]+)\/([^/]+)(\/.+)$/);
      if(match){url.hostname='raw.esm.sh';url.pathname='/gh/'+match[1]+'/'+match[2]+'@'+match[3]+match[4]}
    }
    return url.href;
  }catch(error){return value}
}
function gameCompatibilityHtml(html,sourceUrl){
  var gameFile=fileName(sourceUrl);
  var repoMatch;try{repoMatch=new URL(sourceUrl).pathname.match(/^\/gh\/([^/]+\/[^/]+@[^/]+)\//)}catch(error){}
  if(repoMatch){var rawRoot='https://raw.esm.sh/gh/'+repoMatch[1]+'/';html=html.replace(/<(?:script|link)\b[^>]*>/gi,function(tag){return tag.replace(/\b(src|href)\s*=\s*([\"'])(?:https:\/\/(?:cdn\.jsdelivr\.net|rawcdn\.githack\.com))?\/js\/(main|all|lib)\.js\2/gi,function(all,attr,quote,file){return attr+quote+rawRoot+'js/'+file+'.js'+quote})})}
  html=html.replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/AndreajnRcm4\/b398dl2h74v@([^\/\?#]+)\/style\.css/gi,'https://raw.githubusercontent.com/AndreajnRcm4/b398dl2h74v/$1/style.css');
  if(gameFile==='94.html')html=html.replaceAll('https://cdn.jsdelivr.net/gh/tty67hlt6jf6/j@main/','https://raw.esm.sh/gh/tty67hlt6jf6/j@main/');
  if(gameFile==='181-f.html')html=html.replaceAll('https://cdn.jsdelivr.net/Theprocat27/Eaglercraft_1.8.8@main/','https://raw.esm.sh/gh/Theprocat27/Eaglercraft_1.8.8@main/');
  if(gameFile==='627-f.html')html=html.replaceAll('bubblfan/UGS-Assets@main/tag/','bubbls/UGS-Assets@main/tag/');
  if(gameFile==='66.html')html=html.replace('https://cdn.jsdelivr.net/gh/bubbls/ruffle@1520d90d7b2994737acd8f7a633d018f63c22ca7/main.js','https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/scripts/main.js').replace(/<head\b[^>]*>/i,function(head){return head+'<base href="https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/">'});
  if(gameFile==='5-f.html'){
    var iceDodoBase='https://raw.esm.sh/gh/bubblfan/ice-dodo@b950830c255518c930fbc2a0bd3182e7d4cc920c/';
    html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/bubblfan\/ice-dodo\/\2/i,'$1$2'+iceDodoBase+'$2');
    html=html.replace('https://cdn.jsdelivr.net/gh/bubblfan/ice-dodo/maps/tut1.js','https://raw.esm.sh/gh/bubblfan/ice-dodo@b950830c255518c930fbc2a0bd3182e7d4cc920c/maps/tut1.js');
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<script id=\"gmes-ice-dodo-news-shim\">window.news=window.news||{};window.news.init=window.news.init||function(){};<\/script>'});
  }
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,function(script){
    if(/poki-sdk(?:-core-v[\d.]+)?\.js/i.test(script)&&/\bsrc\s*=/i.test(script))return '<script>('+standalonePokiSdk.toString()+')();<\/script>';
    if(gameFile==='5-f.html'&&/\bsrc\s*=\s*["'][^"']*\/js\/(?:ads|news)\.js(?:\?[^"']*)?["']/i.test(script))return '';
    if(script.indexOf('bubbls/youtube-playables@')!==-1&&/\/ytgame\.js/.test(script))return '<script>('+standalonePlayables.toString()+')('+JSON.stringify(gameFile)+');<\/script>';
    if(gameFile==='1-fde.html'&&/\bsrc\s*=\s*["'][^"']*unlockalllevels\.js["']/i.test(script))return '';
    if(script.indexOf('ykJYJgqRQvLQ')!==-1&&script.indexOf('UravPbGESYjDUNqxKcf')!==-1)return '';
    if(/(?:googletagmanager\.com|pagead2\.googlesyndication\.com|cdn\.r9x\.in)\//i.test(script)||/\badsbygoogle\s*=/.test(script))return '';
    if(/\bsrc\s*=\s*["'](?:[^"']*\/)?register-?sw\.js(?:\?[^"']*)?["']/i.test(script))return '';
    if(gameFile==='6-f.html')script=script.replace(/window\.addEventListener\("load", function \(\) \{\s*if \("serviceWorker" in navigator\) \{\s*navigator\.serviceWorker\.register\("[^"]*"\);\s*\}\s*\}\);/g,'');
    return script.replace(/\bstreamingAssetsUrl\s*:\s*(["'])([^"'\r\n]*)\1/g,function(all,quote,path){return 'streamingAssetsUrl: new URL('+quote+path+quote+',document.baseURI).href'});
  }).replace(/https:\/\/(?:cdn\.jsdelivr\.net|rawcdn\.githack\.com)\/[^\s\"'<>`)]+/gi,rewriteHostedGameUrl);
}
function rewrittenGameHtml(html,sourceUrl){
  html=gameCompatibilityHtml(String(html),sourceUrl);
  var baseTag=/<base\b[^>]*>/i,baseHref=/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/i;
  var match=html.match(baseHref),declared=match?(match[1]||match[2]||match[3]):'';
  var baseUrl=new URL('.',sourceUrl).href;
  if(declared){try{baseUrl=rewriteHostedGameUrl(new URL(declared,baseUrl).href)}catch(e){}}
  var constructFix=/<meta[^>]+content=["']Construct/i.test(html)?'<script id="gmes-construct-base">(function(){var Runtime;Object.defineProperty(window,"RuntimeInterface",{configurable:true,get:function(){return Runtime},set:function(value){Runtime=typeof value==="function"?new Proxy(value,{construct:function(Target,args,NewTarget){var options=args[0];if(options&&typeof options==="object"){if(!options.baseUrl)options.baseUrl=document.baseURI;if(!options.runtimeBaseUrl)options.runtimeBaseUrl=document.baseURI}return Reflect.construct(Target,args,NewTarget)}}):value}})})();<\/script>':'';
  var tag='<base href="'+baseUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+constructFix;
  if(baseTag.test(html))html=html.replace(baseTag,tag);
  else if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+tag});
  else if(/<html\b[^>]*>/i.test(html))html=html.replace(/<html\b[^>]*>/i,function(root){return root+tag});
  else html=tag+html;
  var hideAdChrome='<style id="gmes-hide-ad-chrome">#sidebarad1,#sidebarad2,.sidebar-close{display:none!important;visibility:hidden!important}</style>';
  var ruffleViewportFix=/<ruffle-(?:object|player)\b|ruffle\.js/i.test(html)?'<style id="gmes-ruffle-viewport">html,body{width:100%!important;height:100%!important;min-height:100%!important;margin:0!important;overflow:hidden}ruffle-object,ruffle-player{display:block!important;width:100%!important;height:100%!important}</style>':'';
  var shellStyles=ruffleViewportFix+hideAdChrome;
  if(/<\/head\s*>/i.test(html))return html.replace(/<\/head\s*>/i,function(style){return shellStyles+style});
  return shellStyles+html;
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
    var params=new URLSearchParams(location.search),testGame=params.get('testGame');
    if(testGame&&testGame.toLowerCase()==='all'){
      var search=params.get('testFilter')||'';
      var selected=search?state.games.filter(function(game){return game.name.toLowerCase().indexOf(search.toLowerCase())!==-1}):state.games;
      runGameAudit(selected,{timeoutMs:clampParam(params.get('auditTimeout'),6000,3500,30000),concurrency:clampParam(params.get('auditConcurrency'),4,1,6)});
    }else if(testGame){
      var value=testGame.toLowerCase();
      var exact=state.games.filter(function(game){return game.id.toLowerCase()===value||game.url.toLowerCase()===value||game.name.toLowerCase()===value});
      var matches=exact.length?exact:state.games.filter(function(game){return game.name.toLowerCase().indexOf(value)!==-1||game.url.toLowerCase().indexOf(value)!==-1});
      if(matches.length===1){document.documentElement.dataset.gameTestState='opening';playGame(matches[0])}
      else if(matches.length>1){document.documentElement.dataset.gameTestState='ambiguous';showToast('More than one game matches "'+testGame+'". Use its game ID.')}
      else{document.documentElement.dataset.gameTestState='not-found';showToast('No game matched "'+testGame+'".')}
    }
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
function setImmersiveMode(enabled){var player=$('#fw'),button=$('#viewerFull');player.classList.toggle('immersive',enabled);button.setAttribute('aria-label',enabled?'Exit immersive view':'Expand game');button.title=enabled?'Exit immersive view':'Expand game';button.textContent=enabled?'⤢':'⛶'}
function closeGame(){clearFrame();setImmersiveMode(false);state.current=null;$('#fw').classList.remove('on');$('#fw').setAttribute('aria-hidden','true');$('#home').style.display='block';$('#viewerTitle').textContent='Game';document.title='Games'}
function updateView(view){state.view=view;state.filter='all';setActiveView(view);setActiveFilter('all');updateSection();applyFilters()}

function clampParam(value,fallback,min,max){var number=Number(value);return Number.isFinite(number)&&number>0?Math.min(max,Math.max(min,number)):fallback}
function auditProbe(){
  var probe=window.__gmesAuditProbe={loaded:false,errors:[],failedResources:[],startedAt:Date.now()};
  var add=function(value){if(probe.errors.length<12)probe.errors.push(String(value||'Unknown game error').slice(0,240))};
  try{
    window.alert=function(message){add('JavaScript alert dialog'+(message?' — '+message:''))};
    window.confirm=function(message){add('JavaScript confirm dialog'+(message?' — '+message:''));return false};
    window.prompt=function(message){add('JavaScript prompt dialog'+(message?' — '+message:''));return null};
  }catch(error){}
  window.addEventListener('error',function(event){
    var target=event.target,url=target&&(target.currentSrc||target.src||target.href)||'';
    if(target&&target!==window){
      if(url&&/^(SCRIPT|LINK|IFRAME|OBJECT|EMBED)$/.test(target.tagName||'')&&!/(googletagmanager|googlesyndication|doubleclick|imasdk|adservice|adsbygoogle)/i.test(url)&&probe.failedResources.length<12)probe.failedResources.push(url);
      return;
    }
    if(event.error||event.message)add(event.message||(event.error&&event.error.message));
  },true);
  window.addEventListener('unhandledrejection',function(event){add((event.reason&&event.reason.message)||event.reason)});
  window.addEventListener('load',function(){probe.loaded=true});
}
function auditSignals(frame){
  try{
    var doc=frame.contentDocument,probe=frame.contentWindow.__gmesAuditProbe;
    if(!doc)return{loaded:false,errors:[],failedResources:[],canvas:0,media:0,players:0,interactive:0,textChars:0};
    var visible=function(element){var rect=element.getBoundingClientRect(),style=frame.contentWindow.getComputedStyle(element);return rect.width>=80&&rect.height>=50&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0};
    var canvases=Array.from(doc.querySelectorAll('canvas'));
    var playerHosts=Array.from(doc.querySelectorAll('ruffle-object,ruffle-player,ruffle-embed,game-player,game-app'));
    playerHosts.forEach(function(host){try{if(host.shadowRoot)canvases.push.apply(canvases,Array.from(host.shadowRoot.querySelectorAll('canvas')))}catch(error){}});
    var canvas=Array.from(new Set(canvases)).filter(visible).length;
    var media=Array.prototype.filter.call(doc.querySelectorAll('video,object,embed,iframe'),visible).length;
    var players=playerHosts.filter(visible).length;
    var interactive=Array.prototype.filter.call(doc.querySelectorAll('button,[role="button"],input,svg,a[href]'),visible).length;
    var textChars=(doc.body&&doc.body.innerText||'').replace(/\s+/g,' ').trim().length;
    return{loaded:!!((probe&&probe.loaded)||doc.readyState==='complete'),errors:(probe&&probe.errors)||[],failedResources:(probe&&probe.failedResources)||[],canvas:canvas,media:media,players:players,interactive:interactive,textChars:textChars};
  }catch(error){return{loaded:false,errors:[],failedResources:[],canvas:0,media:0,players:0,interactive:0,textChars:0,blocked:true}}
}
function auditIssueIsOptional(value){return/(?:maeExportApis_\s+is not a function|serviceworker.*(?:origin|register)|(?:poki|analytics|prebid|googletagmanager|googlesyndication|doubleclick|adsbygoogle|cloudflareinsights))/i.test(String(value||''))}
function auditFailureIsTransient(error){var name=String(error&&error.name||''),message=String(error&&error.message||error||'');return/(?:abort|timeout|failed to fetch|networkerror|network request failed|load failed|request failed \((?:401|403|408|425|429|5\d{2})\))/i.test(name+' '+message)}
function createAuditPanel(){
  var panel=$('#gmes-audit-panel');if(panel)return panel;
  panel=document.createElement('aside');panel.id='gmes-audit-panel';panel.setAttribute('aria-live','polite');
  panel.innerHTML='<header><strong>Game audit</strong><span data-audit-progress>Starting…</span><button type="button" data-audit-action="stop" title="Stop after current games">Stop</button><button type="button" data-audit-action="download" title="Download results">Save</button><button type="button" data-audit-action="hide" title="Hide results">×</button></header><div class="audit-meter"><i></i></div><div class="audit-summary"></div><ol></ol>';
  panel.addEventListener('click',function(event){
    var button=event.target.closest('[data-audit-action],[data-audit-play]');if(!button)return;
    if(button.dataset.auditAction==='stop'){auditRun.stopRequested=true;updateAuditPanel()}
    if(button.dataset.auditAction==='hide')panel.remove();
    if(button.dataset.auditAction==='download')downloadAuditResults();
    if(button.dataset.auditPlay){var game=state.games.find(function(item){return item.id===button.dataset.auditPlay});if(game){panel.remove();playGame(game)}}
  });document.body.append(panel);return panel;
}
var auditRun={running:false,stopRequested:false,results:[],total:0,completed:0,active:0,startedAt:null};
function updateAuditPanel(){
  var panel=$('#gmes-audit-panel');if(!panel)return;
  var counts={ready:0,review:0,broken:0};auditRun.results.forEach(function(result){counts[result.status]++});
  var progress=auditRun.total?Math.round(auditRun.completed/auditRun.total*100):0;
  panel.querySelector('[data-audit-progress]').textContent=auditRun.running?auditRun.completed+'/'+auditRun.total+' · '+auditRun.active+' running'+(auditRun.stopRequested?' · stopping':''):auditRun.completed+'/'+auditRun.total+' complete';
  panel.querySelector('.audit-meter i').style.width=progress+'%';
  panel.querySelector('.audit-summary').textContent=counts.ready+' loaded · '+counts.review+' check · '+counts.broken+' not loading';
  panel.querySelector('ol').innerHTML=auditRun.results.slice(-12).reverse().map(function(result){return '<li class="audit-'+result.status+'"><button type="button" data-audit-play="'+escapeHtml(result.id)+'"><b>'+escapeHtml(result.name)+'</b><span>'+escapeHtml(result.label)+'</span></button></li>'}).join('');
  if(auditRun.forcePersist||!auditRun.running||auditRun.completed===0||auditRun.completed%20===0){
    try{localStorage.setItem('gmes-game-audit-v1',JSON.stringify({auditVersion:'20260930-audit19',updatedAt:new Date().toISOString(),startedAt:auditRun.startedAt,finishedAt:auditRun.running?null:new Date().toISOString(),running:auditRun.running,active:auditRun.active,total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results.map(function(result){var copy=Object.assign({},result);delete copy.game;return copy})}))}catch(error){}
    auditRun.forcePersist=false;
  }
  window.GMESGameAudit={auditVersion:'20260930-audit19',running:auditRun.running,total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results};
}
function readSavedAudit(){try{return JSON.parse(localStorage.getItem('gmes-game-audit-v1')||'null')}catch(error){return null}}
function downloadSavedAudit(saved){
  if(!saved)return;
  var report={auditVersion:saved.auditVersion||null,startedAt:saved.startedAt||null,finishedAt:saved.running?null:(saved.finishedAt||saved.updatedAt||null),total:saved.total||0,completed:saved.completed||0,counts:saved.counts||{},results:Array.isArray(saved.results)?saved.results:[]};
  var link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));link.href=url;link.download='gmes-game-audit.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
function showSavedAudit(){
  var panel=createAuditPanel(),stop=panel.querySelector('[data-audit-action="stop"]'),save=panel.querySelector('[data-audit-action="download"]'),downloadLink=document.createElement('a'),downloadUrl='',downloadStamp='';
  if(stop)stop.remove();
  if(save){save.textContent='Save JSON';save.title='Download the latest saved audit';}
  downloadLink.id='gmes-audit-download-link';downloadLink.textContent='Download';downloadLink.style.cssText='display:inline-flex;align-items:center;height:25px;padding:0 7px;border:1px solid var(--border);border-radius:5px;color:var(--text);text-decoration:none;font-size:10px';
  panel.querySelector('header').insertBefore(downloadLink,save||null);
  panel.addEventListener('click',function(event){var button=event.target.closest('[data-audit-action="download"]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();downloadSavedAudit(readSavedAudit())},true);
  function render(){
    if(!document.body.contains(panel))return;
    var saved=readSavedAudit(),results=saved&&Array.isArray(saved.results)?saved.results:[],counts=saved&&saved.counts||{ready:0,review:0,broken:0},completed=saved?Number(saved.completed)||results.length:0,total=saved?Number(saved.total)||completed:0,running=!!(saved&&saved.running),params=new URLSearchParams(location.search),status=params.get('auditStatus')||'issues',page=Math.max(0,Number(params.get('auditPage'))||0),pageSize=50;
    var filtered=results.filter(function(result){return status==='all'||status==='ready'||status==='review'||status==='broken'?status==='all'||result.status===status:result.status!=='ready'}),pageResults=filtered.slice(page*pageSize,(page+1)*pageSize);
    panel.querySelector('[data-audit-progress]').textContent=saved?(running?completed+'/'+total+' saved · '+(Number(saved.active)||0)+' running':completed+'/'+total+' complete'):'Waiting for saved audit results…';
    panel.querySelector('.audit-meter i').style.width=(total?Math.min(100,Math.round(completed/total*100)):0)+'%';
    var summary=saved?counts.ready+' loaded · '+counts.review+' check · '+counts.broken+' not loading':'This view reads the latest saved run.';
    if(filtered.length)summary+=' · showing '+(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,filtered.length)+' of '+filtered.length+' '+status;
    if(saved&&running&&state.games.length){var done=new Set(results.map(function(result){return String(result.id)})),priority=/gladihoppers|ovo 3 dimensions|jetpack joyride|gobble|ice dodo|boxing random|papa['’]s|\bvex\b/i,ordered=state.games.slice().sort(function(a,b){return Number(!priority.test(a.name))-Number(!priority.test(b.name))}),pending=ordered.filter(function(game){return !done.has(String(game.id))}).slice(0,6).map(function(game){return game.name});if(pending.length)summary+=' · waiting on: '+pending.join(', ')}
    panel.querySelector('.audit-summary').textContent=summary;
    panel.dataset.auditReportChunk=JSON.stringify(pageResults.map(function(result){return{id:result.id,name:result.name,status:result.status,label:result.label,errors:result.errors,failedResources:result.failedResources,signals:result.signals}}));
    panel.querySelector('ol').innerHTML=pageResults.map(function(result){return '<li class="audit-'+escapeHtml(result.status)+'"><button type="button" data-audit-play="'+escapeHtml(result.id)+'"><b>'+escapeHtml(result.name)+'</b><span>'+escapeHtml(result.label)+'</span></button></li>'}).join('');
    if(saved&&saved.updatedAt){panel.title='Last saved '+saved.updatedAt;if(downloadStamp!==saved.updatedAt){if(downloadUrl)URL.revokeObjectURL(downloadUrl);var report={auditVersion:saved.auditVersion||null,startedAt:saved.startedAt||null,finishedAt:saved.running?null:(saved.finishedAt||saved.updatedAt),total:saved.total||0,completed:saved.completed||0,counts:counts,results:results};downloadUrl=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));downloadLink.href=downloadUrl;downloadLink.download='gmes-game-audit.json';downloadStamp=saved.updatedAt}}
  }
  render();window.setInterval(render,1500);
}
function downloadAuditResults(){
  var counts={ready:0,review:0,broken:0};auditRun.results.forEach(function(result){counts[result.status]++});
  var report={auditVersion:'20260930-audit19',startedAt:auditRun.startedAt,finishedAt:auditRun.running?null:new Date().toISOString(),total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results.map(function(result){var copy=Object.assign({},result);delete copy.game;return copy})};
  var link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));link.href=url;link.download='gmes-game-audit.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
async function inspectGame(game,timeoutMs){
  var started=Date.now(),sourceMs=0,probeMs=0,frame=null,loadEvent=false,timedOut=false;
  try{
    var sourceStarted=Date.now(),source=await fetchGameHtml(game,4500);sourceMs=Date.now()-sourceStarted;
    frame=document.createElement('iframe');frame.title='Audit: '+game.name;frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;left:-1100px;top:0;width:960px;height:540px;border:0;opacity:0;pointer-events:none;';
    var instrumented=String(source),probeTag='<script>('+auditProbe.toString()+')();<\/script>';
    if(/<head\b[^>]*>/i.test(instrumented))instrumented=instrumented.replace(/<head\b[^>]*>/i,function(head){return head+probeTag});else instrumented=probeTag+instrumented;
    frame.addEventListener('load',function(){loadEvent=true},{once:true});
    document.body.append(frame);frame.srcdoc=rewrittenGameHtml(instrumented,game.sourceUrl);
    var probeStarted=Date.now(),deadline=probeStarted+timeoutMs,signals=auditSignals(frame);
    while(Date.now()<deadline){
      await new Promise(function(resolve){setTimeout(resolve,300)});signals=auditSignals(frame);
      var hasVisual=signals.canvas>0||signals.media>0||signals.players>0;
      var blockingErrors=signals.errors.filter(function(value){return !auditIssueIsOptional(value)});
      if(hasVisual&&!blockingErrors.length&&Date.now()-probeStarted>2200)break;
    }
    probeMs=Date.now()-probeStarted;timedOut=probeMs>=timeoutMs;signals=auditSignals(frame);
    var visual=signals.canvas>0||signals.media>0||signals.players>0;
    var evidence=visual||signals.interactive>=3||signals.textChars>=24;
    var blockingErrors=signals.errors.filter(function(value){return !auditIssueIsOptional(value)});
    var blockingResources=signals.failedResources.filter(function(value){return !auditIssueIsOptional(value)});
    var status='broken',label='No game screen detected';
    if(visual&&!blockingErrors.length&&!blockingResources.length){
      status='ready';
      label=signals.players?'Player loaded'+(signals.players?' (start the game if prompted)':''):signals.canvas+' canvas'+(signals.canvas===1?'':'es')+' rendered';
      var optionalCount=signals.errors.length+signals.failedResources.length;
      if(optionalCount)label+='; '+optionalCount+' non-blocking issue'+(optionalCount===1?'':'s');
    }else if(evidence){
      status='review';
      label=visual?'Game rendered; '+(blockingErrors.length+blockingResources.length)+' issue(s) to review':signals.interactive>=3?'Game controls appeared without a detected render surface':'Game text appeared without a detected render surface';
    }else if(blockingErrors.length)label=blockingErrors[0]
    else if(blockingResources.length)label='Resource failed: '+blockingResources[0]
    else if(!signals.loaded||!loadEvent){status='review';label='Game page did not finish loading within '+Math.round(timeoutMs/1000)+'s; check again'}
    else if(timedOut)label='No screen or player detected after '+Math.round(timeoutMs/1000)+'s';
    if(game.url==='5-f.html'&&status==='ready'){status='review';label='Menu rendered; verify a level starts before marking ready'}
    return{id:game.id,name:game.name,url:game.url,status:status,label:label,signals:{loaded:signals.loaded,canvas:signals.canvas,media:signals.media,players:signals.players,interactive:signals.interactive,textChars:signals.textChars,loadEvent:loadEvent,timedOut:timedOut},errors:signals.errors,failedResources:signals.failedResources,sourceMs:sourceMs,probeMs:probeMs,elapsedMs:Date.now()-started,game:game};
  }catch(error){var failure=String(error&&error.message||error).slice(0,220),transient=auditFailureIsTransient(error);return{id:game.id,name:game.name,url:game.url,status:transient?'review':'broken',label:transient?'Source fetch needs another check: '+failure:failure,signals:{loaded:false,canvas:0,media:0,players:0,interactive:0,textChars:0,loadEvent:loadEvent,timedOut:false},errors:[],failedResources:[],sourceMs:sourceMs,probeMs:probeMs,elapsedMs:Date.now()-started,game:game}}
  finally{if(frame)frame.remove()}
}
async function runGameAudit(games=state.games,options){
  var timeoutMs=(options&&options.timeoutMs)||6000,concurrency=(options&&options.concurrency)||4;
  if(auditRun.running)return;
  var params=new URLSearchParams(location.search),saved=params.get('resume')==='1'?readSavedAudit():null,reportedTrouble=/gladihoppers|ovo 3 dimensions|jetpack joyride|gobble|ice dodo|boxing random|papa['’]s|\bvex\b/i;
  games=games.slice().sort(function(a,b){return Number(!reportedTrouble.test(a.name))-Number(!reportedTrouble.test(b.name))});
  var total=games.length,selectedIds=new Set(games.map(function(game){return String(game.id)})),priorResults=saved&&Array.isArray(saved.results)?saved.results.filter(function(result){return selectedIds.has(String(result.id))}):[],completedIds=new Set(priorResults.map(function(result){return String(result.id)}));
  if(priorResults.length)games=games.filter(function(game){return !completedIds.has(String(game.id))});else priorResults=[];
  auditRun.running=true;auditRun.stopRequested=false;auditRun.results=priorResults;auditRun.total=total;auditRun.completed=priorResults.length;auditRun.active=0;auditRun.startedAt=(saved&&saved.startedAt)||new Date().toISOString();auditRun.forcePersist=true;createAuditPanel();updateAuditPanel();
  var next=0;
  var worker=async function(){
    while(!auditRun.stopRequested){var index=next++;if(index>=games.length)return;auditRun.active++;updateAuditPanel();
      var result=await inspectGame(games[index],timeoutMs);auditRun.results.push(result);auditRun.completed++;auditRun.active--;updateAuditPanel();
    }
  };
  await Promise.all(Array.from({length:Math.min(concurrency,games.length)},worker));
  auditRun.running=false;updateAuditPanel();
}

document.addEventListener('DOMContentLoaded',()=>{loadGames();if(new URLSearchParams(location.search).get('auditView')==='saved')showSavedAudit();$('#hinput').addEventListener('input',event=>{state.query=event.target.value;applyFilters()});document.querySelectorAll('.filter-chip[data-filter]').forEach(button=>button.addEventListener('click',()=>{state.view='home';state.filter=button.dataset.filter;setActiveView('home');setActiveFilter(state.filter);updateSection();applyFilters()}));document.querySelectorAll('.primary-nav [data-view]').forEach(button=>button.addEventListener('click',()=>updateView(button.dataset.view)));$('#homeLink').onclick=event=>{event.preventDefault();closeGame();updateView('home')};$('#viewerBack').onclick=closeGame;$('#viewerRefresh').onclick=()=>state.current&&loadGameDocument(state.current);$('#viewerFull').onclick=()=>setImmersiveMode(!$('#fw').classList.contains('immersive'));$('#viewerExitImmersive').onclick=()=>setImmersiveMode(false);$('#frame-retry').onclick=()=>state.current&&loadGameDocument(state.current);$('#surpriseButton').onclick=()=>{const pool=state.filtered.length?state.filtered:state.games;if(pool.length)playGame(pool[Math.floor(Math.random()*pool.length)])};document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.current){if($('#fw').classList.contains('immersive'))setImmersiveMode(false);else closeGame()}if(event.key==='/'&&document.activeElement!==$('#hinput')){event.preventDefault();$('#hinput').focus()}})});
