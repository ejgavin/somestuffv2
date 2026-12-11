const GAME_CDN_BASE='https://raw.esm.sh/gh/gn-math/html@main/';
const COVER_CDN_BASE='https://raw.esm.sh/gh/freebuisness/covers@main/';
const GAME_LIST_URL='https://raw.esm.sh/gh/freebuisness/assets@main/zones.json';
const SUPPLEMENTAL_GAMES=[{
  id:'polytrack-local',name:'PolyTrack',url:'polytrack-local.html',
  sourceUrl:'https://raw.esm.sh/gh/Joe-The-Chicken/polytrack@main/index.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/polytrack.png',
  port:false,featured:false
},{
  id:'blumgi-slime',
  name:'Blumgi Slime',
  url:'blumgi-slime.html',
  sourceUrl:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/blumgi-slime/index.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/blumgislime.png',
  port:false,
  featured:false
},{
  id:'nexus-svg',
  name:'Nexus',
  url:'nexus-svg',
  iframeUrl:'https://sparkly-bunny-a6142a.netlify.app/nexus-svg-cdn-experimental/live.svg',
  port:false,
  featured:true
},{
  id:'super-mario-64',name:'Super Mario 64',url:'super-mario-64.html',
  sourceUrl:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/mario-64/index.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/mario64.jpg',
  port:false,featured:false
},{
  id:'monkey-mart',name:'Monkey Mart',url:'monkey-mart.html',
  sourceUrl:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/monkey-mart/index.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/monkeymart.png',
  port:false,featured:false
},{
  id:'subway-surfers',name:'Subway Surfers',url:'subway-surfers.html',
  sourceUrl:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/subway-surfers/choosegame.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/subwaysurfers.png',
  port:false,featured:false
},{
  id:'soccer-skills-world-cup',name:'Soccer Skills World Cup',url:'soccer-skills-world-cup.html',
  sourceUrl:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/soccer-skills-world-cup/index.html',
  cover:'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/images/soccerskillsworldcup.png',
  port:false,featured:false
}];
const gameNameKey=value=>String(value||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const REMOVED_GAME_NAMES=new Set(['pinatahunter4','polytrack']);
const DEFERRED_GAME_NAMES=new Set(SUPPLEMENTAL_GAMES.map(game=>gameNameKey(game.name)));
const DIRECT_GAME_FRAMES={'58':'https://1v1lolreloaded.com/index.html','88':'https://html5.gamedistribution.com/383ad09b92c7446b9113cccc29630517/?gd_sdk_referrer_url=https%3A%2F%2Fwww.fireboynwatergirl.com%2F%3Fid%3D2%26p%3Dgame','89':'https://html5.gamedistribution.com/f3a6e1ac0a77412289cbac47658b2b68/?gd_sdk_referrer_url=https%3A%2F%2Fwww.fireboynwatergirl.com%2F%3Fid%3D3%26p%3Dgame','86':'https://www.miniplay.com/embed/draw-climber','93':'https://www.miniplay.com/embed/shot-trigger','168':'https://www.miniplay.com/embed/blocky-snakes','266':'https://www.speedstars-online.com/play/speed-stars/','313':'https://play.gamepix.com/minesweeper-mania/embed?sid=20015'};
const FNF_BLOB_DOCUMENT_IDS=new Set(['487','498','608','619','633','639','657','863']);
const state={games:[],filtered:[],filter:'all',view:'home',query:'',current:null};
const $=selector=>document.querySelector(selector), favoritesKey='gmes-favorites', recentKey='gmes-recent';
const readStore=key=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}};
const writeStore=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const favorites=()=>readStore(favoritesKey), recent=()=>readStore(recentKey);
const fileName=url=>String(url||'').split('/').pop().split('?')[0];
const BRAINROT_GAME_PATHS={
  '381':'clothing-shop-3d','385':'destroy-the-car-3d','387':'draw-joust',
  '388':'evolving-bombs-3d','389':'fire-and-frost-master','390':'fitness-empire',
  '395':'gun-runner','396':'kaji-run','400':'money-rush'
};
const VERIFIED_VEX_MIRRORS={
  '50':'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/vex-5/index.html',
  '53':'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/vex-8/index.html'
};
const VERIFIED_MAIN_BRANCH_SOURCES={
  '714':'https://raw.esm.sh/gh/bubbls/fnf-mods@main/tabi/index.html',
  '117':'https://raw.esm.sh/gh/bubblfan/cg-rip@main/space-waves/index.html',
  '430':'https://raw.esm.sh/gh/tw31122007/HTML-Games-V2@ea8f19c/10-minutes-till-dawn/index.html',
  '467':'https://raw.esm.sh/gh/genizy/web-port@main/baldi-plus/index.html',
  '605':'https://raw.esm.sh/gh/giorgirick2-gif/game-webports-onawebsite@main/schoolboy-runaway/index.html',
  '606':'https://raw.esm.sh/gh/giorgirick2-gif/game-webports-onawebsite@main/sonic.exe/index.html',
  '607':'https://raw.esm.sh/gh/giorgirick2-gif/game-webports-onawebsite@main/tattletail/index.html',
  '668':'https://raw.esm.sh/gh/web-ports/gorilla-tag@main/index.html',
  '708':'https://raw.esm.sh/gh/web-ports/needy-streamer-overload@main/index.html',
  '758':'https://raw.esm.sh/gh/bubbls/ports@main/baldi-caseoh/index.html',
  '759':'https://raw.esm.sh/gh/NotRexed/Unblocked-Games@main/diceamillion/index.html',
  '761':'https://raw.esm.sh/gh/web-ports/fish@main/index.html',
  '784':'https://raw.esm.sh/gh/web-ports/gash@main/index.html',
  '807':'https://raw.esm.sh/gh/web-ports/slendytubbies@main/2d/index.html',
  '842':'https://raw.esm.sh/gh/web-ports/pvz@main/index.html'
};
function canonicalGameSourceUrl(game,url){
  if(!game)return url;
  var id=String(game.id);
  if(id==='97')return 'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/motox3m2/index.html';
  if(id==='119')return 'https://raw.esm.sh/gh/Gaming-escape/Gaming-escape.github.io@main/public/assets/games/snow-rider-3d/index.html';
  var verifiedMainSource=VERIFIED_MAIN_BRANCH_SOURCES[String(game.id)];
  if(verifiedMainSource)return verifiedMainSource;
  var vexMirror=VERIFIED_VEX_MIRRORS[String(game.id)];
  if(vexMirror)return vexMirror;
  var brainrotGamePath=BRAINROT_GAME_PATHS[String(game.id)];
  if(brainrotGamePath)return 'https://raw.esm.sh/gh/genizy/brainrot@main/'+brainrotGamePath+'/index.html';
  if(String(game.id)==='2')return 'https://raw.esm.sh/gh/ov464534asa4rb/786132@main/index.html';
  if(String(game.id)==='538')return 'https://raw.esm.sh/gh/waycrosspublicmedia/whatver@main/love-letters/index.html';
  if(String(game.id)==='346')return 'https://raw.esm.sh/gh/VocalNutria9174/sort-the-court@main/index.html';
  var file=fileName(url);if(String(game.id)==='472')return 'https://raw.esm.sh/gh/Jcw87/c2-sans-fight@gh-pages/index.html';if(game.name==='2048'&&file==='114-f.html')return new URL('114.html',url).href;if(String(game.id)==='266'&&file==='266-a.html')return new URL('266.html',url).href;if(String(game.id)==='98')return 'https://raw.esm.sh/gh/ubg42/MotoX3M3@main/index.html';if(String(game.id)==='757'&&file==='757-f.html')return 'https://raw.esm.sh/gh/ParrrotVR/ultrapoolwebport@main/index2.html';if(String(game.id)==='63')return 'https://raw.esm.sh/gh/angrybirdsjs/angrybirdsjs.github.io@main/index.html';if(String(game.id)==='77')return 'https://raw.esm.sh/gh/Unblocked-Games-786/Boxing-Random@gh-pages/index.html';if(String(game.id)==='109')return 'https://raw.esm.sh/gh/privacy-hehe/Tomb-run@main/Main.html';if(String(game.id)==='215')return 'https://raw.esm.sh/gh/genizy/web-port@main/bendy/index.html';if(String(game.id)==='796')return 'https://raw.esm.sh/gh/web-ports/SLENDYTUBBIES@main/1/index.html';if(String(game.id)==='112')return 'https://raw.esm.sh/gh/wnasmile/LAMAR@main/wordle/index.html';if(String(game.id)==='204')return 'https://raw.esm.sh/gh/bubbls/UGS-Assets@main/FNAW-main/index.html';if(String(game.id)==='276')return 'https://raw.esm.sh/gh/wnasmile/LAMAR@main/drift-boss/index.html';if(String(game.id)==='64')return 'https://raw.esm.sh/gh/wnasmile/LAMAR@main/backrooms/index.html';if(String(game.id)==='358')return 'https://raw.esm.sh/gh/fork-so-the-site-i-take-wont-be-deleted/bulbasaurchat.github.io@main/games/dadish3d/index.html';if(String(game.id)==='359')return 'https://raw.esm.sh/gh/fork-so-the-site-i-take-wont-be-deleted/bulbasaurchat.github.io@main/games/daily-dadish/index.html';if(String(game.id)==='375')return 'https://raw.esm.sh/gh/genizy/brainrot@main/2048-merge-run/index.html';if(String(game.id)==='94')return 'https://raw.esm.sh/gh/tty67hlt6jf6/j@main/index.html';if(String(game.id)==='468')return 'https://raw.esm.sh/gh/web-ports/hollow-knight@main/index.html';if(String(game.id)==='461')return 'https://raw.esm.sh/gh/Zumwaltboi68/3kh0-assets-net@ff73bc4b150bcc3d18fe719bdb50e4338742e4f9/slitherio/slitherio.html';if(String(game.id)==='531')return 'https://raw.esm.sh/gh/waycrosspublicmedia/whatver@f7553d1/spongebob-thekahrahtaysquid/index.html';return url}
const isMinecraftGame=game=>{if(!game)return false;var nested=game.game&&typeof game.game==='object'?game.game:{};return /minecraft/i.test([game.name,game.title,game.slug,game.url,game.sourceUrl,game.gameUrl,nested.name,nested.title,nested.slug,nested.url,nested.sourceUrl,nested.gameUrl].join(' '))};
const isSoundboardGame=game=>String(game&&game.name||'').trim().toLowerCase()==='soundboard';
const isFilteredOutGame=game=>{var id=String(game&&game.id||'');var name=String(game&&game.name||'').trim().toLowerCase();return ['318','34','67','295','497','315','316','351','195','196','802','824','427','524','713','726','732','487','498','608','633','639','657','462','619','643','863','116','165','523'].includes(id)||name==='side effects'||name==='retro bowl college'||name==='big tower tiny square'||name==='12 mini battles'||name==='chat bot ai (a.i gpt)'||name.includes('bopcity')};
function auditCounts(results){var counts={ready:0,review:0,broken:0};results.forEach(function(result){if(Object.prototype.hasOwnProperty.call(counts,result.status))counts[result.status]++});return counts}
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
async function fetchGameList(){
  const games=await requestJson(`${GAME_LIST_URL}?t=${Date.now()}`);
  if(!Array.isArray(games))throw new Error('Catalog response was not a game list');
  return games;
}
function ruffleSwfDocument(swfUrl){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body,#ruffle-stage{width:100%;height:100%;margin:0;overflow:hidden;background:#101116}#ruffle-stage{position:fixed;inset:0}#ruffle-stage ruffle-player{display:block;width:100vw;height:100vh}#ruffle-status{position:fixed;inset:auto 0 12px;text-align:center;color:#ddd;font:14px system-ui,sans-serif;pointer-events:none}</style><script src="https://raw.esm.sh/gh/u-cvlassrom-y/google@main/ruffle.js"><\/script></head><body><div id="ruffle-stage"></div><div id="ruffle-status">Loading game…</div><script>(function(){var source=${JSON.stringify(String(swfUrl||''))},status=document.getElementById("ruffle-status"),host=document.getElementById("ruffle-stage");try{var api=window.RufflePlayer&&window.RufflePlayer.newest();if(!api)throw new Error("Ruffle did not start");var player=api.createPlayer();player.style.width="100vw";player.style.height="100vh";host.appendChild(player);Promise.resolve(player.ruffle().load({url:source})).then(function(){status.hidden=true}).catch(function(error){status.textContent="Could not load this SWF game";console.error("[Gmes Ruffle]",error)})}catch(error){status.textContent="Ruffle could not start";console.error("[Gmes Ruffle]",error)}})();<\/script></body></html>`;
}
async function fetchGameHtml(game,timeoutMs=7000){
  if(game&&game.swfUrl)return ruffleSwfDocument(game.swfUrl);
  const source=new URL(rewriteHostedGameUrl(game.sourceUrl));
  source.searchParams.set('t',Date.now());
  let html=await requestText(source.href,timeoutMs);
  if(String(game.id)==='854'){
    const loaderStart=html.match(/(?:async\s+)?function\s+fetchAllParts\s*\(\s*baseUrl\s*\)\s*\{/);
    const start=loaderStart?loaderStart.index:-1;
    const endMatch=start>=0?html.slice(start).match(/\n\s*(?:async\s+)?function\s+isDataUrl\s*\(\s*url\s*\)/):null;
    const end=endMatch?start+endMatch.index:-1;
    if(start<0||end<0)throw new Error('Ravenfield loader format changed');
    const loader=`        async function fetchAllParts(baseUrl,onProgress) {
          var count=partCountFor(baseUrl),size=8388608,expectedTotal=count*size,parts=[],next=0,loaded=0;
          if(!count)throw new Error('Unknown Ravenfield file');
          parts.length=count;
          async function worker(){
            while(next<count){
              var index=next++,url=new URL(baseUrl+'.part.'+String(index).padStart(3,'0'),document.baseURI).href,bytes;
              for(var attempt=0;attempt<3;attempt++){
                try{
                  var response=await fetch(url);
                  if(!response.ok)throw new Error('Game file request failed ('+response.status+')');
                  bytes=new Uint8Array(await response.arrayBuffer());
                  if(index<count-1&&bytes.length!==size)throw new Error('Incomplete Ravenfield file part '+index);
                  if(index===count-1&&!bytes.length)throw new Error('Empty Ravenfield final file part');
                  break;
                }catch(error){if(attempt===2)throw error;await new Promise(function(resolve){setTimeout(resolve,500*(attempt+1))})}
              }
              parts[index]=bytes;loaded+=bytes.length;
              if(onProgress)onProgress(loaded,expectedTotal);
              if(baseUrl.indexOf(DATA_MARKER)!==-1){
                var status=document.getElementById('ravenfield-download-status');
                if(!status){status=document.createElement('div');status.id='ravenfield-download-status';status.style.cssText='position:fixed;bottom:18px;left:0;right:0;text-align:center;color:#eee;font:14px system-ui;z-index:5';document.body.appendChild(status)}
                status.textContent='Downloading game: '+Math.round(loaded/1048576)+' / '+Math.round(expectedTotal/1048576)+' MB';
              }
            }
          }
          await Promise.all(Array.from({length:4},worker));
          var total=parts.reduce(function(sum,part){return sum+part.byteLength},0),out=new Uint8Array(total),offset=0;
          parts.forEach(function(part){out.set(part,offset);offset+=part.byteLength});
          if(onProgress)onProgress(total,total);
          if(baseUrl.indexOf(DATA_MARKER)!==-1){var finalStatus=document.getElementById('ravenfield-download-status');if(finalStatus)finalStatus.textContent='Downloading game: '+Math.round(total/1048576)+' / '+Math.round(total/1048576)+' MB'}
          return out.buffer;
        }

`;
    html=html.slice(0,start)+loader+html.slice(end);
    html=html.replace(/fetchAllParts\(\s*xhr\.__url\s*\)\s*\.then/, 'fetchAllParts(xhr.__url,function(loaded,total){fire("progress",{type:"progress",target:xhr,currentTarget:xhr,lengthComputable:true,loaded:loaded,total:total})}).then');
    html=html.replace('loadingBar.style.display = "none";', 'loadingBar.style.display = "none";var downloadStatus=document.getElementById("ravenfield-download-status");if(downloadStatus)downloadStatus.remove();');
    html=html.replace(/window\.addEventListener\("load", function \(\) \{\s*alert\("port is laggy especially on larger maps and bugs are to be expected"\);\s*\}\);/,'');
    html=html.replace('alert(message);','unityShowBanner(String(message),"error");');
  }
  if(String(game.id)==='696')html=html.replace(/https:\/\/(?:cdn\.jsdelivr\.net|raw\.esm\.sh)\/gh\/bubblfan\/emu@master\//g,'https://cdn.emulatorjs.org/stable/data/').replace(/https:\/\/(?:cdn\.jsdelivr\.net|raw\.esm\.sh)\/gh\/freebuisness\/assets@[^/]+\/game-recovery\/rom-696\.zip/g,'https://raw.esm.sh/gh/freebuisness/assets@52736d7/game-recovery/rom-696.zip');
  if(String(game.id)==='0'){
    const bowmastersRoot='https://raw.esm.sh/gh/bubbls/youtube-playables@main/bowmasters/';
    const scriptUrl=bowmastersRoot+'game.js';
    // Keep the stylesheet independent of the srcdoc's inherited site URL.
    html=html.replace(/(<link\b[^>]*\bhref\s*=\s*)(["'])style\/index\.css(?:[?#][^"']*)?\2/i,function(match,prefix,quote){return prefix+quote+bowmastersRoot+'style/index.css'+quote});
    let code;
    try{code=await requestText(scriptUrl,Math.max(timeoutMs,15000))}
    catch(error){console.warn('[Games] Bowmasters bundle fetch failed; using its linked script instead',error);return html}

    // Inlining the bundle removes document.currentScript.src, which Webpack
    // normally uses to find its CSS and other assets. Supply the real bundle
    // URL when its auto-public-path guard would otherwise throw.
    const publicPathGuard=/if\s*\(\s*!\s*([\w$]+)\s*\)\s*throw\s+new\s+Error\(\s*(["'])Automatic publicPath is not supported in this browser\2\s*\)\s*;?/;
    let fixedPublicPath=false;
    // Bonus-round HUDs omit the normal combat achievements widget.
    let patched=code.replace(/r = this\.hud\.query\("achievements"\)/g,'r = this.hud.query("achievements") || {totalReward:0,dispose:function(){}}');
    // Campaign bonus rounds return to the campaign rather than the event-only reward window.
    patched=patched.replace('t.options.gameType === d.Z.AppleShoot ? i.Z.instance.showWindow(new m.Z(t.isWin, t.options.isEvent)) : t.options.gameType === d.Z.BirdsHunt ?', 't.options.gameType === d.Z.AppleShoot && t.options.isEvent ? i.Z.instance.showWindow(new m.Z(t.isWin, t.options.isEvent)) : t.options.gameType === d.Z.BirdsHunt && t.options.isEvent ?');
    patched=patched.replace(publicPathGuard,function(match,publicPathVariable){fixedPublicPath=true;return 'if(!'+publicPathVariable+')'+publicPathVariable+'='+JSON.stringify(scriptUrl)+';'});
    if(code.indexOf('Automatic publicPath is not supported in this browser')!==-1&&!fixedPublicPath){console.warn('[Games] Bowmasters publicPath format changed; using its linked script instead');return html}
    const inline=patched.replace(/<\/script/gi,'<\\/script');
    html=html.replace(/<script\b[^>]*\bsrc=["']game\.js["'][^>]*>\s*<\/script>/i,function(){return '<script>'+inline+'<'+ '/script>'});
  }

  if(String(game.id)==='polytrack-local'){
    const root=new URL('.',game.sourceUrl).href;
    const boot='var base='+JSON.stringify(root)+';var fetchNative=self.fetch.bind(self);self.fetch=function(url,options){return fetchNative(typeof url==="string"?new URL(url,base).href:url,options)};var xhrOpen=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url){var args=Array.from(arguments);args[1]=new URL(url,base).href;return xhrOpen.apply(this,args)};var scripts=self.importScripts.bind(self);self.importScripts=function(){return scripts.apply(self,Array.from(arguments,function(url){return new URL(url,base).href}))};importScripts("simulation_worker.bundle.js");';
    const shim='<script>(function(){var Original=window.Worker;window.Worker=function(url,options){if(String(url).indexOf("simulation_worker.bundle.js")!==-1){var blob=URL.createObjectURL(new Blob(['+JSON.stringify(boot)+'],{type:"text/javascript"}));return new Original(blob,options)}return new Original(url,options)};window.Worker.prototype=Original.prototype})();<'+ '/script>';
    html=html.replace('</head>',shim+'</head>');
  }
  return html;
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
function standaloneRuffleSwfobject(){
  var swfobject=window.swfobject||{};
  swfobject.hasFlashPlayerVersion=swfobject.hasFlashPlayerVersion||function(){return true};
  swfobject.getQueryParamValue=swfobject.getQueryParamValue||function(name){return new URLSearchParams(location.search).get(name)||''};
  swfobject.embedSWF=function(url,target,width,height,version,expressInstall,flashvars,params,attributes,callback){
    var container=typeof target==='string'?document.getElementById(target):target;
    if(!container||!window.RufflePlayer||typeof window.RufflePlayer.newest!=='function'){if(typeof callback==='function')callback({success:false,id:typeof target==='string'?target:'',ref:null});return null}
    var player=window.RufflePlayer.newest().createPlayer();
    player.style.width=width||'100%';player.style.height=height||'100%';
    var playerId=attributes&&attributes.id||container.id;if(playerId)player.id=playerId;
    container.replaceChildren(player);
    var parameters=Object.assign({},flashvars||{}),loadOptions={url:new URL(String(url),document.baseURI).href};
    if(Object.keys(parameters).length)loadOptions.parameters=parameters;
    Promise.resolve(player.ruffle().load(loadOptions)).then(function(){if(typeof callback==='function')callback({success:true,id:playerId||'',ref:player})}).catch(function(error){console.error('[SpongeBob Ruffle]',error);if(typeof callback==='function')callback({success:false,id:playerId||'',ref:null})});
    return player;
  };
  window.swfobject=swfobject;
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
  window.initPokiBridge=window.initPokiBridge||noop;
  window.commercialBreak=window.commercialBreak||function(){return Promise.resolve()};
}
function standaloneGladihoppersUnityBridge(){
  var target=null;
  function send(method,value){setTimeout(function(){var instance=window.unityInstance;if(target&&instance&&typeof instance.SendMessage==='function'){if(value===undefined)instance.SendMessage(target,method);else instance.SendMessage(target,method,value)}},0)}
  window.initPokiBridge=function(name){target=name;send('ready')};
  window.commercialBreak=function(){send('commercialBreakCompleted');return Promise.resolve()};
  window.rewardedBreak=function(){send('rewardedBreakCompleted','false');return Promise.resolve(false)};
}
function standaloneVex3AddScript(src,buster,callback){
  if(src==='vex-3.min.js'){
    fetch(new URL(src+'?v='+buster,document.baseURI).href).then(function(response){if(!response.ok)throw new Error('Vex 3 loader request failed ('+response.status+')');return response.text()}).then(function(code){try{window.google=undefined}catch(error){};(0,eval)(code.replace(/fall\.wav/gi,'fall.ogg'));if(typeof callback==='function')callback()}).catch(function(error){console.error('[Vex 3]',error)});
    return;
  }
  var script=document.createElement('script');
  script.setAttribute('src',src+'?v='+buster);
  if(typeof callback==='function')script.onload=callback;
  document.body.appendChild(script);
}
function rewriteHostedGameUrl(value){
  try{
    var original=value instanceof URL?value.href:String(value),url=new URL(original,'https://gmes.invalid'),path=url.pathname;
    var fused240Template=original.match(/^https:\/\/cdn[.]jsdelivr[.]net\/gh\/shayderrr\/portsv4@(\$\{hash\})(\/fused240\/.*)$/i);if(fused240Template)return 'https://raw.esm.sh/gh/shayderrr/portsv4@'+fused240Template[1]+fused240Template[2];
    var embeddedRawUrl=url.hostname==='raw.esm.sh'&&path.match(/\/(https?:\/\/raw[.]esm[.]sh\/.*)$/i);if(embeddedRawUrl)return new URL(embeddedRawUrl[1]).href;
    if(/(?:^|\/)(?:poki-sdk(?:-core-v[\d.]+)?|poki-master-loader)[.]js$/i.test(path)){var pokiShim='window.PokiSDK=window.PokiSDK||new Proxy({init:function(){return Promise.resolve()},gameLoadingStart:function(){},gameLoadingFinished:function(){},gameplayStart:function(){},gameplayStop:function(){},commercialBreak:function(){return Promise.resolve()},rewardedBreak:function(){return Promise.resolve(false)},setDebug:function(){},getURLParam:function(name){return new URLSearchParams(location.search).get(name)}},{get:function(target,key){return key in target?target[key]:function(){return Promise.resolve()}}});window.initPokiBridge=window.initPokiBridge||function(){};window.commercialBreak=window.commercialBreak||function(){return Promise.resolve()};';return 'data:text/javascript,'+encodeURIComponent(pokiShim)}
    if(/^(?:cdn[.]jsdelivr[.]net|raw[.]esm[.]sh)$/i.test(url.hostname)&&/^\/gh\/genizy\/ovo-3-dimension@[^/]+\/offlineClient[.]js$/i.test(path)){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname=url.pathname.replace(/ovo-3-dimension@[^/]+(?=\/offlineClient[.]js)/i,'ovo-3-dimension@main');return url.href}
    if(/^(?:cdn[.]jsdelivr[.]net|gcore[.]jsdelivr[.]net|rawcdn[.]githack[.]com|raw[.]githack[.]com)$/i.test(url.hostname)&&/^\/js\/(?:main|all|lib)[.]js$/i.test(path))return 'data:text/javascript,';
    if((url.hostname==='raw.esm.sh'&&path==='/main.min.js'||/^(?:cdn|gcore)[.]jsdelivr[.]net$/i.test(url.hostname)&&path==='/npm/main.min.js')){var vexBase;try{vexBase=new URL(document.baseURI)}catch(error){}if(vexBase&&vexBase.hostname==='raw.esm.sh'&&/^\/gh\/bubblfan\/vex@[^/]+\//i.test(vexBase.pathname))return 'data:text/javascript,'}
    if(url.protocol==='file:')return new URL(url.pathname.replace(/^\/+/, '')+url.search+url.hash,document.baseURI).href;
    if(url.hostname==='game-cdn.poki.comsa'&&/^\/scripts\/prebid\//i.test(path))return 'data:text/javascript,';
    if(url.hostname==='www.fliplineads.com'&&/^\/serve\/(?:data|pdata)\/papas[^/]*\.xml$/i.test(path))return new URL('/gmes/compat/papas-bakeria-no-ads.xml',location.href).href;
    if(url.hostname==='raw.esm.sh'&&/^\/gh\/gn-math\/html@[^/]+\/$/i.test(path))return 'data:text/plain,';
    if(url.hostname==='img.poki.com'&&/\/bad-ice-cream(?:-2|-3)?-logo\.png$/i.test(path))return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
    if((url.hostname==='gmes.invalid'||url.hostname==='raw.esm.sh')&&(/^\/images(?:@3[.]2[.]4)?\/loading_image_bird[.]png$/).test(path)){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname='/gh/angrybirds-s4uk/angrybirdschrome-source-html5@main/images/loading_image_bird.png';return url.href}
    if(url.hostname==='gmes.invalid'){if(path==='/main.min.js'){var mainVexBase;try{mainVexBase=new URL(document.baseURI)}catch(error){}if(mainVexBase&&mainVexBase.hostname==='raw.esm.sh'&&/^\/gh\/bubblfan\/vex@[^/]+\//i.test(mainVexBase.pathname))return 'data:text/javascript,'}var gameAssetRoot=window.__gmesGameAssetRoot;if(gameAssetRoot&&original.charAt(0)==='/'&&original.charAt(1)!=='/')return new URL(original.slice(1),gameAssetRoot).href;var sourceBase='';try{sourceBase=new URL(document.baseURI).href}catch(error){}try{var resolvedBase=new URL(sourceBase),relativeUrl=new URL(original,resolvedBase);if(resolvedBase.hostname==='raw.esm.sh'&&/^\/gh\/web-ports\/fear-and-hunger-2@[^/]+\/$/i.test(resolvedBase.pathname)&&/^(?:data|js|fonts|img|audio)\//i.test(original))return rewriteHostedGameUrl(relativeUrl.href);if(resolvedBase.hostname==='raw.esm.sh'&&/^\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/dead-plate\//i.test(resolvedBase.pathname)&&/^js\/plugins\/volume(?:%20| )setting[.]js$/i.test(original))return 'data:text/javascript,';if(resolvedBase.hostname==='raw.esm.sh'&&/^\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/dead-plate\//i.test(resolvedBase.pathname)&&!/^\/\//.test(original)&&original.indexOf('%')!==-1)return rewriteHostedGameUrl(relativeUrl.href)}catch(error){}if(/raw[.]esm[.]sh\/gh\/wnasmile\/LAMAR@[^/]+\/bad-ice-cream(?:-2|-3)?\//i.test(sourceBase)&&/^(?:\.\/)?lng[.]txt(?:[?#].*)?$/i.test(original))return (window.__gmesGameAssetOrigin||location.origin)+'/gmes/compat/bad-ice-cream-lng.txt';return value}
    if(url.hostname==='raw.esm.sh'&&/^\/gh\/wnasmile\/LAMAR@[^/]+\/bad-ice-cream(?:-2|-3)?\/lng\.txt$/i.test(path))return (window.__gmesGameAssetOrigin||location.origin)+'/gmes/compat/bad-ice-cream-lng.txt';
    if(url.hostname==='cdn.jsdelivr.net'||url.hostname==='gcore.jsdelivr.net'){
      if(path.startsWith('/npm/'))path=path.slice(4);
      else{
        var githubPath=path.match(/^\/gh\/([^/]+)\/([^/@]+)(?:@([^/]+))?(\/.*)?$/);
        if(githubPath)path='/gh/'+githubPath[1]+'/'+githubPath[2]+(githubPath[3]?'@'+githubPath[3]:'')+(githubPath[4]||'');
        else if(/^\/[^/@][^/]*\/[^/@][^/]*@[^/]+(?:\/|$)/.test(path)&&!path.startsWith('/gh/'))path='/gh'+path;
      }
      url.hostname='raw.esm.sh';url.protocol='https:';url.pathname=path;
    }else if(url.hostname==='raw.githubusercontent.com'){
      var githubMatch=path.match(/^\/([^/]+)\/([^/]+)\/(?:refs\/(?:heads|tags)\/)?([^/]+)(\/.*)?$/);
      if(githubMatch){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname='/gh/'+githubMatch[1]+'/'+githubMatch[2]+'@'+githubMatch[3]+(githubMatch[4]||'')}
    }else if(url.hostname==='cdn.statically.io'){
      var staticMatch=path.match(/^\/gh\/([^/]+)\/([^/]+)\/([^/]+)(\/.+)$/);
      if(staticMatch){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname='/gh/'+staticMatch[1]+'/'+staticMatch[2]+'@'+staticMatch[3]+staticMatch[4]}
    }else if(url.hostname==='bbcdn.githack.com'){
      var bbcdnMatch=path.match(/^\/([^/]+)\/([^/]+)\/raw\/([^/]+)(\/.+)$/);
      if(bbcdnMatch){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname='/gh/'+bbcdnMatch[1]+'/'+bbcdnMatch[2]+'@'+bbcdnMatch[3]+bbcdnMatch[4]}
    }else if(url.hostname==='rawcdn.githack.com'||url.hostname==='raw.githack.com'){
      var match=path.match(/^\/([^/]+)\/([^/]+)\/([^/]+)(\/.+)$/);
      if(match){url.hostname='raw.esm.sh';url.protocol='https:';url.pathname='/gh/'+match[1]+'/'+match[2]+'@'+match[3]+match[4]}
    }
    if(url.hostname==='raw.esm.sh'&&path==='/discount.json'){var teardropBase;try{teardropBase=new URL(document.baseURI)}catch(error){}if(teardropBase&&teardropBase.hostname==='raw.esm.sh'&&/^\/gh\/waycrosspublicmedia\/teardrop(?:@[^/]+)?\/play\/?$/i.test(teardropBase.pathname)){url.pathname='/gh/waycrosspublicmedia/teardrop@main/discount.json';return url.href}}
    if(url.hostname==='raw.esm.sh'){if(/^\/gh\/bobydob\/godotpack@[^/]+\/side\/eman\/pull[.]png$/i.test(url.pathname))return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';if(/^\/gh\/web-ports\/slendytubbies@latest(?=\/|$)/i.test(url.pathname))url.pathname=url.pathname.replace(/^\/gh\/web-ports\/slendytubbies@latest(?=\/|$)/i,'/gh/web-ports/slendytubbies@main');if(/^\/gh\/bubbls\/fnf-mods@latest\/tabi(?=\/|$)/i.test(url.pathname))url.pathname=url.pathname.replace(/^\/gh\/bubbls\/fnf-mods@latest\/tabi(?=\/|$)/i,'/gh/bubbls/fnf-mods@main/tabi');if(/^\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/dead-plate\/js\/plugins\/volume(?:%20| )setting[.]js$/i.test(path)||/^\/gh\/web-ports\/fear-and-hunger-2@[^/]+\/js\/plugins\/physical_attack_animation[.]js$/i.test(path))return 'data:text/javascript,';if(/^\/gh\/(?:bubbls\/(?:youtube-playables|ugs-assets)|blazerida\/fnaf|giorgirick2-gif\/game-webports-onawebsite|web-ports\/mindwave|larpinguser\/fa72c1decf204689a638fe1ed96acaed)@latest(?=\/|$)/i.test(url.pathname))url.pathname=url.pathname.replace(/@latest(?=\/|$)/i,'@main');url.pathname=url.pathname.replace(/^\/gh\/bubbls\/UGS-Assets(?=\/|@)/i,'/gh/bubbls/ugs-assets');url.pathname=url.pathname.replace(/^\/gh\/freebuisness\/assets@([^/]+)\/447\/file:\/\/\//i,'/gh/freebuisness/assets@$1/447/');var fearPath=url.pathname.match(/^(\/gh\/web-ports\/fear-and-hunger-2@[^/]+\/)(.*)$/i);if(fearPath){var fearAsset=fearPath[2],fearParts=fearAsset.split('/');fearAsset=fearParts.map(function(part){return part==='SumRndmDde'?part:part.toLowerCase()}).join('/');if(fearAsset==='img/system/window.rpgmvp')fearAsset='img/system/window%20-%20copy.rpgmvp';if(/^img\//i.test(fearAsset)){var fearNameStart=fearAsset.lastIndexOf('/')+1,fearName=fearAsset.slice(fearNameStart);if(fearName.indexOf('%')!==-1&&!/%25(?:24|25|28|29)/i.test(fearName)){var fearLiteral=fearName;try{fearLiteral=decodeURIComponent(fearName)}catch(error){}fearAsset=fearAsset.slice(0,fearNameStart)+encodeURIComponent(fearLiteral).replace(/[!'()*]/g,function(char){return '%'+char.charCodeAt(0).toString(16).toUpperCase()}).replace(/%/g,'%25')}}url.pathname=fearPath[1]+fearAsset}if(/^\/fonts@0[.]0[.]2\/mplus-1m-regular[.]ttf$/i.test(url.pathname)){var pageBase;try{pageBase=new URL(document.baseURI)}catch(error){}if(pageBase&&pageBase.hostname==='raw.esm.sh'&&/^\/gh\/web-ports\/fear-and-hunger-2@[^/]+\/$/i.test(pageBase.pathname))url.pathname='/gh/web-ports/fear-and-hunger-2@main/fonts/mplus-1m-regular.ttf'}if(/^\/gh\/web-ports\/fear-and-hunger-2@[^/]+\/img\/SumRndmDde\/menu\/menu[.]png$/i.test(url.pathname))return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';if(/^\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/dead-plate\/img\/characters\//i.test(url.pathname)){var segmentStart=url.pathname.lastIndexOf('/'),segment=url.pathname.slice(segmentStart+1);if(segment.indexOf('%')!==-1&&!/%25(?:24|25|28|29)/i.test(segment)){var literalSegment=segment;try{literalSegment=decodeURIComponent(segment)}catch(error){}var encodedSegment=encodeURIComponent(literalSegment).replace(/[!'()*]/g,function(char){return '%'+char.charCodeAt(0).toString(16).toUpperCase()}).replace(/%/g,'%25');url.pathname=url.pathname.slice(0,segmentStart+1)+encodedSegment}} }
    return url.href;
  }catch(error){return value}
}
function isGameAdRequest(value,base){
  try{
    var raw=value instanceof URL?value.href:typeof Request!=='undefined'&&value instanceof Request?value.url:String(value||''),url=new URL(raw,base||location.href),host=url.hostname.toLowerCase(),path=url.pathname;
    if(/(?:^|\.)(?:doubleclick\.net|googleadservices\.com|googlesyndication\.com|googletagservices\.com|googletagmanager\.com|adnxs\.com|adsrvr\.org|adform\.net|criteo\.com|rubiconproject\.com|pubmatic\.com|openx\.net|taboola\.com|outbrain\.com|cpmstar\.com|adinplay\.com|r9x\.in|amazon-adsystem\.com|imasdk\.googleapis\.com|adcolony\.com|applovin\.com|applvn\.com|unityads\.unity3d\.com|unityads\.unity\.com|inmobi\.com|smaato\.net|vungle\.com|chartboost\.com|supersonicads\.com|liftoff\.io|mintegral\.com|game-cdn\.poki\.comsa)$/i.test(host))return true;
    if(/(?:^|\/)(?:ads?|advertisements?|advertising|adserver|adservice|adnetwork|adprovider|adloader|admanager|adslot|adunit|prebid|interstitial|preroll|midroll|banner-ads?|adsbygoogle|sponsored?)(?:\/|[._-]|$)/i.test(path))return true;
    var query=url.searchParams;for(var key of query.keys())if(/^(?:ad|ads|adid|adslot|adunit|ad_type|adtype|prebid)$/i.test(key))return true;
    return false;
  }catch(error){return false}
}
function installGameAdBlocker(isAdUrl){
  if(window.__gmesAdBlockerInstalled)return;
  window.__gmesAdBlockerInstalled=true;
  var style=document.createElement('style');style.id='gmes-adblock-style';style.textContent='#sidebarad1,#sidebarad2,.sidebar-close,.adsbygoogle,[data-ad],[data-ad-client],[data-ad-slot],[data-ad-unit],[data-google-query-id],[role="advertisement"],[aria-label*="advertisement" i],[id^="google_ads"],[id^="div-gpt-ad"],[id*="advert" i],[class*="advert" i],[id*="ad-container" i],[class*="ad-container" i],[id*="banner-ad" i],[class*="banner-ad" i],[id~="ad" i],[class~="ad" i]{display:none!important;visibility:hidden!important;pointer-events:none!important;max-width:0!important;max-height:0!important;overflow:hidden!important}';
  (document.head||document.documentElement).appendChild(style);
  var blockedMarker=/(?:^|[\s_-])(?:ads?|advert(?:isement|ising)?|sponsor(?:ed)?|ad[-_ ]?(?:container|slot|banner|wrapper|unit)|banner[-_ ]?ad)(?:$|[\s_-])/i;
  function resourceUrl(node){if(!node||node.nodeType!==1)return'';var tag=node.tagName,attrs=tag==='LINK'?['href']:tag==='OBJECT'?['data']:['src','poster'];for(var i=0;i<attrs.length;i++){var value=node.getAttribute(attrs[i]);if(value)return value}return''}
  function isAdElement(node){
    if(!node||node.nodeType!==1)return false;
    var tag=node.tagName||'',id=node.id||'',classes=typeof node.className==='string'?node.className:node.getAttribute('class')||'';
    if(node.hasAttribute('data-ad')||node.hasAttribute('data-ad-client')||node.hasAttribute('data-ad-slot')||node.hasAttribute('data-ad-unit')||node.hasAttribute('data-google-query-id')||node.getAttribute('role')==='advertisement'||/advertisement/i.test(node.getAttribute('aria-label')||''))return true;
    if(/adsbygoogle|google_ads|div-gpt-ad/i.test(id+' '+classes)||blockedMarker.test(id+' '+classes))return true;
    var url=resourceUrl(node);return !!(url&&isAdUrl(url,document.baseURI)&&(tag==='IFRAME'||tag==='SCRIPT'||tag==='LINK'||tag==='IMG'||tag==='INS'||tag==='OBJECT'||tag==='EMBED'||tag==='VIDEO'||tag==='AUDIO'));
  }
  function removeIfAd(node){if(!node||node.nodeType!==1)return;if(isAdElement(node)){node.remove();return}if(node.querySelectorAll)Array.prototype.forEach.call(node.querySelectorAll('*'),function(child){if(child.parentNode&&isAdElement(child))child.remove()})}
  var nativeSetAttribute=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(name,value){
    var attr=String(name).toLowerCase(),tag=this.tagName||'',isResource=attr==='src'||attr==='poster'||attr==='data'&&tag==='OBJECT'||attr==='href'&&tag==='LINK';
    if(isResource&&isAdUrl(value,document.baseURI)){this.removeAttribute(name);return}
    return nativeSetAttribute.call(this,name,value);
  };
  [[window.HTMLScriptElement,'src'],[window.HTMLLinkElement,'href'],[window.HTMLImageElement,'src'],[window.HTMLIFrameElement,'src'],[window.HTMLSourceElement,'src'],[window.HTMLMediaElement,'src'],[window.HTMLEmbedElement,'src'],[window.HTMLObjectElement,'data']].forEach(function(pair){var C=pair[0];if(!C)return;var descriptor=Object.getOwnPropertyDescriptor(C.prototype,pair[1]);if(!descriptor||!descriptor.set)return;try{Object.defineProperty(C.prototype,pair[1],{configurable:descriptor.configurable,enumerable:descriptor.enumerable,get:descriptor.get,set:function(value){if(isAdUrl(value,document.baseURI)){this.removeAttribute(pair[1]);return}return descriptor.set.call(this,value)}})}catch(error){}});
  var originalFetch=window.fetch;
  if(originalFetch)window.fetch=function(input){if(isAdUrl(input,document.baseURI))return Promise.resolve(new Response('{}',{status:200,headers:{'Content-Type':'application/json','X-GMES-Ad-Blocked':'1'}}));return originalFetch.apply(this,arguments)};
  if(window.XMLHttpRequest){var open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(method,url){this.__gmesAdBlocked=isAdUrl(url,document.baseURI);return open.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){if(this.__gmesAdBlocked){try{this.abort()}catch(error){}return}return send.apply(this,arguments)}}
  if(navigator.sendBeacon){var beacon=navigator.sendBeacon.bind(navigator);try{navigator.sendBeacon=function(url){return isAdUrl(url,document.baseURI)?true:beacon.apply(navigator,arguments)}}catch(error){}}
  if(window.open){var openWindow=window.open;window.open=function(url){if(isAdUrl(url,document.baseURI))return null;return openWindow.apply(this,arguments)}}
  document.addEventListener('click',function(event){var link=event.target&&event.target.closest&&event.target.closest('a[href],area[href]');if(link&&isAdUrl(link.href,document.baseURI)){event.preventDefault();event.stopImmediatePropagation();removeIfAd(link)}},true);
  var root=document.documentElement;if(root){removeIfAd(root);new MutationObserver(function(records){records.forEach(function(record){if(record.type==='attributes')removeIfAd(record.target);else Array.prototype.forEach.call(record.addedNodes,removeIfAd)})}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href','data','poster','class','id','style']})}
}
const dynamicGameCdnBridge=`<script id="gmes-cdn-rewriter">(function(rewrite,assetOrigin,installAdBlocker,isAdUrl){
  window.__gmesGameAssetOrigin=assetOrigin;
  installAdBlocker(isAdUrl);
  function isEmptyResourceSource(element,name,value){var attribute=String(name).toLowerCase(),tag=element&&element.tagName,empty=String(value==null?"":value).trim()==="";return empty&&((attribute==="src"&&/^(?:IMG|SCRIPT|IFRAME|SOURCE|AUDIO|VIDEO|TRACK|EMBED)$/.test(tag||""))||(attribute==="href"&&tag==="LINK"))}
  var setAttribute=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(name,value){if(/^(?:src|href|poster|action|formaction)$/i.test(String(name))){if(isEmptyResourceSource(this,name,value)){this.removeAttribute(name);return}value=rewrite(value)}return setAttribute.call(this,name,value)};
  [[window.HTMLScriptElement,"src"],[window.HTMLLinkElement,"href"],[window.HTMLImageElement,"src"],[window.HTMLIFrameElement,"src"],[window.HTMLSourceElement,"src"],[window.HTMLMediaElement,"src"],[window.HTMLAnchorElement,"href"],[window.HTMLFormElement,"action"]].forEach(function(pair){var C=pair[0];if(!C)return;var proto=C.prototype,property=pair[1],descriptor=Object.getOwnPropertyDescriptor(proto,property);if(!descriptor||!descriptor.set)return;Object.defineProperty(proto,property,{get:descriptor.get,set:function(value){if(isEmptyResourceSource(this,property,value)){this.removeAttribute(property);return}return descriptor.set.call(this,rewrite(value))},configurable:descriptor.configurable,enumerable:descriptor.enumerable})});
  function rewriteRequestUrl(value){try{var raw=value instanceof URL?value.href:String(value);return rewrite(new URL(raw,document.baseURI).href)}catch(error){return rewrite(value)}}
  var fetcher=window.fetch;if(fetcher)window.fetch=function(input,options){try{if(typeof Request!=="undefined"&&input instanceof Request){var target=rewriteRequestUrl(input.url);if(target!==input.url)input=new Request(target,input)}else input=rewriteRequestUrl(input)}catch(error){}return fetcher.call(this,input,options)};
  if(window.XMLHttpRequest){var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url){var args=Array.prototype.slice.call(arguments);if(args.length>1)args[1]=rewriteRequestUrl(url);return open.apply(this,args)}}
  if(window.open){var popup=window.open;window.open=function(url){var args=Array.prototype.slice.call(arguments);if(args.length)args[0]=rewrite(url);return popup.apply(this,args)}}
  ["Worker","SharedWorker"].forEach(function(name){var Original=window[name];if(typeof Original!=="function")return;function Wrapped(){var args=Array.prototype.slice.call(arguments);if(args.length){var source;try{source=new URL(rewrite(args[0]),document.baseURI)}catch(error){}if(name==="Worker"&&source&&source.protocol==="https:"&&source.hostname==="raw.esm.sh"&&source.origin!==(window.__gmesGameAssetOrigin||location.origin)){var moduleWorker=!!(args[1]&&args[1].type==="module"),bootstrap;if(moduleWorker){bootstrap='var __gmesQueue=[],__gmesReady=false;self.addEventListener("message",function(event){if(!__gmesReady){__gmesQueue.push(event.data);event.stopImmediatePropagation()}},true);import('+JSON.stringify(source.href)+').then(function(){__gmesReady=true;__gmesQueue.forEach(function(data){self.dispatchEvent(new MessageEvent("message",{data:data}))});self.postMessage({__gmesWorkerReady:true})}).catch(function(error){self.postMessage({__gmesWorkerError:String(error&&error.message||error)})})'}else{bootstrap='var __gmesBase='+JSON.stringify(new URL(".",source).href)+';var __gmesImportScripts=self.importScripts.bind(self);self.importScripts=function(){__gmesImportScripts.apply(self,Array.prototype.map.call(arguments,function(value){try{return new URL(String(value).indexOf("file:///")===0?String(value).slice(8):value,__gmesBase).href}catch(error){return value}}))};try{__gmesImportScripts.call(self,'+JSON.stringify(source.href)+');self.postMessage({__gmesWorkerReady:true})}catch(error){self.postMessage({__gmesWorkerError:String(error&&error.message||error)})}'}var blobUrl=URL.createObjectURL(new Blob([bootstrap],{type:"text/javascript"}));args[0]=blobUrl;var worker=Reflect.construct(Original,args,Original);var cleanup=function(event){if(event.data&&event.data.__gmesWorkerReady){worker.removeEventListener("message",cleanup,true);URL.revokeObjectURL(blobUrl);event.stopImmediatePropagation()}else if(event.data&&event.data.__gmesWorkerError){console.error("[gmes-worker]",event.data.__gmesWorkerError);event.stopImmediatePropagation()}};worker.addEventListener("message",cleanup,true);return worker}args[0]=source?source.href:rewrite(args[0])}return Reflect.construct(Original,args,Original)}Wrapped.prototype=Original.prototype;try{Object.setPrototypeOf(Wrapped,Original)}catch(error){}window[name]=Wrapped});
})(${rewriteHostedGameUrl.toString()},${JSON.stringify(location.origin)},${installGameAdBlocker.toString()},${isGameAdRequest.toString()});<\/script>`;
function gameCompatibilityHtml(html,sourceUrl,game){
  html=String(html).replace(/ant9012\/emu-updated@master/gi,'ant9012/emu-updated@main');
  html=html.replace(/\bwindow\s*\.\s*parent\s*\.\s*maeExportApis_\s*\(\s*\)\s*;?/g,'void 0;');
  html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\s*\1)[^>]*>\s*<\/script\s*>/gi,'');
  html=html.replace(/<img\b(?=[^>]*\bsrc\s*=\s*(["'])\s*\1)[^>]*>\s*(?:<\/img\s*>)?/gi,function(image){if(/\bid\s*=\s*(["'])status-splash\1/i.test(image))return image.replace(/(\bsrc\s*=\s*)(["'])\s*\2/i,'$1$2data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=$2');return ''});
  if(/\/gn-math\/html@[^/]+\/847[.]html(?:[?#]|$)/i.test(String(sourceUrl||''))||/\/wasmdotrip\/Peak-Port@[^/]+(?:\/|$)/i.test(String(sourceUrl||''))){
    var peakHistoryFix='<script id="gmes-peak-history-fix">(function(){var prototype=History.prototype,original=prototype.replaceState;if(typeof original!=="function")return;prototype.replaceState=function(state,title,url){if(typeof url==="string"&&/^about:srcdoc\\?cdn=/i.test(url))return original.call(this,state,title);return original.apply(this,arguments)}})();<\/script>';
    if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+peakHistoryFix});else html=peakHistoryFix+html;
  }
  var gameFile=fileName(sourceUrl),resourceBaseUrl=new URL('.',sourceUrl).href,sourceBaseMatch=html.match(/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  if(gameFile==='554-f.html')html=html.replace(/game-webports-onawebsite@master(?=\/yandere-simulator\/)/gi,'game-webports-onawebsite@main');
  if(gameFile==='626-f.html')html=html.replace(/web-ports\/doom-3@master\//gi,'web-ports/doom-3@main/');
  if(sourceUrl.indexOf('/VocalNutria9174/sort-the-court@main/index.html')!==-1){html=html.replace(/(["'])Release\/WebGL\.data\1/g,'$1Release/WebGL.datagz$1');html=html.replace(/(["'])Release\/WebGL\.js\1/g,'$1Release/WebGL.jsgz$1');html=html.replace(/(["'])Release\/WebGL\.mem\1/g,'$1Release/WebGL.memgz$1')}
  if(sourceUrl.indexOf('/waycrosspublicmedia/whatver@main/love-letters/index.html')!==-1){html=html.replace(/if\s*\(\s*typeof input === 'string' && input\.includes\('index\.wasm'\) && !input\.includes\('\.part'\)\s*\)\s*\{/,'if (String(input && input.url || input).includes("index.wasm") && !String(input && input.url || input).includes(".part")) {');html=html.replace(/if\s*\(\s*typeof input === 'string' && input\.includes\('index\.pck'\) && !input\.includes\('\.part'\)\s*\)\s*\{/,'if (String(input && input.url || input).includes("index.pck") && !String(input && input.url || input).includes(".part")) {');html=html.replace(/<link\b(?=[^>]*\brel\s*=\s*(["'])apple-touch-icon\1)[^>]*>\s*/i,'')}
  if(gameFile==='439.html'){var bankRobbery2DataUrl='https://raw.esm.sh/gh/linkd1/g@e079e474647ea113968cdc140ca97380be6409af/BANKROBBERY2/Build/BankRobbery2.data.unityweb',bankRobbery2DataBlock=/const dataBuffer = await mergeUnityWebFilesWithProgress\(buildUrl, "br", 2, "data\.js"\);\s*const dataBlobUrl = URL\.createObjectURL\(new Blob\(\[dataBuffer\], \{ type: "application\/octet-stream" \}\)\);/;html=html.replace(bankRobbery2DataBlock,'const dataBlobUrl = "'+bankRobbery2DataUrl+'";')} 
  if(gameFile==='520-fix2.html')html=html.replace(/runningFromFileWarning\.parentNode\.removeChild\(runningFromFileWarning\);/g,'if(typeof runningFromFileWarning!=="undefined"&&runningFromFileWarning.parentNode)runningFromFileWarning.parentNode.removeChild(runningFromFileWarning);')
  if(gameFile==='823-fix2.html'){
    var aceAttorneyResponseFix='<script id="gmes-ace-attorney-response-fix">(function(){var prototype=window.Response&&Response.prototype;if(!prototype||typeof prototype.arrayBuffer!=="function"||typeof prototype.rrayBuffer==="function")return;try{Object.defineProperty(prototype,"rrayBuffer",{configurable:true,writable:true,value:prototype.arrayBuffer})}catch(error){}})();<\/script>';
    if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+aceAttorneyResponseFix});else html=aceAttorneyResponseFix+html;
  }
  if(String(game&&game.id)==='4'){
    var gladihoppersViewport='<style id="gmes-gladihoppers-viewport">html,body{width:100%;height:100%;min-height:100%;margin:0!important;overflow:hidden!important;background:#000}#gameContainer{position:fixed;inset:0;width:100vw;height:100vh;background:#000}#gameContainer canvas{display:block;width:100%!important;height:100%!important}</style>';
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+gladihoppersViewport});
  }
  if(/\/Jcw87\/c2-sans-fight@[^/]+\/index\.html(?:[?#]|$)/i.test(String(sourceUrl||'')))html=html.replace(/window\.C2_RegisterSW\s*=\s*function C2_RegisterSW\(\)\s*\{[\s\S]*?\n\s*\};/i,'window.C2_RegisterSW=function(){};');
  if(String(sourceUrl||'').indexOf('/genizy/web-port@main/bendy/index.html')!==-1&&/window\.dataUrll\s*=\s*dataUrl/.test(html)){
    html=html.replace(/(["'])dataUrl\1\s*:\s*(["'])BATIM\.data\.unityweb\2/,function(match,quote){return quote+'dataUrl'+quote+': window.dataUrll'});
  }
  if((String(game&&game.id)==='5'||gameFile==='5-f.html'||gameFile==='5-fix2.html')&&!/id=["']gmes-ice-dodo-cannon["']/i.test(html)){
    var iceDodoPhysicsFix='<script id="gmes-ice-dodo-cannon" src="https://raw.esm.sh/gh/schteppe/cannon.js@569730f/build/cannon.js"><\/script>';
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+iceDodoPhysicsFix});
  }
  if(gameFile==='501.html'&&/\bmergeFiles\s*\(\s*getParts\s*\(/.test(html)&&!/\bmergeFiles\s*=/.test(html)){
    var kindergarten3SplitAssetFix='<script id="gmes-kindergarten3-split-assets">(function(){window.universallength=0;window.universalloaded=0;window.getParts=function(file,start,end){var parts=[];for(var i=start;i<=end;i++)parts.push(file+".part"+i);window.universallength+=parts.length;return parts};window.mergeFiles=function(parts){return Promise.all(parts.map(function(part){return fetch(part).then(function(response){if(!response.ok)throw new Error("Missing part: "+part+" ("+response.status+")");return response.arrayBuffer()}).then(function(buffer){window.universalloaded++;var label=document.getElementById("loading-text");if(label)label.textContent="LOADING... "+window.universalloaded+"/"+window.universallength;return buffer})})).then(function(buffers){var first=String(parts[0]||""),type=/\.wasm(?:\.part\d+)?$/i.test(first)?"application/wasm":"application/octet-stream";return URL.createObjectURL(new Blob(buffers,{type:type}))})}})();<\/script>';
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+kindergarten3SplitAssetFix});
  }
  if(sourceUrl.indexOf('/archery-world-tour/')!==-1||/youtube-playables@[^/\"']+\/archery-world-tour\//i.test(html)){
    var archeryInputFix='<style id="gmes-archery-input-fix">#canvas-wrapper{pointer-events:none!important}#canvas-wrapper canvas#canvas{pointer-events:auto!important}</style>';
    if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+archeryInputFix});else html=archeryInputFix+html;
    var archeryApiScriptSeen=false,archeryLoaderBlocks=new Set();
    html=html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,function(script,attributes,body){
      var sourceMatch=attributes.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i),src=sourceMatch&&(sourceMatch[1]||sourceMatch[2]||sourceMatch[3])||'';
      if(/\/html5games\/gameapi\/v1\.js(?:[?#]|$)/i.test(src)){
        if(archeryApiScriptSeen)return '';
        archeryApiScriptSeen=true;
      }
      if(!src&&/window\s*\.\s*famobi_gameID\s*=\s*["']archery-world-tour["']/i.test(body)&&/window\s*\.\s*famobi_gameJS\s*=/i.test(body)){
        var loader=body.replace(/\s+/g,' ').trim();
        if(archeryLoaderBlocks.has(loader))return '';
        archeryLoaderBlocks.add(loader);
      }
      return script;
    });
  }
  if(/caches\.open\(\s*["']gash-cache["']\s*\)/i.test(html)&&/getParts\(\s*["']Build\/Build\.data\.unityweb["']\s*,\s*1\s*,\s*14\s*\)/.test(html)){
    html=html.replace(/const\s+cache\s*=\s*await\s+caches\.open\((["\'])gash-cache\1\);/i,'let cache;try{cache=await caches.open("gash-cache")}catch(cacheError){cache={match:async function(){return null},put:async function(){}}}');
    html=html.replace(/const\s+cachedResponse\s*=\s*await\s+cache\.match\(cacheKey\);/g,'const cachedResponse=await cache.match(cacheKey).catch(function(){return null});');
    html=html.replace(/await\s+cache\.put\(cacheKey,\s*response\);/,'try{await cache.put(cacheKey,response)}catch(cacheError){console.warn("[Games] Slendytubbies 2 cache write skipped",cacheError)}');
  }
  if(gameFile==='263-f.html')html=html.replace(/if\s*\(\s*window\.top\s*==\s*window\.self\s*\)\s*\{/,'if(true){');
  if(gameFile==='517-f.html'){html=html.replaceAll('else if (url.includes("audiogroup2.dat"))','else if (url.includes("audiogroup2.dat")||url.includes("audiogroup1.dat"))');html=html.replaceAll('else if (url.url.includes("audiogroup2.dat"))','else if (url.url.includes("audiogroup2.dat")||url.url.includes("audiogroup1.dat"))')}
  if(gameFile==='34-fixed.html'){var retroBowlCollegeBase='https://raw.esm.sh/gh/bubbls/ugs-assets@1523e1e73e0b1c006b7e17639135d68b79f6e4d8/retro%20bowl/';if(/<base\b[^>]*>/i.test(html))html=html.replace(/<base\b[^>]*>/i,'<base href="'+retroBowlCollegeBase+'">');else html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<base href="'+retroBowlCollegeBase+'">'})}
  if(gameFile==='794-fixed.html'){
    html=html.replaceAll('web-ports/fear-and-hunger-2@latest/','web-ports/fear-and-hunger-2@main/');
    html=html.replace(/document\.querySelector\(\"#(GameCanvas|GameVideo|UpperCanvas)\"\)\.style\.(width|height)\s*=\s*([wh])\s*\+\s*\"px\";/g,function(match,canvas,dimension,size){return 'var gmesCanvas=document.querySelector(\"#'+canvas+'\");if(gmesCanvas)gmesCanvas.style.'+dimension+'='+size+'+\"px\";'});
  }
  if(gameFile==='797.html')html=html.replaceAll('https://cdn.jsdelivr.net/gh/InsayneBoko/fih-port@latest/','https://raw.esm.sh/gh/InsayneBoko/fih-port@main/');
  if(gameFile==='859-f.html')html=html.replace(/https:\/\/cdn[.]jsdelivr[.]net\/gh\/bubblfan\/emu@master\//gi,'https://raw.esm.sh/gh/bubblfan/emu@main/');
  if(gameFile==='849.html')html=html.replace(/https:\/\/cdn[.]jsdelivr[.]net\/gh\/wasmdotrip\/wasm[.]rip@latest\/files\/Azahar\//gi,'https://raw.esm.sh/gh/wasmdotrip/wasm.rip@main/files/Azahar/');
  if(gameFile==='540.html')html=html.replaceAll('https://cdn.jsdelivr.net/gh/waycrosspublicmedia/teardrop/play/','https://raw.esm.sh/gh/waycrosspublicmedia/teardrop@main/play/');
  if(gameFile==='797.html'){var fihPartsPromise=/Promise\.all\(\s*\[\s*mergeFiles\(getParts\(["']fih\.pck["'],\s*1,\s*2\)\),\s*mergeFiles\(getParts\(["']fih\.wasm["'],\s*1,\s*2\)\)\s*\]\s*\)\.then/;html=html.replace(fihPartsPromise,function(match){return 'window.__gmesFihDataReady='+match});html=html.replace('window.godotRunStart = run;','window.godotRunStart = window.godotRunStart || function() {};');html=html.replace('const engine = new Engine(GODOT_CONFIG);','const engine = new Engine(GODOT_CONFIG);window.__gmesFihDataReady=window.__gmesFihDataReady||Promise.resolve();var gmesFihStartGame=engine.startGame.bind(engine);engine.startGame=function(options){return window.__gmesFihDataReady.then(function(){window.__gmesFihStarted=true;return gmesFihStartGame(options)})};')}
  if(['487.html','498.html','619.html','633.html','639.html'].includes(gameFile)){html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/assets\/js[.]js\1)[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])\/assets\/css[.]css\1)[^>]*>\s*/gi,'')}
  if(gameFile==='462-f.html')html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<script id="gmes-dead-plate-browser-process">window.process=window.process||{versions:{"node-webkit":"0"},mainModule:{filename:""},platform:"browser",env:{}};<\/script>'});
  if(gameFile==='77.html')html=html.replace(/function IuySzzpOiISwZDDrwmF\(\)\s*\{[^{}]*\}/,'function IuySzzpOiISwZDDrwmF(){return true;}');
  if(sourceUrl.indexOf('/gn-math/html@main/82-a.html')!==-1){
    html=html.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,function(style){return /\/cf-fonts\/s\/merriweather\//i.test(style)?'':style});
    html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,function(script){return /window\.__CF\$cv\$params|\/cdn-cgi\/challenge-platform\/scripts\/jsd\/main\.js/i.test(script)?'':script});
  }
  if(/\/Boxing-Random@gh-pages\/index\.html$/i.test(sourceUrl)){var boxingRootFix='<script id="gmes-boxing-random-root-path">window.__gmesGameAssetRoot='+JSON.stringify(resourceBaseUrl)+';<\/script>';html=html.replace(/<head\b[^>]*>/i,function(head){return head+boxingRootFix})}
  if(sourceBaseMatch){try{resourceBaseUrl=new URL(sourceBaseMatch[1]||sourceBaseMatch[2]||sourceBaseMatch[3],resourceBaseUrl).href}catch(error){}}
  if(gameFile==='7-f.html'){
    var jetpackBase='https://raw.esm.sh/gh/bubblfan/jride@475e65ec2f642cf50bb80f09f4f4188cf8c26faa/';
    var jetpackPatch='<script id="gmes-jetpack-asset-path-fix">(function(){var originalOpen=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var args=Array.prototype.slice.call(arguments);if(args.length>1){try{var assetUrl=new URL(args[1],document.baseURI),parts=assetUrl.pathname.split("/"),name=parts.pop();if(assetUrl.hostname==="raw.esm.sh"&&parts.pop()==="assets"&&/^[A-Za-z0-9_-]+$/.test(name)){assetUrl.pathname+=".html";args[1]=assetUrl.href}}catch(error){}}return originalOpen.apply(this,args)}})();<\/script>';
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<base href="'+jetpackBase+'">'+jetpackPatch});
  }
  if(gameFile==='18.html'){
    html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/bubbls\/youtube-playables@[^/]+\/stacky-dash\/\2/i,'$1$2https://raw.esm.sh/gh/bubbls/youtube-playables@main/stacky-dash/$2');
    html=html.replace(/(<script\b[^>]*\bsrc\s*=\s*)(["'])unarchiver\.min\.js\2([^>]*)>/i,'$1$2https://raw.esm.sh/gh/bubbls/youtube-playables@main/tall-man-run/unarchiver2.min.js$2$3>');
  }
  if(gameFile==='20a.html')html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/bubbls\/youtube-playables@[^/]+\/tall-man-run\/\2/i,'$1$2https://raw.esm.sh/gh/bubbls/youtube-playables@main/tall-man-run/$2');
  if(gameFile==='216-f.html')html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/thats-not-my-neighbor\/\2/i,'$1$2https://raw.esm.sh/gh/giorgirick2-gif/game-webports-onawebsite@main/thats-not-my-neighbor/$2');
  if(sourceUrl.indexOf('/wnasmile/LAMAR@main/wordle/index.html')!==-1){html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/js\/main\.js\1)[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/navigator\.serviceWorker\.register\(\s*(["'])sw\.js\1\s*\)\s*;?/gi,'void 0;')}
  if(sourceUrl.indexOf('/bubbls/UGS-Assets@main/FNAW-main/index.html')!==-1){var fnawBase='https://raw.esm.sh/gh/bubbls/ugs-assets@main/FNAW-main/';html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/FNAW\/runtime\.js\1)[^>]*>\s*<\/script\s*>/gi,'');if(/<base\b[^>]*>/i.test(html))html=html.replace(/<base\b[^>]*>/i,'<base href="'+fnawBase+'">');else html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<base href="'+fnawBase+'">'})}
  if(sourceUrl.indexOf('/wnasmile/LAMAR@main/drift-boss/index.html')!==-1){html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])\/media\/graphics\/misc\/favicon\.ico\1)[^>]*>\s*/gi,'');html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\s*\1)[^>]*>\s*<\/script\s*>/gi,'')}
  if(sourceUrl.indexOf('/wnasmile/LAMAR@main/backrooms/index.html')!==-1)html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/js\/main\.js\1)[^>]*>\s*<\/script\s*>/gi,'');
  if(sourceUrl.indexOf('/gn-math/html@main/116.html')!==-1){html=html.replace(/<base\b[^>]*>/i,'<base href="https://raw.esm.sh/gh/freebuisness/assets@main/116/">');html=html.replace(/\bbike\.loader\.js\b/g,'bike1.loader.js')}
  if(sourceUrl.indexOf('/web-ports/hollow-knight@main/index.html')!==-1)html=html.replace(/<base\b[^>]*>/i,'<base href="https://raw.esm.sh/gh/web-ports/hollow-knight@main/">');
  if(sourceUrl.indexOf('/games/dadish3d/index.html')!==-1)html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/?assets\/js\/LoadData\.js\1)[^>]*>\s*<\/script\s*>/gi,'');
  if(sourceUrl.indexOf('/games/daily-dadish/index.html')!==-1){html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/?assets\/js\/LoadData\.js\1)[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])gamebridge\.js\1)[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])\.\/favicon\.png\1)[^>]*>\s*/gi,'')}
  if(sourceUrl.indexOf('/tty67hlt6jf6/j@main/index.html')!==-1){
    var journeyRaw='https://raw.esm.sh/gh/tty67hlt6jf6/j@main/',journeyShim='<script id="gmes-journey-downhill-cdn-fix">(function(){var originalOpen=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var args=Array.prototype.slice.call(arguments);if(typeof args[1]==="string"){try{var assetUrl=new URL(args[1],document.baseURI);if(assetUrl.hostname==="cdn.jsdelivr.net"&&assetUrl.pathname.indexOf("/gh/tty67hlt6jf6/j@main/")===0){assetUrl.hostname="raw.esm.sh";args[1]=assetUrl.href}}catch(error){}}return originalOpen.apply(this,args)}})();<\/script>';
    html=html.replaceAll('https://cdn.jsdelivr.net/gh/namefr6/looooooooooooooool@main/',journeyRaw);
    var journeyBoot=(html.match(/<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script\s*>/gi)||[]).find(function(script){return /UnityLoader\.instantiate\s*\(\s*(["'])gameContainer\1/.test(script)});
    if(journeyBoot&&/<\/body\s*>/i.test(html)){html=html.replace(journeyBoot,'');html=html.replace(/<\/body\s*>/i,journeyBoot+'</body>')}
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+journeyShim})
  }
  if(sourceUrl.indexOf('/waycrosspublicmedia/whatver@f7553d1/spongebob-thekahrahtaysquid/')!==-1){var spongeBase='https://raw.esm.sh/gh/waycrosspublicmedia/whatver@f7553d1/spongebob-thekahrahtaysquid/',spongeRuffle='<script src="https://raw.esm.sh/gh/u-cvlassrom-y/google@main/ruffle.js"><\/script><script id="gmes-sponge-ruffle-bridge">('+standaloneRuffleSwfobject.toString()+')();<\/script>';html=html.replace(/<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*_scripts\/swfobject\.js\1[^>]*>\s*<\/script\s*>/i,'');html=html.replaceAll('https://chicken.royalredeemerlutheranschool.org/whatver/spongebob-thekahrahtaysquid/',spongeBase);html=html.replace(/<script\b[^>]*\bsrc\s*=\s*(["'])\/privacy\.js\1[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/<link\b[^>]*\bhref\s*=\s*(["'])\/privacy\.css\1[^>]*>\s*/gi,'');html=html.replace(/<head\b[^>]*>/i,function(head){return head+spongeRuffle})}
  if(gameFile==='125.html')html=html.replace(/<script>\s*(YaGames\.init\(\)\.then\s*\()/i,'<script>window.YaGames=window.YaGames||{init:function(){return Promise.resolve({getPlayer:function(){return Promise.resolve({})}})}};$1');
  if(['338.html','339.html','431.html','439.html'].includes(gameFile)){var platformBridge='<script id="gmes-platform-bridge">(function(){var gadgets=window.gadgets=window.gadgets||{};gadgets.util=gadgets.util||{};gadgets.util.runOnLoadHandlers=gadgets.util.runOnLoadHandlers||function(){};gadgets.util.getUrlParameters=gadgets.util.getUrlParameters||function(){var result={};new URLSearchParams(location.search).forEach(function(value,key){result[key]=value});return result};gadgets.rpc=gadgets.rpc||{};gadgets.rpc.setRelayUrl=gadgets.rpc.setRelayUrl||function(){};var google=window.google=window.google||{};google.csi=google.csi||{};google.csi.tickDl=google.csi.tickDl||function(){};})();<\/script>',gadgetUse=html.search(/(?:\bgadgets\.|\bwindow\s*\.\s*google\s*\.\s*csi\s*\.)/i);if(gadgetUse>=0){var scriptStart=html.lastIndexOf('<script',gadgetUse);if(scriptStart>=0)html=html.slice(0,scriptStart)+platformBridge+html.slice(scriptStart);else html=platformBridge+html}}
  if(gameFile==='index2.html'&&sourceUrl.indexOf('/ParrrotVR/ultrapoolwebport@main/')!==-1)html=html.replace(/<script\b[^>]*\bsrc\s*=\s*(["'])coi-serviceworker\.js\1[^>]*>\s*<\/script\s*>/i,'');
  if(gameFile==='255.html'){var firstDocumentEnd=/<\/html\s*>/i.exec(html);if(firstDocumentEnd&&/<html\b/i.test(html.slice(firstDocumentEnd.index+firstDocumentEnd[0].length)))html=html.slice(0,firstDocumentEnd.index+firstDocumentEnd[0].length)}
  if(gameFile==='303.html')html=html.replace(/colorsD\r?\n\s*ata\b/g,'colorsData');
  if(['209-f.html','270-f.html','271-f.html','280.html','361.html'].includes(gameFile))html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/js\/main\.js\1)[^>]*>\s*<\/script\s*>/gi,'');
  if(gameFile==='280.html'){
    var paperyProgressShim=String.raw`<script id="gmes-papery-progress-path-fix">(function(){var descriptor=Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype,"responseURL");if(!descriptor||!descriptor.get||!descriptor.configurable)return;Object.defineProperty(XMLHttpRequest.prototype,"responseURL",{configurable:true,enumerable:descriptor.enumerable,get:function(){var value=descriptor.get.call(this);return typeof value==="string"?value.replace(/\/papery-planes\/unity\//i,"/papery-planes/Build/"):value}})})();</script>`;
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+paperyProgressShim});
    var paperyLoaderShim=String.raw`<script id="gmes-papery-master-loader-fix">(function(){var loaderUrl=new URL("master-loader.js",document.baseURI).href;fetch(loaderUrl).then(function(response){if(!response.ok)throw new Error("Loader request failed ("+response.status+")");return response.text()}).then(function(code){code=code.replace(/;\s*poki-sdk-core\.js\s*$/, "");var loaderAppend=/i\.src\s*=\s*root\s*\+\s*loader,\s*document\.body\.appendChild\(i\)/;if(!loaderAppend.test(code))throw new Error("Unity loader bootstrap pattern not found");code=code.replace(loaderAppend,'i.addEventListener("load",function(){if(document.readyState==="complete"&&typeof window.onload==="function")window.onload.call(window,new Event("load"))}),i.src=root+loader,document.body.appendChild(i)');(0,eval)(code)}).catch(function(error){console.error("[Papery Planes]",error)})})();</script>`;
    html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])master-loader\.js\1)[^>]*>\s*<\/script\s*>/i,paperyLoaderShim);
  }
  if(gameFile==='473.html')html=html.replace(/(<ul\b(?=[^>]*\bid\s*=\s*(["'])items\2)[^>]*>)[\s\S]*?(<\/ul\s*>)/i,'$1<li id="it" class="item hide"><span class="ilvl"><span class="_ilvl">x</span>%4</span><h1 class="ititle">%1</h1><span class="idesc">%2</span><div class="cost"><span class="spacebar"></span><span class="icost">%3</span></div></li>$3');
  if(gameFile==='783.html')html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/js\/all\.min\.js\1)[^>]*>\s*<\/script\s*>/i,'');
  if(gameFile==='813-f3.html')html=html.replace(/<img\b(?=[^>]*\bid\s*=\s*["']QR(?:2)?Code["'])[^>]*>\s*(?:<\/img\s*>)?/gi,'');
  if(gameFile==='544.html')html=html.replace(/new\s+URL\(\s*(["'])\.\1\s*,\s*location\s*\)/g,'new URL(".", document.baseURI)');
  if(gameFile==='806.html'){
    html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)([\"'])https:\/\/cdn\.jsdelivr\.net\/gh\/web-ports\/slendytubbies@latest\/2\/\2/i,'$1$2https://raw.esm.sh/gh/web-ports/slendytubbies@main/2/$2');
    html=html.replace(/<script>\s*var\s+gameInstance\s*=\s*UnityLoader\.instantiate\(\s*([\"'])gameContainer\1\s*,\s*([\"'])Build\/Build\.json\2\s*\)\s*;\s*<\/script>/i,'');
  }
  if(/\/web-ports\/slendytubbies@[^/]+\/(?:1|2d)\/index\.html(?:[?#]|$)/i.test(String(sourceUrl||''))){
    html=html.replace(/const\s+cache\s*=\s*await\s+caches\.open\((['\"])(sl1|st2d)-cache\1\);/i,'let cache;try{cache=await caches.open("$2-cache")}catch(cacheError){cache={match:async function(){return null},put:async function(){}}}');
    html=html.replace(/const\s+cachedResponse\s*=\s*await\s+cache\.match\(cacheKey\);/g,'const cachedResponse=await cache.match(cacheKey).catch(function(){return null});');
    html=html.replace(/await\s+cache\.put\(cacheKey,\s*response\);/g,'try{await cache.put(cacheKey,response)}catch(cacheError){console.warn("[Games] Slendytubbies cache write skipped",cacheError)}');
  }
  html=html.replace(new RegExp('https://cdn[.]jsdelivr[.]net/npm/@ruffle-rs/ruffle@[^/]+/ruffle([.]min)?[.]js','gi'),'https://raw.esm.sh/gh/u-cvlassrom-y/google@main/ruffle.js');
  html=html.replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/u-cvlassrom-y\/google@main\/ruffle\.js/gi,'https://raw.esm.sh/gh/u-cvlassrom-y/google@main/ruffle.js');
  if(/u-cvlassrom-y\/google@main\/ruffle\.js/i.test(html)){
    var useModernRuffle=/^(?:218|219|22\d|23[01])\.html$/.test(gameFile)||gameFile==='845-f.html',rufflePath=useModernRuffle?'https://unpkg.com/@ruffle-rs/ruffle@0.6.0/':'https://raw.esm.sh/gh/u-cvlassrom-y/google@main/',ruffleOptions={publicPath:rufflePath,autoplay:'on',unmuteOverlay:'hidden'};
    if(useModernRuffle)html=html.replaceAll('https://raw.esm.sh/gh/u-cvlassrom-y/google@main/ruffle.js',rufflePath+'ruffle.js');
    if(gameFile==='232.html')ruffleOptions.base='https://raw.esm.sh/gh/pzwboy/pvz-flash-2009@ad4507c/';
    if(['269-f.html','270-f.html','271-f.html'].includes(gameFile)){
      var badIceDir={'269-f.html':'bad-ice-cream','270-f.html':'bad-ice-cream-2','271-f.html':'bad-ice-cream-3'}[gameFile],badIceLanguageUrl=rewriteHostedGameUrl('https://cdn.jsdelivr.net/gh/wnasmile/LAMAR@main/'+badIceDir+'/lng.txt'),badIceLanguageFallback=new URL('/gmes/compat/bad-ice-cream-lng.txt',location.href).href;
      ruffleOptions.urlRewriteRules=[[badIceLanguageUrl,badIceLanguageFallback]];
    }
    var ruffleConfig='<script id="gmes-ruffle-public-path">window.RufflePlayer=window.RufflePlayer||{};window.RufflePlayer.config=Object.assign({},window.RufflePlayer.config||{},'+JSON.stringify(ruffleOptions)+');';
    if(/^(?:218|219|22\d|23[01])\.html$/.test(gameFile)){var papaAdFeedFallback=new URL('/gmes/compat/papas-bakeria-no-ads.xml',location.href).href;ruffleConfig+='window.RufflePlayer.config.urlRewriteRules=[[new RegExp("^https?://www[.]fliplineads[.]com/serve/(?:data|pdata)/papas[^/]*[.]xml(?:[?#].*)?$","i"),'+JSON.stringify(papaAdFeedFallback)+']];'}
    ruffleConfig+='<\/script>';
    var ruffleScriptPattern=useModernRuffle?/<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*unpkg\.com\/@ruffle-rs\/ruffle@0\.6\.0\/ruffle\.js[^"']*\1[^>]*>/i:/<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*u-cvlassrom-y\/google@main\/ruffle\.js[^"']*\1[^>]*>/i;
    html=html.replace(ruffleScriptPattern,function(tag){return ruffleConfig+tag});
  }
  if(gameFile==='113.html')html=html.replace(new RegExp('<link(?=[^>]*icon180[.]png)[^>]*>','gi'),'');
  if(gameFile==='91.html')html=html.replace(new RegExp('<link(?=[^>]*TemplateData/favicon[.]ico)[^>]*>','gi'),'');
  html=html.replace(/<link\b(?=[^>]*href\s*=\s*(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/AndreajnRcm4\/b398dl2h74v@[^/]+\/style\.css\1)[^>]*>\s*/gi,'');
  if(gameFile==='94.html')html=html.replaceAll('https://cdn.jsdelivr.net/gh/tty67hlt6jf6/j@main/','https://raw.esm.sh/gh/tty67hlt6jf6/j@main/');
  if(gameFile==='181-f.html')html=html.replaceAll('https://cdn.jsdelivr.net/Theprocat27/Eaglercraft_1.8.8@main/','https://raw.esm.sh/gh/Theprocat27/Eaglercraft_1.8.8@main/');
  if(gameFile==='86.html'){html=html.replace(/\bdocument\s*\.\s*domain\s*=\s*(["'])4399\.com\1/gi,'void 0');html=html.replace(/\bsdk\s*\.\s*showBanner\s*\(\s*\)\s*;?/gi,'void 0')}
  if(gameFile==='93.html')html=html.replace(/\bsdk\s*\.\s*showBanner\s*\(\s*\)\s*;?/gi,'void 0');
  if(gameFile==='786.html'){var volleySdkShim='<script id="gmes-volley-random-sdk">window.sdk=window.sdk||new Proxy({}, {get:function(target,key){if(key==="then")return void 0;if(!(key in target))target[key]=function(){return Promise.resolve()};return target[key]}});<\/script>';if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+volleySdkShim});else html=volleySdkShim+html;html=html.replace(/\bsdk\s*\.\s*showBanner\s*\(\s*\)\s*;?/gi,'void 0')}
  if(gameFile==='34-fixed.html'||gameFile==='34.html'){html=html.replace(/((?:src|href)\s*=\s*['"])(?:\.\/)?html5game\/splash\.png(['"])/i,'$1https://raw.esm.sh/gh/bubbls/ugs-assets@1523e1e73e0b1c006b7e17639135d68b79f6e4d8/retro%20bowl/html5game/splash.png$2')}
  if(gameFile==='316.html'){html=html.replace(/<iframe\b(?=[^>]*src\s*=\s*['"]http:\/\/chrome\.angrybirds\.com\/AppCacheUninstaller\.jsp\?path=[^'"]*appcache\.nocache\.manifest['"])[^>]*>\s*<\/iframe\s*>/gi,'');var angryBirdLogShim='<script id="gmes-angrybirds-gwt-log">(function(){var originalOpen=XMLHttpRequest.prototype.open,originalSend=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(method,url){var target;try{target=new URL(url,document.baseURI)}catch(error){}if(target&&target.hostname==="raw.esm.sh"&&target.pathname==="/gwt-log"){this.__gmesGwtLog=true;return originalOpen.call(this,"GET","data:text/plain,",true)}return originalOpen.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){if(!this.__gmesGwtLog)return originalSend.apply(this,arguments);var request=this;["readyState","status","statusText","response","responseText"].forEach(function(name,index){var value=[4,204,"No Content","",""][index];try{Object.defineProperty(request,name,{configurable:true,get:function(){return value}})}catch(error){}});setTimeout(function(){request.dispatchEvent(new Event("readystatechange"));request.dispatchEvent(new Event("load"));request.dispatchEvent(new Event("loadend"))},0)};})();<\/script>';html=html.replace(/<head\b[^>]*>/i,function(head){return head+angryBirdLogShim})}
  if(gameFile==='627-f.html'){
    var tagBase='https://raw.esm.sh/gh/bubbls/ugs-assets@main/tag/';
    html=html.replace(/<base\b[^>]*>/i,'<base href="'+tagBase+'">');
    html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])[^"']*(?:appmanifest\.json|icons\/icon-(?:128|256|512)\.png)\1)[^>]*>\s*/gi,'');
  }
  if(['212-f2.html','213-f2.html','214-fi2.html'].includes(gameFile)){
    var mobileShim='<script id="gmes-mobile-detection">window.jQuery=window.jQuery||function(){};window.jQuery.browser=window.jQuery.browser||{};window.jQuery.browser.mobile=/(?:Android|iPhone|iPad|iPod|IEMobile|Opera Mini)/i.test(navigator.userAgent||"");<\/script>';
    html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])[^"']*detectmobilebrowser\.js(?:\?[^"']*)?\1)[^>]*>\s*<\/script\s*>/i,mobileShim);
  }
  if(gameFile==='537.html')html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])[^"']*(?:appmanifest\.json|icons\/icon-(?:128|256)\.png)\1)[^>]*>\s*/gi,'');
  if(gameFile==='501.html')html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])TemplateData\/(?:favicon\.ico|style\.css)\1)[^>]*>\s*/gi,'');
  if(gameFile==='294.html')html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*["']?(?:\.\/)?cordova\.js["']?)[^>]*>\s*<\/script\s*>/i,'');
  if((gameFile==='66.html'||String(game&&game.id)==='66')&&html.indexOf('https://cdn.jsdelivr.net/gh/bubbls/ruffle@1520d90d7b2994737acd8f7a633d018f63c22ca7/main.js')!==-1){html=html.replace('https://cdn.jsdelivr.net/gh/bubbls/ruffle@1520d90d7b2994737acd8f7a633d018f63c22ca7/main.js','https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/scripts/main.js').replace(/<head\b[^>]*>/i,function(head){return head+'<base href="https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/">'});var basketSdkProbe='<script id="gmes-basket-random-sdk-probe">(function(){var fetcher=window.fetch;if(!fetcher)return;window.fetch=function(input,options){var url="";try{url=typeof input==="string"?new URL(input,document.baseURI).href:input&&input.url||""}catch(error){}if(url==="https://64345986-62434566.preview.editmysite.com/uploads/9/9/0/8/139890129/custom_themes/104868751615748392/files/")return Promise.resolve(new Response(null,{status:204,headers:{"Content-Type":"text/plain"}}));return fetcher.call(this,input,options)}})();<\/script>';html=html.replace(/<head\b[^>]*>/i,function(head){return head+basketSdkProbe})}
  if(gameFile==='3-f.html'){
    var ovo3Assets='https://raw.esm.sh/gh/genizy/ovo-3-dimension@main/';
    html=html.replace(/https:\/\/(?:cdn\.jsdelivr\.net|raw\.esm\.sh)\/gh\/genizy\/ovo-3-dimension@[^/]+\/offlineClient[.]js/gi,ovo3Assets+'offlineClient.js');
    html=html.replace(/<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*\/c2runtime\.js(?:\?[^"']*)?\1[^>]*>\s*<\/script\s*>/i,function(tag){return tag+'<script id="gmes-ovo3-cdn-fix">window.CDN_LINK='+JSON.stringify(ovo3Assets)+';<\/script>'});
    html=html.replace(/window\.C2_RegisterSW\s*=\s*function C2_RegisterSW\(\)\s*\{[\s\S]*?\n\s*\};/i,'window.C2_RegisterSW=function(){};');
  }
  if(gameFile==='3-f.html')html=html.replace(/<link\b(?=[^>]*\bhref\s*=\s*(["'])[^"']*appmanifest\.json\1)[^>]*>\s*/gi,'');
  if(gameFile==='47-f.html'){
    html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])[^"']*imasdk\.googleapis\.com\/[^"']*\1)[^>]*>\s*<\/script\s*>/gi,'');
    var vexAddScript=standaloneVex3AddScript.toString().replace('standaloneVex3AddScript','addScript');
    html=html.replace(/function addScript\(src, buster, callback\)\s*\{\s*var s = document\.createElement\('script'\);[\s\S]*?document\.body\.appendChild\(s\);\s*\}/,function(){return vexAddScript});
  }
  var ruffleSwfSources={
    '71.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/bloonstd.swf',
    '73.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/bloonstd3.swf',
    '103.html':'https://raw.esm.sh/gh/vjspranav/FlashGames@c4afbfe9dd12f23ef93e19d7f3d298105448f349/games/The%20World%27s%20Hardest%20Game.swf',
    '104.html':'https://raw.esm.sh/gh/vjspranav/FlashGames@c4afbfe9dd12f23ef93e19d7f3d298105448f349/games/The%20World%27s%20Hardest%20Game%203.swf',
    '107.html':'https://raw.esm.sh/gh/HAHAHAHAHsussy/games@6609df4/There%20Is%20Only%20One%20Level%202.swf',
    '218.html':'https://raw.esm.sh/gh/JoshMerlino/shsg-pfile@82bf749f1807f294a619dc5c7b686bcdbdc35540/games/papas-bakeria.swf',
    '219.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papasburgeria.swf',
    '220.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papascheeseria_102.swf',
    '221.html':'https://raw.esm.sh/gh/ubg89/PapasCupcakeria@47b6d7b/8Yw2cUe3RMq8mx.swf',
    '222.html':'https://raw.esm.sh/gh/bcat1023/webprx@b2f2d5d966ed6d99734ea61c5a6a15c83140a93c/ffiles/p/d/papasdonuteria.swf',
    '223.html':'https://raw.esm.sh/gh/LoloNiz/Freezeria@9a00da26caa0977a3c0d068015611aa87eea5b35/papa_s_freezeria.swf',
    '224.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papashotdoggeria.swf',
    '225.html':'https://raw.esm.sh/gh/SJRNoodles/Flash-Game-Archive@eaab9d2/Papas%20Pancakeria.swf',
    '226.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papaspastaria.swf',
    '227.html':'https://raw.esm.sh/gh/LoloNiz/Pizzeria@25bdd5a9a06bf15786d3299b5a8f29555ca21491/papaspizzeria_v2.swf',
    '228.html':'https://raw.esm.sh/gh/HamsterThatCommitsStuff/SWF-Archive@505e086/papasscooperia_v102.swf',
    '229.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papassushiria.swf',
    '230.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papastacomia.swf',
    '231.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/papaswingeria.swf',
    '232.html':'https://raw.esm.sh/gh/pzwboy/pvz-flash-2009@ad4507c/pvz_9_15.swf',
    '234.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/ducklife1.swf',
    '235.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/ducklife2.swf',
    '236.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/ducklife3.swf',
    '237.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/ducklife4.swf',
    '287.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddleschool.swf',
    '288.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddleschool2.swf',
    '289.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddleschool3.swf',
    '290.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddleschool4.swf',
    '291.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddleschool5.swf',
    '292.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddletransfer.swf',
    '293.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/riddletransfer2.swf',
    '314.html':'https://raw.esm.sh/gh/selenite-cc/flasharchive@187e810/Super%20Mario%2063.swf',
    '333.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/FPAWorld1.swf',
    '341.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/learntofly2.swf',
    '344.html':'https://raw.esm.sh/gh/maxplayzreal/Flash-Games-SWF@1973bdd/raftwars.swf'
  };
  if(ruffleSwfSources[gameFile]){
    var ruffleSwfSource=ruffleSwfSources[gameFile];
    html=html.replace(/((?:src|value)\s*=\s*")([^"]*\.swf[^"]*)(")/gi,function(match,prefix,source,suffix){return prefix+ruffleSwfSource+suffix});
    html=html.replace(/((?:src|value)\s*=\s*')([^']*\.swf[^']*)(')/gi,function(match,prefix,source,suffix){return prefix+ruffleSwfSource+suffix});
  }
  if(String(game&&game.id)==='5'||gameFile==='5-f.html'||gameFile==='5-fix2.html'){
    var iceDodoBase='https://raw.esm.sh/gh/bubblfan/ice-dodo@b950830c255518c930fbc2a0bd3182e7d4cc920c/',iceDodoMapBase=iceDodoBase+'maps/';
    html=html.replace(/(<base\b[^>]*\bhref\s*=\s*)(["'])https:\/\/cdn\.jsdelivr\.net\/gh\/bubblfan\/ice-dodo\/\2/i,'$1$2'+iceDodoBase+'$2');
    html=html.replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/bubblfan\/ice-dodo@[^/]+\//gi,iceDodoBase);
    html=html.replace('https://cdn.jsdelivr.net/gh/bubblfan/ice-dodo/maps/tut1.js',iceDodoMapBase+'tut1.js');
    var iceDodoLoaderPatch='<script id="gmes-ice-dodo-loader-fix">(function(){var base='+JSON.stringify(iceDodoMapBase)+',loader=window.loader,original=loader&&loader.loadScript;if(!original)return;loader.loadScript=function(url,callback){url=String(url||"");var clean=url.split("?")[0].split("#")[0],marker=clean.lastIndexOf("maps/"),mapName=marker>=0?clean.slice(marker+5):"";if(marker>=0&&mapName.indexOf("/")<0&&mapName.slice(-3).toLowerCase()===".js")url=base+mapName;else if(url.indexOf("http://")!==0&&url.indexOf("https://")!==0){while(url.charAt(0)==="/")url=url.slice(1);url=base+url}return original.call(this,url,callback)}})();<\/script>';
    html=html.replace(/<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*\/js\/loader\.js(?:\?[^"']*)?\1[^>]*>\s*<\/script\s*>/i,function(tag){return tag+iceDodoLoaderPatch});
    html=html.replace(/<head\b[^>]*>/i,function(head){return head+'<script id="gmes-ice-dodo-news-shim">window.news=window.news||{};window.news.init=window.news.init||function(){};window.ads=window.ads||{init:function(){return Promise.resolve()},refresh:function(){},death:function(){},preroll:function(){}};<\/script>'});
  }
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,function(script){
    if(String(game&&game.id)==='4'&&/\bdebugger\s*;\s*b\s*\(\s*\)/i.test(script)&&/setTimeout\s*\(\s*a\s*,\s*5e3\s*\)/i.test(script))return '';
    if(/\bplayer\.load\s*\(\s*(["'])\$1\1\s*\)/i.test(script))return '';
    if(/poki-master-loader\.js/i.test(script)&&/\bsrc\s*=/i.test(script)){
      if(String(game&&game.id)==='4')return '<script>document.xURL=document.URL||location.href;('+standalonePokiSdk.toString()+')();('+standaloneGladihoppersUnityBridge.toString()+')();</script><div id="gameContainer"></div><script id="gmes-gladihoppers-unity-loader" src="https://raw.esm.sh/gh/genizy/gh/patch/js/UnityLoader.2019.2.js"></script><script id="gmes-gladihoppers-unity-start">window.unityInstance=UnityLoader.instantiate("gameContainer",window.config.unityWebglBuildUrl);</script>';
      return '<script>('+standalonePokiSdk.toString()+')();</script>';
    }
    if(/poki-sdk(?:-core-v[\d.]+)?\.js/i.test(script)&&/\bsrc\s*=/i.test(script))return '<script>('+standalonePokiSdk.toString()+')();<\/script>';
    if((String(game&&game.id)==='5'||gameFile==='5-f.html'||gameFile==='5-fix2.html')&&/\bsrc\s*=\s*["'][^"']*\/js\/(?:ads|news)\.js(?:\?[^"']*)?["']/i.test(script))return '';
    if(script.indexOf('bubbls/youtube-playables@')!==-1&&/\/ytgame\.js/.test(script))return '<script>('+standalonePlayables.toString()+')('+JSON.stringify(gameFile)+');<\/script>';
    if(gameFile==='1-fde.html'&&/\bsrc\s*=\s*["'][^"']*unlockalllevels\.js["']/i.test(script))return '';
    if(script.indexOf('ykJYJgqRQvLQ')!==-1&&script.indexOf('UravPbGESYjDUNqxKcf')!==-1)return '';
    var externalScript=script.match(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
    if(externalScript){
      if(/^(?:(?:https?:)?\/\/)?(?:cdn\.jsdelivr\.net|rawcdn\.githack\.com)\/js\/(?:main|all|lib)\.js(?:[?#]|$)/i.test(externalScript[1]))return '';
      try{if(/^https:\/\/(?:cdn\.jsdelivr\.net|rawcdn\.githack\.com)\/js\/(?:main|all|lib)\.js(?:[?#]|$)/i.test(new URL(externalScript[1],resourceBaseUrl).href))return ''}catch(error){}
    }
    if((externalScript&&(isGameAdRequest(externalScript[1],resourceBaseUrl)||/static\.cloudflareinsights\.com\//i.test(externalScript[1])))||/\badsbygoogle\s*=/.test(script))return '';
    if(/\bsrc\s*=\s*["'](?:[^"']*\/)?register-?sw\.js(?:\?[^"']*)?["']/i.test(script))return '';
    if(gameFile==='6-f.html')script=script.replace(/window\.addEventListener\("load", function \(\) \{\s*if \("serviceWorker" in navigator\) \{\s*navigator\.serviceWorker\.register\("[^"]*"\);\s*\}\s*\}\);/g,'');
    return script.replace(/\bstreamingAssetsUrl\s*:\s*(["'])([^"'\r\n]*)\1/g,function(all,quote,path){return 'streamingAssetsUrl: new URL('+quote+path+quote+',document.baseURI).href'});
  }).replace(/(?<![\w/:])(?:https?:)?\/\/(?:cdn\.jsdelivr\.net|gcore\.jsdelivr\.net|bbcdn\.githack\.com|rawcdn\.githack\.com|raw\.githack\.com|raw\.githubusercontent\.com)\/[^\s\"'<>`)]+/gi,rewriteHostedGameUrl);
}
function lockGameMetadata(){
  var brand='somestuffv2',entries=[['name','description'],['name','application-name'],['name','apple-mobile-web-app-title'],['name','twitter:title'],['name','twitter:description'],['property','og:title'],['property','og:description'],['property','og:site_name'],['itemprop','name'],['itemprop','description']];
  function sync(){
    var head=document.head;if(!head)return;
    var title=head.querySelector('title');if(!title){title=document.createElement('title');head.appendChild(title)}
    if(title.textContent!==brand)title.textContent=brand;
    entries.forEach(function(entry){
      var nodes=head.querySelectorAll('meta['+entry[0]+'="'+entry[1]+'"]');
      if(!nodes.length){var meta=document.createElement('meta');meta.setAttribute(entry[0],entry[1]);meta.setAttribute('content',brand);head.appendChild(meta);return}
      Array.prototype.forEach.call(nodes,function(meta,index){if(index)meta.remove();else if(meta.getAttribute('content')!==brand)meta.setAttribute('content',brand)});
    });
  }
  sync();
  if(window.MutationObserver&&document.head)new MutationObserver(sync).observe(document.head,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['content']});
}
function normalizeGameMetadata(html){
  var brand='somestuffv2',managed={name:['description','application-name','apple-mobile-web-app-title','twitter:title','twitter:description'],property:['og:title','og:description','og:site_name'],itemprop:['name','description']};
  html=String(html).replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,'');
  html=html.replace(/<meta\b[^>]*>/gi,function(tag){var match=tag.match(/\b(name|property|itemprop)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);if(!match)return tag;var keys=managed[match[1].toLowerCase()]||[],key=(match[2]||match[3]||match[4]||'').toLowerCase();return keys.indexOf(key)!==-1?'':tag});
  var tags='<title>'+brand+'</title><meta name="description" content="'+brand+'"><meta name="application-name" content="'+brand+'"><meta name="apple-mobile-web-app-title" content="'+brand+'"><meta name="twitter:title" content="'+brand+'"><meta name="twitter:description" content="'+brand+'"><meta property="og:title" content="'+brand+'"><meta property="og:description" content="'+brand+'"><meta property="og:site_name" content="'+brand+'"><meta itemprop="name" content="'+brand+'"><meta itemprop="description" content="'+brand+'">';
  var script='<script id="gmes-page-metadata-lock">('+lockGameMetadata.toString()+')();<\/script>',branding=tags+script;
  if(/<head\b[^>]*>/i.test(html))return html.replace(/<head\b[^>]*>/i,function(head){return head+branding});
  if(/<html\b[^>]*>/i.test(html))return html.replace(/<html\b[^>]*>/i,function(root){return root+'<head>'+branding+'</head>'});
  return '<!doctype html><html><head>'+branding+'</head><body>'+html+'</body></html>';
}
function rewriteMotoX3m3CorsShim(html,sourceUrl){
  html=String(html);
  var isMirror=/^https:\/\/raw\.esm\.sh\/gh\/ubg42\/MotoX3M3@[^/]+\/index\.html(?:[?#]|$)/i.test(String(sourceUrl||''));
  var targetScript=isMirror
    ?/<script\b(?=[^>]*\bsrc\s*=\s*(["'])[^"']*dist\/bundle\.js(?:\?[^"']*)?\1)[^>]*>/i
    :/<script\b(?=[^>]*\bsrc\s*=\s*(["'])[^"']*motox3m3\.min\.js(?:\?[^"']*)?\1)[^>]*>/i;
  if(!targetScript.test(html)||/id=["']gmes-moto3-cors-shim["']/i.test(html))return html;
  var shim='<script id="gmes-moto3-cors-shim">(function(pageUrl){try{if(/^about:/i.test(document.URL))Object.defineProperty(document,"URL",{configurable:true,get:function(){return pageUrl}})}catch(error){}if(!window.HTMLImageElement)return;var prepare=function(image,value){try{var url=new URL(value,document.baseURI);if(/^https?:$/.test(url.protocol)&&url.origin!==location.origin)image.crossOrigin="anonymous"}catch(error){}};var descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");if(descriptor&&descriptor.set)Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:descriptor.configurable,enumerable:descriptor.enumerable,get:descriptor.get,set:function(value){prepare(this,value);return descriptor.set.call(this,value)}});var originalSetAttribute=Element.prototype.setAttribute;Element.prototype.setAttribute=function(name,value){if(this instanceof HTMLImageElement&&String(name).toLowerCase()==="src")prepare(this,value);return originalSetAttribute.call(this,name,value)}})('+JSON.stringify(sourceUrl)+');<\/script>';
  return html.replace(targetScript,function(tag){return shim+tag});
}
function installNijikaConstructWorkerFix(assetBase){
  var Original=window.Worker;
  if(typeof Original!=="function")return;
  var sourcePrefix="https://cdn.jsdelivr.net/gh/gn-math/assets@4d7213da891d70555a3b0d6e343f7c948245dbb6/447/",rawPrefix=String(assetBase||"").replace(/\/?$/,"/"),oldExpression='((url+"").replace(location.href.replace(location.href.split("/").pop(), ""), ""))',newExpression='((url+"").replace(/^https?:\\/\\/raw\\.esm\\.sh\\/gh\\/freebuisness\\/assets@[^/]+\\/447\\//i, "").replace(/^https?:\\/\\/cdn\\.jsdelivr\\.net\\/gh\\/gn-math\\/assets@[^/]+\\/447\\//i, "").replace("file:///", "").replace(/^\\/+/, "").replace(location.href.replace(location.href.split("/").pop(), ""), ""))';
  function Wrapped(url,options){
    var source;try{source=new URL(url,document.baseURI)}catch(error){}
    var directWorker=!!(source&&source.hostname==="raw.esm.sh"&&/\/447\/workermain[.]js$/i.test(source.pathname));
    var moduleBlob=!!(source&&/^blob:https?:/i.test(source.href)&&options&&options.type==="module");
    if(!directWorker&&!moduleBlob)return Reflect.construct(Original,arguments,Original);
    var token="__gmesNijikaWorkerReady"+Math.random().toString(36).slice(2),workerSource=moduleBlob?rawPrefix+"workermain.js":source.href;
    var bootstrap='var __gmesQueue=[],__gmesReady=false;self.addEventListener("message",function(event){if(!__gmesReady){__gmesQueue.push({data:event.data,ports:Array.prototype.slice.call(event.ports||[])});event.stopImmediatePropagation()}},true);var __gmesBase='+JSON.stringify(rawPrefix)+';var __gmesFetch=self.fetch.bind(self);self.fetch=function(input,init){try{if(typeof input==="string")input=new URL(input,__gmesBase).href}catch(error){}return __gmesFetch.call(self,input,init)};fetch('+JSON.stringify(workerSource)+').then(function(response){if(!response.ok)throw new Error("Worker request failed ("+response.status+")");return response.text()}).then(function(code){if(code.indexOf('+JSON.stringify(sourcePrefix)+')!==-1){code=code.split('+JSON.stringify(sourcePrefix)+').join('+JSON.stringify(rawPrefix)+');code=code.split('+JSON.stringify(oldExpression)+').join('+JSON.stringify(newExpression)+');var scriptUrl=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));return import(scriptUrl).then(function(){URL.revokeObjectURL(scriptUrl)})}return import('+JSON.stringify(workerSource)+')}).then(function(){__gmesReady=true;var signal={};signal['+JSON.stringify(token)+']=true;self.postMessage(signal);__gmesQueue.forEach(function(item){self.dispatchEvent(new MessageEvent("message",{data:item.data,ports:item.ports}))})}).catch(function(error){self.postMessage({__gmesNijikaWorkerError:String(error&&error.message||error)})})';
    var blobUrl=URL.createObjectURL(new Blob([bootstrap],{type:"text/javascript"})),args=Array.prototype.slice.call(arguments);args[0]=blobUrl;
    var worker=Reflect.construct(Original,args,Original);
    var cleanup=function(event){if(event.data&&event.data[token]){worker.removeEventListener("message",cleanup,true);URL.revokeObjectURL(blobUrl);event.stopImmediatePropagation()}else if(event.data&&event.data.__gmesNijikaWorkerError){console.error("[Nijika C3 worker]",event.data.__gmesNijikaWorkerError);worker.removeEventListener("message",cleanup,true);URL.revokeObjectURL(blobUrl);event.stopImmediatePropagation()}};
    worker.addEventListener("message",cleanup,true);worker.addEventListener("error",function(){URL.revokeObjectURL(blobUrl)},{once:true});setTimeout(function(){URL.revokeObjectURL(blobUrl)},30000);return worker;
  }
  Wrapped.prototype=Original.prototype;try{Object.setPrototypeOf(Wrapped,Original)}catch(error){}window.Worker=Wrapped;
}
function installDrawHillBlobWorkerFetchShim(baseUrl){
  var Original=window.Worker;
  if(typeof Original!=="function")return;
  function Wrapped(url,options){
    var source;
    try{source=new URL(url,document.baseURI)}catch(error){}
    if(!source||source.protocol!=="blob:"||source.origin!==(window.__gmesGameAssetOrigin||location.origin))return Reflect.construct(Original,arguments,Original);
    var token="__gmesDrawHillWorkerReady"+Math.random().toString(36).slice(2);
    var fetchShim='var __gmesBase='+JSON.stringify(baseUrl)+';var __gmesFetch=self.fetch.bind(self);self.fetch=function(input){var args=Array.prototype.slice.call(arguments,1);try{if(typeof input==="string")input=new URL(input,__gmesBase).href;else if(typeof Request!=="undefined"&&input instanceof Request){var target=new URL(input.url,__gmesBase);if(target.href!==input.url)input=new Request(target.href,input)}}catch(error){}return __gmesFetch.call(self,input,...args)};';
    var bootstrap,moduleWorker=!!(options&&options.type==="module");
    if(moduleWorker){
      bootstrap='var __gmesQueue=[],__gmesReady=false;self.addEventListener("message",function(event){if(!__gmesReady){__gmesQueue.push(event.data);event.stopImmediatePropagation()}},true);'+fetchShim+'import('+JSON.stringify(source.href)+').then(function(){__gmesReady=true;var signal={};signal['+JSON.stringify(token)+']=true;self.postMessage(signal);__gmesQueue.forEach(function(data){self.dispatchEvent(new MessageEvent("message",{data:data}))})}).catch(function(error){self.postMessage({__gmesDrawHillWorkerError:String(error&&error.message||error)})})';
    }else{
      var importShim='var __gmesImportScripts=self.importScripts.bind(self);self.importScripts=function(){__gmesImportScripts.apply(self,Array.prototype.map.call(arguments,function(value){try{return new URL(value,__gmesBase).href}catch(error){return value}}))};';
      bootstrap=fetchShim+importShim+'try{importScripts('+JSON.stringify(source.href)+');var signal={};signal['+JSON.stringify(token)+']=true;self.postMessage(signal)}catch(error){self.postMessage({__gmesDrawHillWorkerError:String(error&&error.message||error)})}';
    }
    var blobUrl=URL.createObjectURL(new Blob([bootstrap],{type:"text/javascript"})),args=Array.prototype.slice.call(arguments);
    args[0]=blobUrl;
    var worker=Reflect.construct(Original,args,Original);
    var cleanup=function(event){
      if(event.data&&event.data[token]){worker.removeEventListener("message",cleanup,true);URL.revokeObjectURL(blobUrl);event.stopImmediatePropagation()}
      else if(event.data&&event.data.__gmesDrawHillWorkerError){console.error("[Draw the Hill worker]",event.data.__gmesDrawHillWorkerError);worker.removeEventListener("message",cleanup,true);URL.revokeObjectURL(blobUrl);event.stopImmediatePropagation()}
    };
    worker.addEventListener("message",cleanup,true);
    worker.addEventListener("error",function(){URL.revokeObjectURL(blobUrl)},{once:true});
    setTimeout(function(){URL.revokeObjectURL(blobUrl)},30000);
    return worker;
  }
  Wrapped.prototype=Original.prototype;
  try{Object.setPrototypeOf(Wrapped,Original)}catch(error){}
  window.Worker=Wrapped;
}
function rewrittenGameHtml(html,sourceUrl,game){
  html=rewriteMotoX3m3CorsShim(normalizeGameMetadata(gameCompatibilityHtml(String(html),sourceUrl,game)),sourceUrl);
  if(String(game&&game.id)==='430')html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*([\"'])\/js\/main\.js(?:[?#][^\"']*)?\1)[^>]*>\s*<\/script\s*>/gi,'');
  if(String(game&&game.id)==='347'){var spiderDollStylesheetShim='<script>(function(){var proto=window.CSSStyleSheet&&CSSStyleSheet.prototype;while(proto&&!Object.getOwnPropertyDescriptor(proto,"rules"))proto=Object.getPrototypeOf(proto);var descriptor=proto&&Object.getOwnPropertyDescriptor(proto,"rules");if(!descriptor||typeof descriptor.get!=="function"||!descriptor.configurable)return;try{Object.defineProperty(proto,"rules",{configurable:true,enumerable:descriptor.enumerable,get:function(){try{return descriptor.get.call(this)}catch(error){return[]}},set:descriptor.set?function(value){return descriptor.set.call(this,value)}:undefined})}catch(error){}})();<\/script>';html=html.replace(/<head\b[^>]*>/i,function(head){return head+spiderDollStylesheetShim});html=html.replace('.then(([wasmUrl, dataUrl]) => {','.then(([dataUrl, wasmUrl]) => {');html=html.replace('dataUrl:"Build.data"','dataUrl:dataUrl');html=html.replace('codeUrl:"Build.wasm"','codeUrl:wasmUrl')}
  if(String(game&&game.id)==='117')html=html.replace(/https:\/\/(?:cdn[.]jsdelivr[.]net|raw[.]esm[.]sh)\/gh\/genizy\/cg-rip@latest\/space-waves\//gi,'https://raw.esm.sh/gh/bubblfan/cg-rip@main/space-waves/');
  if(String(game&&game.id)==='807')html=html.replace(/https:\/\/(?:cdn[.]jsdelivr[.]net|raw[.]esm[.]sh)\/gh\/web-ports\/slendytubbies@latest\/2d\//gi,'https://raw.esm.sh/gh/web-ports/slendytubbies@main/2d/');
  if(String(game&&game.id)==='842')html=html.replace(/https:\/\/(?:cdn[.]jsdelivr[.]net|raw[.]esm[.]sh)\/gh\/web-ports\/pvz@latest\//gi,'https://raw.esm.sh/gh/web-ports/pvz@main/');
  if(String(game&&game.id)==='467')html=html.replace(/https:\/\/(?:cdn[.]jsdelivr[.]net|raw[.]esm[.]sh)\/gh\/genizy\/web-port@latest\/baldi-plus\//gi,'https://raw.esm.sh/gh/genizy/web-port@main/baldi-plus/');
  var baseTag=/<base\b[^>]*>/i,baseHref=/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s">]+))/i;
  var match=html.match(baseHref),declared=match?(match[1]||match[2]||match[3]):'';
  var baseUrl=String(game&&game.id)==='0'?'https://raw.esm.sh/gh/bubbls/youtube-playables@main/bowmasters/':String(game&&game.id)==='5'?'https://raw.esm.sh/gh/bubblfan/ice-dodo@b950830c255518c930fbc2a0bd3182e7d4cc920c/':new URL('.',sourceUrl).href;
  if(String(game&&game.id)==='722'){var fused240Hash=String(html).match(/const\s+hash\s*=\s*['"]([0-9a-f]{40})['"]/i);if(fused240Hash)baseUrl='https://raw.esm.sh/gh/shayderrr/portsv4@'+fused240Hash[1]+'/fused240/'}
  if(declared){try{baseUrl=rewriteHostedGameUrl(new URL(declared,baseUrl).href)}catch(e){}}
  if(/\/gh\/bubblfan\/vex@[^/]+\//i.test(baseUrl)){html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])https:\/\/(?:raw\.esm\.sh\/main[.]min[.]js|cdn\.jsdelivr\.net\/npm\/main[.]min[.]js)(?:\?[^"']*)?\1)[^>]*>\s*<\/script\s*>/gi,'');html=html.replace(/<script\b(?=[^>]*\bsrc\s*=\s*(["'])\/main[.]min[.]js(?:\?[^"']*)?\1)[^>]*>\s*<\/script\s*>/gi,'')}
  var constructFix=/<meta[^>]+content=["'][^"']*Construct/i.test(html)?'<script id="gmes-construct-base">(function(){var Runtime;Object.defineProperty(window,"RuntimeInterface",{configurable:true,get:function(){return Runtime},set:function(value){Runtime=typeof value==="function"?new Proxy(value,{construct:function(Target,args,NewTarget){var proto=Target.prototype,folderGetter=proto&&proto.GetScriptFolder;if(typeof folderGetter==="function"&&!folderGetter.__gmesAbsoluteFolder){var fixedFolder=function(){var folder=String(folderGetter.call(this)||""),httpIndex=folder.lastIndexOf("http://"),httpsIndex=folder.lastIndexOf("https://"),absoluteIndex=Math.max(httpIndex,httpsIndex);if(absoluteIndex>0)folder=folder.slice(absoluteIndex);folder=new URL(folder,document.baseURI).href;if(folder.charAt(folder.length-1)!=="/")folder+="/";return folder};fixedFolder.__gmesAbsoluteFolder=true;Object.defineProperty(proto,"GetScriptFolder",{configurable:true,writable:true,value:fixedFolder})}var createWorker=proto&&proto.CreateWorker;if(typeof createWorker==="function"&&!createWorker.__gmesAbsoluteWorker){var fixedWorker=function(url,baseOrOptions,workerOptions){var hasExplicitBase=arguments.length>=3&&(typeof baseOrOptions==="string"||baseOrOptions instanceof URL),base=hasExplicitBase?baseOrOptions:(typeof this.GetScriptFolder==="function"?this.GetScriptFolder():document.baseURI);if(base instanceof URL)base=base.href;if(typeof base==="string"){var baseHttpIndex=base.lastIndexOf("http://"),baseHttpsIndex=base.lastIndexOf("https://"),baseAbsoluteIndex=Math.max(baseHttpIndex,baseHttpsIndex);if(baseAbsoluteIndex>0)base=base.slice(baseAbsoluteIndex);base=new URL(base,document.baseURI).href}if(hasExplicitBase)baseOrOptions=base;if(typeof url==="string"){var httpIndex=url.lastIndexOf("http://"),httpsIndex=url.lastIndexOf("https://"),absoluteIndex=Math.max(httpIndex,httpsIndex);if(absoluteIndex>0)url=url.slice(absoluteIndex);url=new URL(url,base||document.baseURI).href}if(hasExplicitBase&&workerOptions&&workerOptions.isC3MainWorker){var gameBase=new URL(".",base||document.baseURI).href,workerBootstrap=`var __gmesQueue=[],__gmesReady=false,__gmesBase=${JSON.stringify(gameBase)};var __gmesResolveUrl=function(value){try{var target=new URL(String(value),__gmesBase);if(target.hostname==="cdn.jsdelivr.net"||target.hostname==="gcore.jsdelivr.net"){target.hostname="raw.esm.sh";target.protocol="https:";if(target.pathname.indexOf("/npm/")===0)target.pathname=target.pathname.slice(4)}return target.href}catch(error){return value}};var __gmesFetch=self.fetch.bind(self);self.fetch=function(input,init){try{var original=typeof input==="string"||input instanceof URL?input:typeof Request!=="undefined"&&input instanceof Request?input.url:null;if(original!==null){var resolved=__gmesResolveUrl(original);if(typeof input==="string"||input instanceof URL)input=resolved;else if(resolved!==input.url)input=new Request(resolved,input)}}catch(error){}return __gmesFetch.call(self,input,init)};if(typeof XMLHttpRequest!=="undefined"){var __gmesXhrOpen=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url){var args=Array.prototype.slice.call(arguments);if(args.length>1)args[1]=__gmesResolveUrl(args[1]);return __gmesXhrOpen.apply(this,args)}}self.addEventListener("message",function(event){if(!__gmesReady){__gmesQueue.push({data:event.data,ports:Array.prototype.slice.call(event.ports||[])});event.stopImmediatePropagation()}},true);import(${JSON.stringify(url)}).then(function(){__gmesReady=true;__gmesQueue.forEach(function(item){self.dispatchEvent(new MessageEvent("message",{data:item.data,ports:item.ports}))})}).catch(function(error){console.error("[GMES Construct worker]",error);self.postMessage({type:"gmes-worker-error",message:String(error&&error.message||error)})})`,workerBlob=URL.createObjectURL(new Blob([workerBootstrap],{type:"text/javascript"})),worker=new Worker(workerBlob,workerOptions);setTimeout(function(){URL.revokeObjectURL(workerBlob)},30000);return worker}return hasExplicitBase?createWorker.call(this,url,baseOrOptions,workerOptions):createWorker.call(this,url,baseOrOptions)};fixedWorker.__gmesAbsoluteWorker=true;Object.defineProperty(proto,"CreateWorker",{configurable:true,writable:true,value:fixedWorker})}var options=args[0];if(options&&typeof options==="object"){if(!options.baseUrl)options.baseUrl=document.baseURI;if(!options.runtimeBaseUrl)options.runtimeBaseUrl=document.baseURI;if(typeof options.scriptFolder==="string"){var scriptFolder=options.scriptFolder,httpIndex=scriptFolder.lastIndexOf("http://"),httpsIndex=scriptFolder.lastIndexOf("https://"),absoluteIndex=Math.max(httpIndex,httpsIndex);if(absoluteIndex>0)scriptFolder=scriptFolder.slice(absoluteIndex);options.scriptFolder=new URL(scriptFolder,document.baseURI).href;if(options.scriptFolder.charAt(options.scriptFolder.length-1)!=="/")options.scriptFolder+="/"}}return Reflect.construct(Target,args,NewTarget)}}):value}})})();<\/script>':'';
  var fearHungerFontFix=fileName(sourceUrl)==='794-fixed.html'?String.raw`<script id="gmes-fear-hunger-font-fix">(function(){var prototype=CSSStyleSheet.prototype,original=prototype.insertRule;if(typeof original!=="function")return;prototype.insertRule=function(rule,index){var args=Array.prototype.slice.call(arguments);if(typeof args[0]==="string")args[0]=args[0].replace(/url\(\s*(["']?)\/fonts(?:@0[.]0[.]2)?\/mplus-1m-regular\.ttf\1\s*\)/gi,'url("https://raw.esm.sh/gh/web-ports/fear-and-hunger-2@main/fonts/mplus-1m-regular.ttf")');return original.apply(this,args)}})();</script>`:'';
  var drawHillBlobWorkerFix=String(sourceUrl||'').indexOf('/gn-math/html@main/209-f.html')!==-1?'<script id="gmes-draw-hill-blob-worker-fix">('+installDrawHillBlobWorkerFetchShim.toString()+')('+JSON.stringify(baseUrl)+');<\/script>':'';
  var nijikaWorkerFix=/\/freebuisness\/assets@[^/]+\/447\//i.test(String(baseUrl||''))?'<script id="gmes-nijika-worker-fix">('+installNijikaConstructWorkerFix.toString()+')('+JSON.stringify(baseUrl)+');<\/script>':'';
  var rigBmxImageCorsFix=/\/rigbmx2?\//i.test(String(baseUrl||''))?'<script id="gmes-rigbmx-image-cors-fix">(function(){var proto=window.HTMLImageElement&&HTMLImageElement.prototype,descriptor=proto&&Object.getOwnPropertyDescriptor(proto,"src");function prepare(image,value){try{var url=new URL(value,document.baseURI);if(/^https?:$/.test(url.protocol)&&url.origin!==location.origin)image.crossOrigin="anonymous"}catch(error){}}if(descriptor&&descriptor.set)Object.defineProperty(proto,"src",{configurable:descriptor.configurable,enumerable:descriptor.enumerable,get:descriptor.get,set:function(value){prepare(this,value);return descriptor.set.call(this,value)}});var setAttribute=Element.prototype.setAttribute;Element.prototype.setAttribute=function(name,value){if(this instanceof HTMLImageElement&&String(name).toLowerCase()==="src")prepare(this,value);return setAttribute.call(this,name,value)}})();<\/script>':'';
  var inStarsTimeImageCorsFix=String(game&&game.id)==='667'?'<script id="gmes-in-stars-time-image-cors">(function(){var proto=window.HTMLImageElement&&HTMLImageElement.prototype,descriptor=proto&&Object.getOwnPropertyDescriptor(proto,"src"),nativeSet=Element.prototype.setAttribute;function prepare(image,value){try{var url=new URL(value,document.baseURI);if(/^https?:$/.test(url.protocol)&&url.origin!==location.origin)image.crossOrigin="anonymous"}catch(error){}}if(descriptor&&descriptor.set)Object.defineProperty(proto,"src",{configurable:descriptor.configurable,enumerable:descriptor.enumerable,get:descriptor.get,set:function(value){prepare(this,value);return descriptor.set.call(this,value)}});Element.prototype.setAttribute=function(name,value){if(this instanceof HTMLImageElement&&String(name).toLowerCase()==="src")prepare(this,value);return nativeSet.call(this,name,value)}})();<\/script>':'';
  var parentExportApiShim='<script id="gmes-parent-export-api">try{var owner=window.parent;if(typeof owner.maeExportApis_!=="function")owner.maeExportApis_=function(){}}catch(error){}<\/script>';
  var tag='<base href="'+baseUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+rigBmxImageCorsFix+dynamicGameCdnBridge+inStarsTimeImageCorsFix+drawHillBlobWorkerFix+constructFix+fearHungerFontFix+nijikaWorkerFix+parentExportApiShim;
  if(baseTag.test(html))html=html.replace(baseTag,tag);
  else if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,function(head){return head+tag});
  else if(/<html\b[^>]*>/i.test(html))html=html.replace(/<html\b[^>]*>/i,function(root){return root+tag});
  else html=tag+html;
  var hideAdChrome='<style id="gmes-hide-ad-chrome">#sidebarad1,#sidebarad2,#sidebarad1 .sidebar-close,#sidebarad2 .sidebar-close,.sidebar-close{display:none!important;visibility:hidden!important;pointer-events:none!important}</style><script id="gmes-hide-ad-chrome-runtime">(function(){var selector="#sidebarad1,#sidebarad2,.sidebar-close";function lock(node){var style=node.style;if(style&&(style.getPropertyValue("display")!=="none"||style.getPropertyPriority("display")!=="important"))style.setProperty("display","none","important");if(style&&(style.getPropertyValue("visibility")!=="hidden"||style.getPropertyPriority("visibility")!=="important"))style.setProperty("visibility","hidden","important");if(style&&(style.getPropertyValue("pointer-events")!=="none"||style.getPropertyPriority("pointer-events")!=="important"))style.setProperty("pointer-events","none","important");if(node.getAttribute("aria-hidden")!=="true")node.setAttribute("aria-hidden","true")}function scan(node){if(!node||node.nodeType!==1)return;if(node.matches&&node.matches(selector))lock(node);if(node.querySelectorAll)Array.prototype.forEach.call(node.querySelectorAll(selector),lock)}var root=document.documentElement;if(root){scan(root);new MutationObserver(function(records){records.forEach(function(record){if(record.type==="attributes")scan(record.target);else Array.prototype.forEach.call(record.addedNodes,scan)})}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style","hidden"]})}})();<\/script>';
  var ruffleViewportFix=/<ruffle-(?:object|player)\b|ruffle\.js/i.test(html)?'<style id="gmes-ruffle-viewport">html,body{width:100%!important;height:100%!important;min-height:100%!important;margin:0!important;overflow:hidden}embed,object,ruffle-object,ruffle-embed,ruffle-player{display:block!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important}</style>':'';
  var shellStyles=ruffleViewportFix+hideAdChrome;
  if(/<\/head\s*>/i.test(html))return html.replace(/<\/head\s*>/i,function(style){return shellStyles+style});
  return shellStyles+html;
}
function releaseGameDocumentUrls(frame){var urls=frame&&frame.__gmesDocumentUrls;if(!Array.isArray(urls))return;urls.forEach(function(url){try{URL.revokeObjectURL(url)}catch(error){}});frame.__gmesDocumentUrls=[]}
function setGameDocument(frame,html,game){if(FNF_BLOB_DOCUMENT_IDS.has(String(game&&game.id||''))){var blobUrl=URL.createObjectURL(new Blob([html],{type:'text/html'}));frame.removeAttribute('srcdoc');frame.src=blobUrl;if(!Array.isArray(frame.__gmesDocumentUrls))frame.__gmesDocumentUrls=[];frame.__gmesDocumentUrls.push(blobUrl);return}releaseGameDocumentUrls(frame);frame.removeAttribute('src');frame.srcdoc=html}
const escapeHtml=value=>String(value||'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const isFavorite=game=>favorites().includes(game.url), gameFromUrl=url=>state.games.find(game=>game.url===url);

function showToast(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2500)}
async function loadGames(){
  const grid=$('#gmesGrid');
  grid.innerHTML='<div class="loading"><span class="loader"></span><p>Loading games…</p></div>';
  try{
    const raw=await fetchGameList();
    const normalized=raw.filter(game=>game&&String(game.id)!=='-1'&&game.url&&game.name&&!REMOVED_GAME_NAMES.has(gameNameKey(game.name))&&!isMinecraftGame(game)&&!isSoundboardGame(game)).map((game,index)=>{
      const listedSourceUrl=resolveFeedUrl(game.url,'{HTML_URL}',GAME_CDN_BASE);
      const sourceUrl=canonicalGameSourceUrl(game,listedSourceUrl);
      const cover=game.cover?resolveFeedUrl(game.cover,'{COVER_URL}',COVER_CDN_BASE):'';
      return {...game,id:String(game.id??index),url:fileName(listedSourceUrl)||String(game.id??index),sourceUrl,cover,port:Array.isArray(game.special)&&game.special.includes('port'),featured:Boolean(game.featured)||index<12};
    });
    const deferred=normalized.filter(game=>DEFERRED_GAME_NAMES.has(gameNameKey(game.name)));
    const regular=normalized.filter(game=>!DEFERRED_GAME_NAMES.has(gameNameKey(game.name)));
    const supplemental=SUPPLEMENTAL_GAMES.map(extra=>{
      const existing=deferred.find(game=>gameNameKey(game.name)===gameNameKey(extra.name));
      const merged={...(existing||{}),...extra,id:String(extra.id),url:String(extra.url),port:Boolean(extra.port),featured:false};
      if(merged.externalUrl)delete merged.sourceUrl;
      return merged;
    });
    state.games=regular.concat(supplemental).filter(game=>!isFilteredOutGame(game)&&!/^basketball legends$/i.test(String(game.name||'').trim()));
    applyFilters();
    var params=new URLSearchParams(location.search),testGame=params.get('testGame');
    if(testGame&&testGame.toLowerCase()==='all'){
      var search=params.get('testFilter')||'',filters=(params.get('testFilters')||'').split('|').map(function(value){return value.trim().toLowerCase()}).filter(Boolean),idValues=(params.get('testIds')||'').split(',').map(function(value){return value.trim()}).filter(Boolean),idSet=new Set(idValues);
      var selected=idSet.size?state.games.filter(function(game){return idSet.has(game.id)}):filters.length?state.games.filter(function(game){var name=game.name.toLowerCase();return filters.some(function(filter){return name.indexOf(filter)!==-1})}):search?state.games.filter(function(game){return game.name.toLowerCase().indexOf(search.toLowerCase())!==-1}):state.games;
      runGameAudit(selected,{timeoutMs:clampParam(params.get('auditTimeout'),6000,3500,30000),concurrency:clampParam(params.get('auditConcurrency'),4,1,6)});
    }else if(testGame){
      var value=testGame.toLowerCase();
      var exact=state.games.filter(function(game){return game.id.toLowerCase()===value||game.url.toLowerCase()===value||game.name.toLowerCase()===value});
      var matches=exact.length?exact:state.games.filter(function(game){return game.name.toLowerCase().indexOf(value)!==-1||game.url.toLowerCase().indexOf(value)!==-1});
      if(matches.length===1){if(matches[0].externalUrl){document.documentElement.dataset.gameTestState='external';showToast('The official game opens on '+(matches[0].externalSiteName||'its official site')+'.')}else{document.documentElement.dataset.gameTestState='opening';playGame(matches[0])}}
      else if(matches.length>1){document.documentElement.dataset.gameTestState='ambiguous';showToast('More than one game matches "'+testGame+'". Use its game ID.')}
      else{document.documentElement.dataset.gameTestState='not-found';showToast('No game matched "'+testGame+'".')}
    }
  }catch(error){
    state.games=SUPPLEMENTAL_GAMES.map(game=>({...game,id:String(game.id),url:String(game.url),port:Boolean(game.port),featured:Boolean(game.featured)})).filter(game=>!isFilteredOutGame(game));
    if(state.games.length){
      applyFilters();
      showToast('The full game list could not load. Added games are still available.');
      console.error('[Games] Catalog load failed; showing added games',error);
      return;
    }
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
    const saved=isFavorite(game),externalSite=game.externalSiteName||'official site',kind=game.externalUrl?'Official · '+externalSite:game.port?'Port':game.featured?'Featured':'Browser game';
    const openControl=game.externalUrl?`<a class="play-button" href="${escapeHtml(game.externalUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(game.name)} on ${escapeHtml(externalSite)}">`:`<button class="play-button" type="button" aria-label="Open ${escapeHtml(game.name)}">`;
    const closeControl=game.externalUrl?'</a>':'</button>';
    return `<article class="gme-card" data-url="${escapeHtml(game.url)}">${openControl}<span class="gme-image"><img src="${escapeHtml(game.cover||'')}" alt="" loading="lazy" onerror="this.parentElement.classList.add('cover-missing');this.remove()"/><span class="cover-fallback" aria-hidden="true"></span><span class="play-overlay" aria-hidden="true">${game.externalUrl?'Open '+escapeHtml(externalSite):'Open game'}</span></span><span class="gme-info"><span class="game-name">${escapeHtml(game.name)}</span><span class="game-kind">${kind}</span></span>${closeControl}<button class="favorite-btn ${saved?'is-favorite':''}" type="button" data-favorite="${escapeHtml(game.url)}" aria-label="${saved?'Remove from favorites':'Add to favorites'}" aria-pressed="${saved}">${saved?'★':'☆'}</button></article>`;
  }).join('');
  grid.querySelectorAll('.play-button').forEach(button=>button.addEventListener('click',()=>{
    const game=gameFromUrl(button.closest('.gme-card').dataset.url);
    if(button.tagName==='A'){if(game)addRecent(game.url);return}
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
const SAVE_TRANSFER_FORMAT='somestuffv2-game-saves';
function saveTransferRequest(request){return new Promise(function(resolve,reject){request.onsuccess=function(){resolve(request.result)};request.onerror=function(){reject(request.error||new Error('Browser storage request failed'))}})}
function saveTransferTransaction(transaction){return new Promise(function(resolve,reject){transaction.oncomplete=function(){resolve()};transaction.onerror=function(){reject(transaction.error||new Error('Browser storage transaction failed'))};transaction.onabort=function(){reject(transaction.error||new Error('Browser storage transaction was cancelled'))}})}
function saveTransferStorageEntries(storage){var values=[];for(var index=0;index<storage.length;index++){var key=storage.key(index);if(key!==null)values.push([key,storage.getItem(key)])}return values}
function saveTransferCookies(){return String(document.cookie||'').split(/;\s*/).filter(Boolean).map(function(pair){var separator=pair.indexOf('=');return separator<0?[pair,'']:[pair.slice(0,separator),pair.slice(separator+1)]})}
function saveTransferBytesToBase64(bytes){var binary='';for(var offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode.apply(null,bytes.subarray(offset,Math.min(offset+0x8000,bytes.length)));return btoa(binary)}
function saveTransferBase64ToBytes(value){var binary=atob(value),bytes=new Uint8Array(binary.length);for(var index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);return bytes}
async function encodeSaveTransferValue(value,state){
  state=state||{seen:new WeakMap(),nextId:1};
  if(value===undefined)return{$type:'Undefined'};
  if(typeof value==='bigint')return{$type:'BigInt',value:value.toString()};
  if(typeof value==='number'&&!Number.isFinite(value))return{$type:'Number',value:String(value)};
  if(value===null||typeof value==='string'||typeof value==='number'||typeof value==='boolean')return value;
  if(typeof value!=='object')throw new Error('Unsupported saved data value');
  if(state.seen.has(value))return{$ref:state.seen.get(value)};
  var id=state.nextId++;state.seen.set(value,id);
  if(value instanceof Date)return{$id:id,$type:'Date',value:value.getTime()};
  if(value instanceof RegExp)return{$id:id,$type:'RegExp',source:value.source,flags:value.flags};
  if(typeof Blob!=='undefined'&&value instanceof Blob){var file=typeof File!=='undefined'&&value instanceof File,blobBytes=new Uint8Array(await value.arrayBuffer());return{$id:id,$type:file?'File':'Blob',name:file?value.name:'',lastModified:file?value.lastModified:0,mime:value.type,data:saveTransferBytesToBase64(blobBytes)}}
  if(value instanceof ArrayBuffer)return{$id:id,$type:'ArrayBuffer',data:saveTransferBytesToBase64(new Uint8Array(value))};
  if(ArrayBuffer.isView(value))return{$id:id,$type:'TypedArray',constructor:value.constructor.name,data:saveTransferBytesToBase64(new Uint8Array(value.buffer,value.byteOffset,value.byteLength))};
  if(Array.isArray(value)){var array=[];for(var item of value)array.push(await encodeSaveTransferValue(item,state));return{$id:id,$type:'Array',value:array}}
  if(value instanceof Map){var entries=[];for(var entry of value.entries())entries.push([await encodeSaveTransferValue(entry[0],state),await encodeSaveTransferValue(entry[1],state)]);return{$id:id,$type:'Map',value:entries}}
  if(value instanceof Set){var values=[];for(var member of value.values())values.push(await encodeSaveTransferValue(member,state));return{$id:id,$type:'Set',value:values}}
  var properties={};for(var key of Object.keys(value))Object.defineProperty(properties,key,{value:await encodeSaveTransferValue(value[key],state),enumerable:true,writable:true,configurable:true});
  return{$id:id,$type:'Object',value:properties};
}
function decodeSaveTransferValue(value,references){
  if(value===null||typeof value!=='object')return value;
  if(Object.prototype.hasOwnProperty.call(value,'$ref')){if(!references.has(value.$ref))throw new Error('Save file contains an invalid object reference');return references.get(value.$ref)}
  var type=value.$type;if(!type)return value;
  if(type==='Undefined')return undefined;
  if(type==='BigInt')return BigInt(value.value);
  if(type==='Number')return value.value==='NaN'?NaN:value.value==='Infinity'?Infinity:-Infinity;
  var result,id=value.$id;
  if(type==='Array'){result=[];references.set(id,result);value.value.forEach(function(item){result.push(decodeSaveTransferValue(item,references))});return result}
  if(type==='Object'){result={};references.set(id,result);Object.keys(value.value||{}).forEach(function(key){Object.defineProperty(result,key,{value:decodeSaveTransferValue(value.value[key],references),enumerable:true,writable:true,configurable:true})});return result}
  if(type==='Map'){result=new Map();references.set(id,result);value.value.forEach(function(entry){result.set(decodeSaveTransferValue(entry[0],references),decodeSaveTransferValue(entry[1],references))});return result}
  if(type==='Set'){result=new Set();references.set(id,result);value.value.forEach(function(item){result.add(decodeSaveTransferValue(item,references))});return result}
  if(type==='Date')result=new Date(value.value);
  else if(type==='RegExp')result=new RegExp(value.source,value.flags);
  else if(type==='ArrayBuffer')result=saveTransferBase64ToBytes(value.data).buffer;
  else if(type==='TypedArray'){var bytes=saveTransferBase64ToBytes(value.data),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),constructors={Int8Array:Int8Array,Uint8Array:Uint8Array,Uint8ClampedArray:Uint8ClampedArray,Int16Array:Int16Array,Uint16Array:Uint16Array,Int32Array:Int32Array,Uint32Array:Uint32Array,Float32Array:Float32Array,Float64Array:Float64Array,DataView:DataView};if(typeof BigInt64Array!=='undefined')constructors.BigInt64Array=BigInt64Array;if(typeof BigUint64Array!=='undefined')constructors.BigUint64Array=BigUint64Array;var Constructor=constructors[value.constructor];if(!Constructor)throw new Error('Save file uses an unsupported binary value');result=value.constructor==='DataView'?new Constructor(buffer):new Constructor(buffer)}
  else if(type==='Blob'||type==='File'){var blob=saveTransferBase64ToBytes(value.data),content=new Blob([blob],{type:value.mime||''});result=type==='File'&&typeof File!=='undefined'?new File([content],value.name||'save', {type:value.mime||'',lastModified:value.lastModified||0}):content}
  else throw new Error('Save file contains an unsupported value type');
  if(id!==undefined)references.set(id,result);
  return result;
}
function openSaveTransferDatabase(name,version,onUpgrade){return new Promise(function(resolve,reject){var request;try{request=version?indexedDB.open(name,version):indexedDB.open(name)}catch(error){reject(error);return}request.onupgradeneeded=function(){if(onUpgrade)try{onUpgrade(request.result,request.transaction)}catch(error){request.__saveTransferError=error;try{request.transaction.abort()}catch(abortError){}}};request.onsuccess=function(){resolve(request.result)};request.onerror=function(){reject(request.__saveTransferError||request.error||new Error('Could not open saved game database'))};request.onblocked=function(){reject(new Error('A saved game database is open in another tab'))}})}
async function exportSaveTransferDatabases(warnings){
  if(!indexedDB||typeof indexedDB.databases!=='function'){warnings.push('This browser cannot list IndexedDB databases.');return[]}
  var databaseList=await indexedDB.databases(),output=[];
  for(var info of databaseList){if(!info.name)continue;var db;try{db=await openSaveTransferDatabase(info.name)}catch(error){warnings.push('Skipped database '+info.name+': '+String(error.message||error));continue}
    try{var stores=[];for(var storeName of Array.from(db.objectStoreNames)){var transaction=db.transaction(storeName,'readonly'),store=transaction.objectStore(storeName),keyPath=store.keyPath,autoIncrement=store.autoIncrement,indexes=Array.from(store.indexNames).map(function(indexName){var indexStore=store.index(indexName);return{name:indexName,keyPath:indexStore.keyPath,unique:indexStore.unique,multiEntry:indexStore.multiEntry}}),keysPromise=saveTransferRequest(store.getAllKeys()),recordsPromise=saveTransferRequest(store.getAll()),keys=await keysPromise,records=await recordsPromise,encoded=[];for(var index=0;index<records.length;index++)encoded.push({key:await encodeSaveTransferValue(keys[index]),value:await encodeSaveTransferValue(records[index])});stores.push({name:storeName,keyPath:keyPath,autoIncrement:autoIncrement,indexes:indexes,records:encoded})}output.push({name:db.name,version:db.version,stores:stores})}
    catch(error){warnings.push('Could not read database '+info.name+': '+String(error.message||error))}
    finally{db.close()}
  }
  return output;
}
async function exportSaveTransferOpfs(warnings){
  if(!navigator.storage||typeof navigator.storage.getDirectory!=='function'){warnings.push('This browser does not support saved-file storage.');return null}
  async function readDirectory(directory){var entries=[];for await(var pair of directory.entries()){var name=pair[0],handle=pair[1];if(handle.kind==='directory')entries.push({name:name,kind:'directory',entries:await readDirectory(handle)});else{var file=await handle.getFile(),bytes=new Uint8Array(await file.arrayBuffer());entries.push({name:name,kind:'file',mime:file.type,data:saveTransferBytesToBase64(bytes)})}}return entries}
  try{return await readDirectory(await navigator.storage.getDirectory())}catch(error){warnings.push('Could not read saved files: '+String(error.message||error));return null}
}
async function createSaveTransferPackage(){var warnings=[],localStorageValues=[],sessionStorageValues=[],cookies=[];try{localStorageValues=saveTransferStorageEntries(localStorage)}catch(error){warnings.push('Could not read local storage.')}try{sessionStorageValues=saveTransferStorageEntries(sessionStorage)}catch(error){warnings.push('Could not read session storage.')}try{cookies=saveTransferCookies()}catch(error){warnings.push('Could not read cookies.')};var databases=[];try{databases=await exportSaveTransferDatabases(warnings)}catch(error){warnings.push('Could not read IndexedDB: '+String(error.message||error))}var opfs=await exportSaveTransferOpfs(warnings);return{format:SAVE_TRANSFER_FORMAT,version:1,exportedAt:new Date().toISOString(),origin:location.origin,storage:{localStorage:localStorageValues,sessionStorage:sessionStorageValues,cookies:cookies,indexedDB:databases,opfs:opfs},warnings:warnings}}
function saveTransferSafeName(value){return typeof value==='string'&&value.length>0&&value.length<=200&&!/[\\/\u0000]/.test(value)&&value!=='.'&&value!=='..'}
async function importSaveTransferDatabase(databaseDump){
  if(!databaseDump||!saveTransferSafeName(databaseDump.name)||!Array.isArray(databaseDump.stores))throw new Error('Invalid IndexedDB entry in save file');
  var current=[];try{if(typeof indexedDB.databases==='function')current=await indexedDB.databases()}catch(error){}
  var existing=current.find(function(database){return database.name===databaseDump.name}),upgrade=!existing||Number(existing.version)<Number(databaseDump.version||1),schemaError='';
  var db=await openSaveTransferDatabase(databaseDump.name,upgrade?Math.max(1,Number(databaseDump.version)||1):undefined,upgrade?function(upgradeDb,transaction){for(var storeDump of databaseDump.stores){if(!saveTransferSafeName(storeDump.name))throw new Error('Invalid object store name');var store;if(upgradeDb.objectStoreNames.contains(storeDump.name)){store=transaction.objectStore(storeDump.name);if(JSON.stringify(store.keyPath)!==JSON.stringify(storeDump.keyPath))schemaError='Object store '+storeDump.name+' has a different key format'}else{var options={autoIncrement:!!storeDump.autoIncrement};if(storeDump.keyPath!==null&&storeDump.keyPath!==undefined)options.keyPath=storeDump.keyPath;store=upgradeDb.createObjectStore(storeDump.name,options)}for(var indexDump of storeDump.indexes||[]){if(!saveTransferSafeName(indexDump.name)||store.indexNames.contains(indexDump.name))continue;store.createIndex(indexDump.name,indexDump.keyPath,{unique:!!indexDump.unique,multiEntry:!!indexDump.multiEntry})}}}:null);
  var count=0;try{for(var storeDump of databaseDump.stores){if(schemaError)throw new Error(schemaError);if(!db.objectStoreNames.contains(storeDump.name))throw new Error('Object store '+storeDump.name+' is missing in this browser');var existingStore=db.transaction(storeDump.name,'readonly').objectStore(storeDump.name);if(JSON.stringify(existingStore.keyPath)!==JSON.stringify(storeDump.keyPath))throw new Error('Object store '+storeDump.name+' has a different key format');var prepared=[];for(var record of storeDump.records||[])prepared.push({key:decodeSaveTransferValue(record.key,new Map()),value:decodeSaveTransferValue(record.value,new Map())});var transaction=db.transaction(storeDump.name,'readwrite'),objectStore=transaction.objectStore(storeDump.name),done=saveTransferTransaction(transaction);for(var item of prepared){if(objectStore.keyPath===null)objectStore.put(item.value,item.key);else objectStore.put(item.value);count++}await done}}finally{db.close()}
  return count;
}
async function importSaveTransferOpfs(entries,warnings){
  if(!Array.isArray(entries))return 0;
  if(!navigator.storage||typeof navigator.storage.getDirectory!=='function'){warnings.push('This browser cannot restore saved files.');return 0}
  async function writeDirectory(directory,children){var count=0;for(var entry of children){if(!saveTransferSafeName(entry.name))throw new Error('Invalid saved-file path in import');if(entry.kind==='directory'){var child=await directory.getDirectoryHandle(entry.name,{create:true});count+=await writeDirectory(child,entry.entries||[])}else if(entry.kind==='file'){var file=await directory.getFileHandle(entry.name,{create:true}),writer=await file.createWritable();await writer.write(saveTransferBase64ToBytes(entry.data||''));await writer.close();count++}}return count}
  try{return await writeDirectory(await navigator.storage.getDirectory(),entries)}catch(error){warnings.push('Some saved files could not be imported: '+String(error.message||error));return 0}
}
async function applySaveTransferPackage(data){
  if(!data||data.format!==SAVE_TRANSFER_FORMAT||data.version!==1||!data.storage)throw new Error('That file is not a supported somestuffv2 Games save export');
  var warnings=[],storage=data.storage,stats={local:0,session:0,cookies:0,databases:0,records:0,files:0};
  if(Array.isArray(data.warnings))data.warnings.forEach(function(warning){warnings.push('Export note: '+String(warning))});
  function restorePairs(target,items,label){if(!Array.isArray(items))return;for(var item of items){if(!Array.isArray(item)||typeof item[0]!=='string'||item[1]===null||item[1]===undefined)continue;try{target.setItem(item[0],String(item[1]));stats[label]++}catch(error){warnings.push('Some '+label+' values could not be restored.')}}}
  try{restorePairs(localStorage,storage.localStorage,'local')}catch(error){warnings.push('Local storage could not be restored.')}
  try{restorePairs(sessionStorage,storage.sessionStorage,'session')}catch(error){warnings.push('Session storage could not be restored.')}
  try{for(var cookie of storage.cookies||[]){if(!Array.isArray(cookie)||typeof cookie[0]!=='string'||!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(cookie[0]))continue;var cookieValue=String(cookie[1]||'');if(/[;\r\n]/.test(cookieValue))continue;document.cookie=cookie[0]+'='+cookieValue+'; path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');stats.cookies++}}catch(error){warnings.push('Some cookies could not be restored.')}
  for(var database of storage.indexedDB||[]){try{stats.records+=await importSaveTransferDatabase(database);stats.databases++}catch(error){warnings.push('Could not restore database '+String(database&&database.name||'unknown')+': '+String(error.message||error))}}
  stats.files=await importSaveTransferOpfs(storage.opfs,warnings);
  return{stats:stats,warnings:warnings};
}
function setupSaveTransfer(){
  var dialog=$('#saveTransferDialog'),status=$('#saveTransferStatus'),fileInput=$('#saveTransferFile'),exportButton=$('#saveTransferExport');
  if(!dialog||!status||!fileInput||!exportButton)return;
  $('#saveTransferOpen').addEventListener('click',function(){status.textContent='';dialog.showModal()});
  $('#saveTransferClose').addEventListener('click',function(){dialog.close()});
  dialog.addEventListener('click',function(event){if(event.target===dialog)dialog.close()});
  exportButton.addEventListener('click',async function(){exportButton.disabled=true;status.textContent='Collecting saved data…';try{var save=await createSaveTransferPackage(),blob=new Blob([JSON.stringify(save,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a'),date=new Date().toISOString().slice(0,10);link.href=url;link.download='somestuffv2-games-saves-'+date+'.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url)},60000);status.textContent='Export downloaded.'+(save.warnings.length?' Some browser storage could not be included.':'')}catch(error){status.textContent='Export failed: '+String(error.message||error)}finally{exportButton.disabled=false}});
  fileInput.addEventListener('change',async function(){var file=fileInput.files&&fileInput.files[0];if(!file)return;status.textContent='Importing saved data…';try{var data=JSON.parse(await file.text()),result=await applySaveTransferPackage(data),stats=result.stats;applyFilters();var summary='Imported '+stats.local+' local and '+stats.session+' session values, '+stats.cookies+' cookies, '+stats.records+' database records, and '+stats.files+' saved files.';if(result.warnings.length)summary+=' Notes: '+result.warnings.join(' ');status.textContent=summary;showToast('Save data imported')}catch(error){status.textContent='Import failed: '+String(error.message||error)}finally{fileInput.value=''}});
}
function clearFrame(){const frame=$('#fr');frame.onload=null;frame.onerror=null;releaseGameDocumentUrls(frame);frame.removeAttribute('srcdoc');frame.src='about:blank'}
async function loadGameDocument(game){
  const frame=$('#fr');
  $('#frame-message').textContent='Opening game…';
  $('#frame-retry').hidden=true;
  $('#frame-loading').classList.remove('hidden');
  frame.onload=()=>{frame.onload=null;setTimeout(()=>$('#frame-loading').classList.add('hidden'),350)};
  var directFrameUrl=game.iframeUrl||DIRECT_GAME_FRAMES[String(game.id)];
  if(directFrameUrl){releaseGameDocumentUrls(frame);frame.removeAttribute('srcdoc');frame.src=directFrameUrl;return}
  try{
    const html=await fetchGameHtml(game);
    setGameDocument(frame,rewrittenGameHtml(html,game.sourceUrl,game),game);
  }catch(error){
    frame.onload=null;
    $('#frame-message').textContent='Game could not load';
    $('#frame-retry').hidden=false;
    showToast('This game could not be loaded.');
    console.error('[Games]',error);
  }
}
function playGame(game){if(game.externalUrl){addRecent(game.url);window.open(game.externalUrl,'_blank','noopener,noreferrer');return}addRecent(game.url);state.current=game;$('#home').style.display='none';$('#fw').classList.add('on');$('#fw').setAttribute('aria-hidden','false');$('#viewerTitle').textContent=game.name;document.title='somestuffv2';loadGameDocument(game)}
function setImmersiveMode(enabled){var player=$('#fw'),button=$('#viewerFull');player.classList.toggle('immersive',enabled);button.setAttribute('aria-label',enabled?'Exit immersive view':'Expand game');button.title=enabled?'Exit immersive view':'Expand game';button.textContent=enabled?'⤢':'⛶'}
function closeGame(){clearFrame();setImmersiveMode(false);state.current=null;$('#fw').classList.remove('on');$('#fw').setAttribute('aria-hidden','true');$('#home').style.display='block';$('#viewerTitle').textContent='Game';document.title='somestuffv2'}
function updateView(view){state.view=view;state.filter='all';setActiveView(view);setActiveFilter('all');updateSection();applyFilters()}

function clampParam(value,fallback,min,max){var number=Number(value);return Number.isFinite(number)&&number>0?Math.min(max,Math.max(min,number)):fallback}
function auditProbe(){
  var probe=window.__gmesAuditProbe={loaded:false,errors:[],failedResources:[],startedAt:Date.now()};
  var add=function(value){var message=String(value||'Unknown game error').slice(0,240);if(probe.errors.length<12&&probe.errors.indexOf(message)<0)probe.errors.push(message)};
  var failed=function(url,status){var prefix=status?(isFinite(Number(status))?'HTTP '+status+' ':String(status)+' '):'',value=prefix+String(url||'Unknown resource').slice(0,220);if(probe.failedResources.length<24&&probe.failedResources.indexOf(value)<0)probe.failedResources.push(value)};
  try{
    var originalConsoleError=window.console&&window.console.error;
    if(typeof originalConsoleError==='function')window.console.error=function(){var args=Array.prototype.slice.call(arguments),message=args.map(function(value){if(typeof value==='string')return value;try{return value&&value.message?value.message:JSON.stringify(value)}catch(error){return String(value)}}).join(' ');add(message);return originalConsoleError.apply(this,args)};
    var originalFetch=window.fetch;
    if(typeof originalFetch==='function')window.fetch=function(input,options){var url='';try{url=typeof input==='string'?input:input&&input.url||String(input)}catch(error){}return originalFetch.call(this,input,options).then(function(response){if(response.status>=400)failed(url||response.url,response.status);return response},function(error){if(!error||error.name!=='AbortError'&&error.name!=='TimeoutError')failed(url,'NETWORK/CORS');throw error})};
    if(window.XMLHttpRequest){var originalOpen=XMLHttpRequest.prototype.open,originalSend=XMLHttpRequest.prototype.send,originalAbort=XMLHttpRequest.prototype.abort;XMLHttpRequest.prototype.open=function(method,url){this.__gmesAuditUrl=String(url||'');return originalOpen.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){var request=this;request.addEventListener('loadend',function(){if(request.status>=400)failed(request.__gmesAuditUrl,request.status);else if(request.status===0&&!request.__gmesAuditAborted&&!/^(?:data:|blob:)/i.test(request.__gmesAuditUrl||''))failed(request.__gmesAuditUrl,'NETWORK/CORS')},{once:true});return originalSend.apply(this,arguments)};XMLHttpRequest.prototype.abort=function(){this.__gmesAuditAborted=true;return originalAbort.apply(this,arguments)}}
    window.alert=function(message){add('JavaScript alert dialog'+(message?' — '+message:''))};
    window.confirm=function(message){add('JavaScript confirm dialog'+(message?' — '+message:''));return false};
    window.prompt=function(message){add('JavaScript prompt dialog'+(message?' — '+message:''));return null};
  }catch(error){}
  window.addEventListener('error',function(event){
    var target=event.target,url=target&&(target.currentSrc||target.src||target.href)||'';
    if(target&&target!==window){
      if(url&&/^(SCRIPT|LINK|IFRAME|OBJECT|EMBED|IMG|SOURCE|AUDIO|VIDEO)$/.test(target.tagName||'')&&!/(googletagmanager|googlesyndication|doubleclick|imasdk|adservice|adsbygoogle)/i.test(url))failed(url,'');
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
    if(!doc)return{loaded:false,errors:[],failedResources:[],canvas:0,media:0,players:0,images:0,graphics:0,interactive:0,startPrompts:0,textChars:0};
    var visible=function(element){var rect=element.getBoundingClientRect(),style=frame.contentWindow.getComputedStyle(element);return rect.width>=80&&rect.height>=50&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0};
    var canvases=Array.from(doc.querySelectorAll('canvas'));
    var playerHosts=Array.from(doc.querySelectorAll('ruffle-object,ruffle-player,ruffle-embed,game-player,game-app'));
    playerHosts.forEach(function(host){try{if(host.shadowRoot)canvases.push.apply(canvases,Array.from(host.shadowRoot.querySelectorAll('canvas')))}catch(error){}});
    var canvas=Array.from(new Set(canvases)).filter(visible).length;
    var media=Array.prototype.filter.call(doc.querySelectorAll('video,object,embed,iframe'),visible).length;
    var players=playerHosts.filter(visible).length;
    var images=Array.prototype.filter.call(doc.querySelectorAll('img'),function(image){return visible(image)&&image.complete&&image.naturalWidth>=32&&image.naturalHeight>=32}).length;
    var largeSvg=Array.prototype.filter.call(doc.querySelectorAll('svg'),function(element){var rect=element.getBoundingClientRect();return visible(element)&&rect.width>=160&&rect.height>=100}).length;
    var backgroundImages=Array.prototype.filter.call(doc.querySelectorAll('body,*'),function(element){var rect=element.getBoundingClientRect();return rect.width>=160&&rect.height>=100&&/url\(/i.test(frame.contentWindow.getComputedStyle(element).backgroundImage||'')}).length;
    var graphics=images>=2||largeSvg>0||backgroundImages>0?1:0;
    var interactive=Array.prototype.filter.call(doc.querySelectorAll('button,[role="button"],input,svg,a[href]'),visible).length;var startPrompts=Array.prototype.filter.call(doc.querySelectorAll('button,[role="button"],input[type="button"],input[type="submit"]'),function(element){var label=String(element.innerText||element.value||element.getAttribute('aria-label')||element.title||'').replace(/\s+/g,' ').trim();return /^(?:play|play now|start|start game|begin|continue|launch game)$/i.test(label)&&visible(element)&&!element.disabled&&element.getAttribute('aria-disabled')!=='true'}).length;
    var bodyText=(doc.body&&doc.body.innerText||'').replace(/\s+/g,' ').trim(),textChars=bodyText.length,loading=/\b(?:loading|downloading|preparing)\b/i.test(bodyText);if(/^Audit:\s*PEAK$/i.test(frame.title||''))loading=loading||/\bstarting\b/i.test(bodyText);
    return{loaded:!!((probe&&probe.loaded)||doc.readyState==='complete'),errors:(probe&&probe.errors)||[],failedResources:(probe&&probe.failedResources)||[],canvas:canvas,media:media,players:players,images:images,graphics:graphics,interactive:interactive,startPrompts:startPrompts,textChars:textChars,loading:loading};
  }catch(error){return{loaded:false,errors:[],failedResources:[],canvas:0,media:0,players:0,images:0,graphics:0,interactive:0,startPrompts:0,textChars:0,blocked:true}}
}
function auditActivateStart(frame){
  try{
    var doc=frame.contentDocument,roots=[doc],rootIndex=0;
    if(!doc)return false;
    while(rootIndex<roots.length&&rootIndex<12){
      var root=roots[rootIndex++],controls=root.querySelectorAll('button,[role="button"],input[type="button"],input[type="submit"]');
      for(var i=0;i<controls.length;i++){
        var control=controls[i],label=String(control.innerText||control.value||control.getAttribute('aria-label')||control.title||'').replace(/\s+/g,' ').trim();
        if(!/^(?:play|play now|start|start game|begin|continue|launch game)$/i.test(label)||control.disabled||control.getAttribute('aria-disabled')==='true')continue;
        var rect=control.getBoundingClientRect(),style=frame.contentWindow.getComputedStyle(control);
        if(rect.width<8||rect.height<8||style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
        control.click();return true;
      }
      var hosts=root.querySelectorAll('*');
      for(var j=0;j<hosts.length;j++)if(hosts[j].shadowRoot)roots.push(hosts[j].shadowRoot);
    }
  }catch(error){}
  return false;
}
function auditIssueIsOptional(value){var issue=String(value||''),partIndex=issue.lastIndexOf('.wasm.part'),partSuffix=partIndex>=0?issue.slice(partIndex+10):'',cgRipPrefix='HTTP 404 https://raw.esm.sh/gh/bubblfan/cg-rip@',buildIndex=issue.indexOf('/Build/'),splitWasm404=false;if(issue.indexOf(cgRipPrefix)===0&&buildIndex>0&&partIndex>buildIndex&&partSuffix.length){splitWasm404=Array.prototype.every.call(partSuffix,function(character){return character>='0'&&character<='9'})}return splitWasm404||/(?:maeExportApis_\s+is not a function|serviceworker.*(?:origin|register)|(?:poki|analytics|prebid|googletagmanager|googlesyndication|doubleclick|adsbygoogle|cloudflareinsights)|(?:cdn\.jsdelivr\.net|raw\.esm\.sh)\/gh\/AndreajnRcm4\/b398dl2h74v@[^/\s]+\/style\.css)/i.test(issue)}
function auditGameErrorIsOptional(game,value){var id=String(game&&game.id||''),message=String(value||'');if(id==='317'&&/^Error importing `index[.]js`: Cannot set properties of undefined \(setting 'style'\)$/i.test(message))return true;if(id==='3'&&/^Error executing Javascript:\s*Cannot read properties of undefined \(reading 'onPause'\)$/i.test(message))return true;if(id==='3'&&/^https:\/\/raw[.]esm[.]sh\/gh\/gn-math\/html@main\/prebid4[.]12[.]0[.]js$/i.test(message))return true;if(['45','46'].indexOf(id)!==-1&&/^NETWORK\/CORS http:\/\/core[.]mochibot[.]com\/my\/core[.]swf$/i.test(message))return true;if(id==='796'&&/^(?:wasm streaming compile failed: TypeError: Failed to execute 'compile' on 'WebAssembly': Incorrect response MIME type[.] Expected 'application\/wasm'[.]|falling back to ArrayBuffer instantiation|warning: \d+ FS[.]syncfs operations in flight at once, probably just doing extra work)$/i.test(message))return true;if(id==='807'&&/^(?:pre-main prep time: \d+ ms|bad name in getProcAddress: (?:glGenQueriesEXT,glGenQueries|glDeleteQueriesEXT,glDeleteQueries|glQueryCounterEXT,glQueryCounter|glGetQueryObjectui64vEXT,glGetQueryObjectui64v))$/i.test(message))return true;if(id==='807'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/web-ports\/slendytubbies@main\/2d\/Release\/Build[.]mem$/i.test(message))return true;if(id==='807'&&/^NETWORK\/CORS https:\/\/stats[.]unity3d[.]com\/HWStats[.]cgi$/i.test(message))return true;if(['50','52'].indexOf(id)!==-1&&/^Blocked: js\/null[.]js$/i.test(message))return true;if(id==='53'&&/(?:\/vex-8\/js\/(?:analytics_ubg_v1_4|ubg235_client_v1_1)[.]js(?:[?#]|$)|\/assets\/games\/sitelock[.]js(?:[?#]|$))/i.test(message))return true;if(id==='456'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/giorgirick2-gif\/game-webports-onawebsite@[^/]+\/undertale-yellow\/(?:undefined\/pages\/home[.]html|null)$/i.test(message))return true;if(id==='34'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/bubbls\/ugs-assets@[^/]+\/retro%20bowl\/html5game\/(?:optiondata[.]dat|savedata[.]ini|rb_save_-1[.]json)$/i.test(message))return true;if(/^(?:218|219|22\d|23[01])$/.test(id)&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/gn-math\/html@[^/\s]+\/$/i.test(message))return true;if(id==='627'&&(message==='Unable to decode audio data'||message==="Cannot read properties of null (reading '_StopRunning')"||/^NETWORK\/CORS media\/(?:fon|boom|jump|tagged|start|swap|switch|teleport|click)\.webm$/i.test(message)))return true;if(id==='215'&&message==='Unable to decode audio data')return true;if(id==='490'&&(message==='Unable to decode audio data'||message==='Script error.'||message.indexOf('JavaScript alert dialog — An error occurred running the Unity content on this page.')===0))return true;if(id==='3'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/gn-math\/html@[^/\s]+$/i.test(message))return true;if(['48','56'].indexOf(id)!==-1&&message==='Script error.')return true;if(id==='50'&&(message==='Script error.'||message.indexOf("Unexpected token 'o', \"not found\" is not valid JSON")===0))return true;if(['49','50','51','53'].indexOf(id)!==-1&&/(?:cdn[.]fbrq\/@orange-games\/splash\/assets\/json\/(?:special|contracted|sitelock|internal|domains|games)[.]json|htmi[.]api[.]gamedistribution[.]com\/main[.]min[.]js|game[.]gamemonkey[.]org\/static\/main[.]min[.]js|(?:rubick[.]|api[.])?gameanalytics[.]com|\/sitelock[.]js(?:[?#]|$)|\/analytics_ubg_v1_4[.]js(?:[?#]|$)|\/ubg235_client_v1_1[.]js(?:[?#]|$)|ngames365[.]github[.]io\/projects\/vex6\/assets\/js\/(?:html5[.]js|v2)|raw[.]esm[.]sh\/projects(?:@[^/\s]+)?\/vex6\/assets\/js\/v2)/i.test(message))return true;if(id==='856'&&/^(?:Unable to decode audio data|Failed to load because no supported source was found[.]|Loading FSB failed for audio clip "[^"]+")/i.test(message))return true;if(id==='856'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/larpinguser\/pikuniku@[^/]+\/TemplateData\/progress(?:Empty|Full|Logo)[.]Dark[.]png$/i.test(message))return true;if(id==="844"&&/^(?:Unable to decode audio data|The element has no supported sources[.]|Failed to load because no supported source was found[.]|Loading FSB failed for audio clip "[^"]+"[.]?)\s*$/i.test(message))return true;if(id==='844'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/bubblfan\/cg-rip@[^/]+\/hammer-2\/Build\/29e3d3c8908bb566507cd8b1b3560e15[.]data[.]zip(?:[.]part3)?$/i.test(message))return true;if(id==="806"&&/^NETWORK\/CORS https:\/\/stats[.]unity3d[.]com\/HWStats[.]cgi$/i.test(message))return true;if(id==="847"&&/^(?:No voice devices found[.]?|Unable to decode audio data|Loading FSB failed for audio clip "[^"]+"[.]?|Failed to load because no supported source was found[.]?)\s*$/i.test(message))return true;return auditIssueIsOptional(message)}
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
    try{localStorage.setItem('gmes-game-audit-v1',JSON.stringify({auditVersion:'20261004-audit130',updatedAt:new Date().toISOString(),startedAt:auditRun.startedAt,finishedAt:auditRun.running?null:new Date().toISOString(),running:auditRun.running,active:auditRun.active,total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results.map(function(result){var copy=Object.assign({},result);delete copy.game;return copy})}))}catch(error){}
    auditRun.forcePersist=false;
  }
  window.GMESGameAudit={auditVersion:'20261004-audit130',running:auditRun.running,total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results};
}
function readSavedAudit(){try{return JSON.parse(localStorage.getItem('gmes-game-audit-v1')||'null')}catch(error){return null}}
function downloadSavedAudit(saved){
  if(!saved)return;
  var original=Array.isArray(saved.results)?saved.results:[],results=original.filter(function(result){return !isMinecraftGame(result)&&!isSoundboardGame(result)&&!isFilteredOutGame(result)}),hidden=original.length-results.length,completed=results.length,total=Math.max(completed,(Number(saved.total)||completed)-hidden),counts=auditCounts(results);
  var report={auditVersion:saved.auditVersion||null,startedAt:saved.startedAt||null,finishedAt:saved.running?null:(saved.finishedAt||saved.updatedAt||null),total:total,completed:completed,counts:counts,results:results};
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
    var saved=readSavedAudit(),original=saved&&Array.isArray(saved.results)?saved.results:[],results=original.filter(function(result){return !isMinecraftGame(result)&&!isSoundboardGame(result)&&!isFilteredOutGame(result)}),hidden=original.length-results.length,counts=auditCounts(results),completed=results.length,total=saved?Math.max(completed,(Number(saved.total)||completed)-hidden):0,running=!!(saved&&saved.running),params=new URLSearchParams(location.search),status=params.get('auditStatus')||'issues',page=Math.max(0,Number(params.get('auditPage'))||0),pageSize=50;
    var filtered=results.filter(function(result){return status==='all'||status==='ready'||status==='review'||status==='broken'?status==='all'||result.status===status:result.status!=='ready'}),pageResults=filtered.slice(page*pageSize,(page+1)*pageSize);
    panel.querySelector('[data-audit-progress]').textContent=saved?(running?completed+'/'+total+' saved · '+(Number(saved.active)||0)+' running':completed+'/'+total+' complete'):'Waiting for saved audit results…';
    panel.querySelector('.audit-meter i').style.width=(total?Math.min(100,Math.round(completed/total*100)):0)+'%';
    var summary=saved?counts.ready+' loaded · '+counts.review+' check · '+counts.broken+' not loading':'This view reads the latest saved run.';
    if(filtered.length)summary+=' · showing '+(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,filtered.length)+' of '+filtered.length+' '+status;
    if(saved&&running&&state.games.length){var done=new Set(results.map(function(result){return String(result.id)})),priority=/gladihoppers|ovo 3 dimensions|jetpack joyride|gobble|ice dodo|boxing random|papa['’]s|\bvex\b/i,ordered=state.games.slice().sort(function(a,b){return Number(!priority.test(a.name))-Number(!priority.test(b.name))}),pending=ordered.filter(function(game){return !done.has(String(game.id))}).slice(0,6).map(function(game){return game.name});if(pending.length)summary+=' · waiting on: '+pending.join(', ')}
    panel.querySelector('.audit-summary').textContent=summary;
    panel.dataset.auditReportChunk=JSON.stringify(pageResults.map(function(result){return{id:result.id,name:result.name,status:result.status,label:result.label,errors:result.errors,failedResources:result.failedResources,signals:result.signals}}));
    panel.querySelector('ol').innerHTML=pageResults.map(function(result){return '<li class="audit-'+escapeHtml(result.status)+'"><button type="button" data-audit-play="'+escapeHtml(result.id)+'"><b>'+escapeHtml(result.name)+'</b><span>'+escapeHtml(result.label)+'</span></button></li>'}).join('');
    if(saved&&saved.updatedAt){panel.title='Last saved '+saved.updatedAt;if(downloadStamp!==saved.updatedAt){if(downloadUrl)URL.revokeObjectURL(downloadUrl);var report={auditVersion:saved.auditVersion||null,startedAt:saved.startedAt||null,finishedAt:saved.running?null:(saved.finishedAt||saved.updatedAt),total:total,completed:completed,counts:counts,results:results};downloadUrl=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));downloadLink.href=downloadUrl;downloadLink.download='gmes-game-audit.json';downloadStamp=saved.updatedAt}}
  }
  render();window.setInterval(render,1500);
}
function downloadAuditResults(){
  var counts={ready:0,review:0,broken:0};auditRun.results.forEach(function(result){counts[result.status]++});
  var report={auditVersion:'20261004-audit130',startedAt:auditRun.startedAt,finishedAt:auditRun.running?null:new Date().toISOString(),total:auditRun.total,completed:auditRun.completed,counts:counts,results:auditRun.results.map(function(result){var copy=Object.assign({},result);delete copy.game;return copy})};
  var link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));link.href=url;link.download='gmes-game-audit.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
async function inspectGame(game,timeoutMs){
  var started=Date.now(),sourceMs=0,probeMs=0,frame=null,loadEvent=false,timedOut=false,probeTimeoutMs=String(game.id)==='198'?Math.max(timeoutMs,12000):String(game.id)==='714'?Math.max(timeoutMs,30000):String(game.id)==='641'?Math.max(timeoutMs,16000):String(game.id)==='797'?Math.max(timeoutMs,45000):String(game.id)==='540'?Math.max(timeoutMs,25000):String(game.id)==='215'?Math.max(timeoutMs,22000):String(game.id)==='490'?Math.max(timeoutMs,14000):String(game.id)==='5'?Math.max(timeoutMs,12000):String(game.id)==='49'?Math.max(timeoutMs,20000):['48','54','55'].indexOf(String(game.id))!==-1?Math.max(timeoutMs,12000):String(game.id)==='56'?Math.max(timeoutMs,30000):timeoutMs;
  var slowGameId=String(game.id);if(['796','807'].indexOf(slowGameId)!==-1)probeTimeoutMs=Math.max(probeTimeoutMs,35000);if(slowGameId==='451')probeTimeoutMs=Math.max(probeTimeoutMs,40000);else if(slowGameId==='456')probeTimeoutMs=Math.max(probeTimeoutMs,35000);else if(slowGameId==='457')probeTimeoutMs=Math.max(probeTimeoutMs,27000);else if(slowGameId==='460')probeTimeoutMs=Math.max(probeTimeoutMs,65000);else if(slowGameId==='806')probeTimeoutMs=Math.max(probeTimeoutMs,60000);else if(slowGameId==='844')probeTimeoutMs=Math.max(probeTimeoutMs,35000);else if(slowGameId==='856')probeTimeoutMs=Math.max(probeTimeoutMs,45000);else if(slowGameId==='847')probeTimeoutMs=Math.max(probeTimeoutMs,65000);else if(['50','52','53'].indexOf(slowGameId)!==-1)probeTimeoutMs=Math.max(probeTimeoutMs,25000);
  if(/^(?:218|219|22\d|23[01])$/.test(String(game.id)))probeTimeoutMs=Math.max(probeTimeoutMs,18000);
  if(String(game.id)==='627')probeTimeoutMs=Math.max(probeTimeoutMs,12000);
  if(game.externalUrl||game.iframeUrl||DIRECT_GAME_FRAMES[String(game.id)])return{id:game.id,name:game.name,url:game.url,status:'review',label:game.externalUrl?'Official game link; opens on '+(game.externalSiteName||'its official site'):'External game frame; verify gameplay manually',signals:{loaded:false,canvas:0,media:0,players:0,images:0,graphics:0,interactive:0,textChars:0,loadEvent:false,timedOut:false},errors:[],failedResources:[],sourceMs:0,probeMs:0,elapsedMs:Date.now()-started,game:game};
  try{
    var sourceStarted=Date.now(),source=await fetchGameHtml(game,Math.max(4500,Math.min(12000,timeoutMs)));sourceMs=Date.now()-sourceStarted;
    frame=document.createElement('iframe');frame.title='Audit: '+game.name;frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;left:0;top:0;width:960px;height:540px;border:0;opacity:0;pointer-events:none;z-index:9998;';
    var instrumented=String(source),probeTag='<script>('+auditProbe.toString()+')();<\/script>';
    if(/<head\b[^>]*>/i.test(instrumented))instrumented=instrumented.replace(/<head\b[^>]*>/i,function(head){return head+probeTag});else instrumented=probeTag+instrumented;
    frame.addEventListener('load',function(){loadEvent=true},{once:true});
    document.body.append(frame);setGameDocument(frame,rewrittenGameHtml(instrumented,game.sourceUrl,game),game);
    if(game.url==='440.html'){
      var picoStartDeadline=Date.now()+1500;
      while(Date.now()<picoStartDeadline){
        var picoStart=frame.contentDocument&&frame.contentDocument.getElementById('p8_container');
        if(picoStart){picoStart.click();break}
        await new Promise(function(resolve){setTimeout(resolve,100)});
      }
    }
    if(String(game.id)==='83'){
      var coreballStartDeadline=Date.now()+2500;
      while(Date.now()<coreballStartDeadline){
        var coreballStart=frame.contentDocument&&frame.contentDocument.querySelector('#begin .button');
        if(coreballStart){coreballStart.click();break}
        await new Promise(function(resolve){setTimeout(resolve,100)});
      }
    }
    var probeStarted=Date.now(),deadline=probeStarted+probeTimeoutMs,minimumVisualMs=String(game.id)==='215'?15000:String(game.id)==='490'?9000:String(game.id)==='5'?6000:String(game.id)==='49'?10000:['48','54','55'].indexOf(String(game.id))!==-1?8000:String(game.id)==='56'?24000:2200,signals=auditSignals(frame);
    if(slowGameId==='451')minimumVisualMs=Math.max(minimumVisualMs,33000);else if(slowGameId==='456')minimumVisualMs=Math.max(minimumVisualMs,28000);else if(slowGameId==='457')minimumVisualMs=Math.max(minimumVisualMs,19500);else if(slowGameId==='460')minimumVisualMs=Math.max(minimumVisualMs,58000);else if(slowGameId==='806')minimumVisualMs=Math.max(minimumVisualMs,40000);else if(slowGameId==='844')minimumVisualMs=Math.max(minimumVisualMs,25000);else if(slowGameId==='856')minimumVisualMs=Math.max(minimumVisualMs,35000);else if(slowGameId==='50')minimumVisualMs=Math.max(minimumVisualMs,18000);else if(slowGameId==='52')minimumVisualMs=Math.max(minimumVisualMs,19000);else if(slowGameId==='53')minimumVisualMs=Math.max(minimumVisualMs,20000);
    if(slowGameId==='796'||slowGameId==='807')minimumVisualMs=Math.max(minimumVisualMs,30000);
    var nextStartProbe=probeStarted+500,startClicked=false;
    while(Date.now()<deadline){
      await new Promise(function(resolve){setTimeout(resolve,300)});signals=auditSignals(frame);
      var now=Date.now();if(!startClicked&&now>=nextStartProbe&&signals.canvas===0&&signals.media===0&&signals.players===0){startClicked=auditActivateStart(frame);nextStartProbe=now+700}
      var hasVisual=signals.canvas>0||signals.media>0,hasPageGraphics=signals.graphics>0;
      var blockingErrors=signals.errors.filter(function(value){return !auditGameErrorIsOptional(game,value)}),fihStarted=String(game.id)!=='797'||!!(frame.contentWindow&&frame.contentWindow.__gmesFihStarted);
      if((hasVisual||hasPageGraphics)&&!blockingErrors.length&&fihStarted&&!signals.loading&&Date.now()-probeStarted>minimumVisualMs)break;
    }
    var levelStarted=false;
    if(String(game.id)==='5'||game.url==='5-f.html'){
      try{
        var levelDoc=frame.contentDocument,firstLevel=levelDoc&&levelDoc.querySelector('#maps .map');
        if(firstLevel){
          firstLevel.click();var levelDeadline=Date.now()+2200;
          while(Date.now()<levelDeadline){await new Promise(function(resolve){setTimeout(resolve,150)});var levelBack=levelDoc.getElementById('backtomenu2');if(levelBack&&frame.contentWindow.getComputedStyle(levelBack).display!=='none'){levelStarted=true;break}}
        }
      }catch(error){}
    }
    probeMs=Date.now()-probeStarted;timedOut=probeMs>=probeTimeoutMs;signals=auditSignals(frame);if(['451','456','457','460','806','844','856','50','52','53','796','807'].indexOf(slowGameId)!==-1&&signals.canvas>0&&probeMs>=minimumVisualMs)signals.loading=false;
    var visual=signals.canvas>0||signals.media>0||signals.players>0,playerOnly=signals.players>0&&signals.canvas===0&&signals.media===0;
    var evidence=visual||signals.graphics>0||signals.startPrompts>0||signals.interactive>=3||signals.textChars>=24;
    var blockingErrors=signals.errors.filter(function(value){return !auditGameErrorIsOptional(game,value)});
    var blockingResources=signals.failedResources.filter(function(value){var id=String(game.id),knownHomePage404=(id==='215'||id==='445'||id==='446'||id==='462'||id==='501')&&/HTTP 404 .*undefined\/pages\/home[.]html/i.test(value),knownBendy404=id==='215'&&(value==='HTTP 404 null'||value==='HTTP 404 Unknown resource'),knownDeadPlate404=id==='462'&&value==='HTTP 404 Unknown resource',knownRooftopSdk404=id==='490'&&/^HTTP 404 https:\/\/raw[.]esm[.]sh\/gh\/bubbls\/ugs-assets@[^/]+\/roof%20snipe%202$/i.test(value),knownRooftopScreenshots=id==='490'&&/^https:\/\/raw[.]esm[.]sh\/gh\/bubbls\/ugs-assets\/roof%20snipe%202\/screenshots\/[0-9]+-small[.]jpg$/i.test(value);return !(knownHomePage404||knownBendy404||knownDeadPlate404||knownRooftopSdk404||knownRooftopScreenshots)&&!auditGameErrorIsOptional(game,value)});
    var status='broken',label='No game screen detected',fihStillLoading=String(game.id)==='797'&&!(frame.contentWindow&&frame.contentWindow.__gmesFihStarted),archivedMultiplayerBackend=String(game.id)==='58'&&signals.errors.some(function(value){return /GetRegions failed[.] AppId is unknown on the \(cloud\) server[.] ApplicationArchived/i.test(value)});
    if(archivedMultiplayerBackend){status=visual?'review':'broken';label=visual?'Game screen appeared, but its multiplayer service reports an archived AppID':'Multiplayer service reports the game AppID is archived'}
    else if(String(game.id)==='807'&&visual&&!blockingErrors.length&&!blockingResources.length){status='review';label='Game loads; the large Teletubby Land map fails, but Secret Lair (Small) works'}
    else if(signals.loading&&!blockingErrors.length&&!blockingResources.length){status='review';label='Game data is still loading; check again later'}
    else if(fihStillLoading&&!blockingErrors.length&&!blockingResources.length){status='review';label='Large game data is still loading'}
    else if(playerOnly&&!blockingErrors.length&&!blockingResources.length){status='review';label='Player loaded, but no game screen has appeared yet'}
    else if(visual&&!blockingErrors.length&&!blockingResources.length){
      status='ready';
      label=(String(game.id)==='5'||game.url==='5-f.html')?'Sample level started':signals.players?'Player loaded (start the game if prompted)':signals.canvas+' canvas'+(signals.canvas===1?'':'es')+' rendered';
      var optionalCount=signals.errors.length+signals.failedResources.length;
      if(game.id==='490')label='Unity game rendered; headless audio/SDK diagnostics are nonblocking';else if(optionalCount)label+='; '+optionalCount+' non-blocking issue'+(optionalCount===1?'':'s');
    }else if(evidence){
      status='review';
      label=signals.startPrompts>0?'Game start screen appeared; verify gameplay':playerOnly?'Player loaded without a visible game screen; '+(blockingErrors.length+blockingResources.length)+' issue(s) to review':visual?'Game rendered; '+(blockingErrors.length+blockingResources.length)+' issue(s) to review':signals.graphics>0?'Game page graphics appeared; verify gameplay manually':signals.interactive>=3?'Game controls appeared without a detected render surface':'Game text appeared without a detected render surface';
    }else if(blockingErrors.length)label=blockingErrors[0]+(blockingResources.length?' · Resources failed: '+blockingResources.slice(0,3).join('; '):'')
    else if(blockingResources.length)label='Resources failed: '+blockingResources.slice(0,3).join('; ')
    else if(!signals.loaded||!loadEvent){status='review';label='Game page did not finish loading within '+Math.round(probeTimeoutMs/1000)+'s; check again'}
    else if(timedOut){status='review';label='No screen or player detected after '+Math.round(probeTimeoutMs/1000)+'s; check manually'}
    if((String(game.id)==='5'||game.url==='5-f.html')&&status==='ready'&&!levelStarted){status='review';label='Menu rendered; sample level did not start'}
    return{id:game.id,name:game.name,url:game.url,status:status,label:label,signals:{loaded:signals.loaded,canvas:signals.canvas,media:signals.media,players:signals.players,images:signals.images,graphics:signals.graphics,interactive:signals.interactive,startPrompts:signals.startPrompts,textChars:signals.textChars,loading:signals.loading,loadEvent:loadEvent,timedOut:timedOut},errors:signals.errors.slice(),failedResources:signals.failedResources.slice(),sourceMs:sourceMs,probeMs:probeMs,elapsedMs:Date.now()-started,game:game};
  }catch(error){var failure=String(error&&error.message||error).slice(0,220),transient=auditFailureIsTransient(error);return{id:game.id,name:game.name,url:game.url,status:transient?'review':'broken',label:transient?'Source fetch needs another check: '+failure:failure,signals:{loaded:false,canvas:0,media:0,players:0,images:0,graphics:0,interactive:0,textChars:0,loadEvent:loadEvent,timedOut:false},errors:[],failedResources:[],sourceMs:sourceMs,probeMs:probeMs,elapsedMs:Date.now()-started,game:game}}
  finally{if(frame){releaseGameDocumentUrls(frame);frame.remove()}}
}
async function runGameAudit(games=state.games,options){
  var timeoutMs=(options&&options.timeoutMs)||6000,concurrency=(options&&options.concurrency)||4;
  if(auditRun.running)return;
  var params=new URLSearchParams(location.search),saved=params.get('resume')==='1'?readSavedAudit():null,reportedTrouble=/gladihoppers|ovo 3 dimensions|jetpack joyride|gobble|ice dodo|boxing random|papa['’]s|\bvex\b/i;
  games=games.slice().sort(function(a,b){return Number(!reportedTrouble.test(a.name))-Number(!reportedTrouble.test(b.name))});
  if(saved&&saved.auditVersion!=='20261004-audit130')saved=null;
  var total=games.length,selectedIds=new Set(games.map(function(game){return String(game.id)})),priorResults=saved&&Array.isArray(saved.results)?saved.results.filter(function(result){return selectedIds.has(String(result.id))&&!isMinecraftGame(result)&&!isSoundboardGame(result)}):[],completedIds=new Set(priorResults.map(function(result){return String(result.id)}));
  if(priorResults.length)games=games.filter(function(game){return !completedIds.has(String(game.id))});else priorResults=[];
  auditRun.running=true;auditRun.stopRequested=false;auditRun.results=priorResults;auditRun.total=total;auditRun.completed=priorResults.length;auditRun.active=0;auditRun.startedAt=(saved&&saved.startedAt)||new Date().toISOString();auditRun.forcePersist=true;createAuditPanel();updateAuditPanel();
  var next=0;
  var worker=async function(){
    while(!auditRun.stopRequested){
      var index=next++;if(index>=games.length)return;
      var game=games[index];auditRun.active++;updateAuditPanel();
      var result;
      try{result=await inspectGame(game,timeoutMs)}
      catch(error){result={id:game.id,name:game.name,url:game.url,status:'review',label:'Audit probe failed unexpectedly: '+String(error&&error.message||error).slice(0,220),signals:{loaded:false,canvas:0,media:0,players:0,images:0,graphics:0,interactive:0,textChars:0,loadEvent:false,timedOut:false},errors:[],failedResources:[],sourceMs:0,probeMs:0,elapsedMs:0,game:game}}
      auditRun.results.push(result);auditRun.completed++;auditRun.active=Math.max(0,auditRun.active-1);updateAuditPanel();
    }
  };
  try{await Promise.all(Array.from({length:Math.min(concurrency,games.length)},worker))}
  finally{auditRun.running=false;updateAuditPanel()}
}

document.addEventListener('DOMContentLoaded',()=>{loadGames();if(new URLSearchParams(location.search).get('auditView')==='saved')showSavedAudit();$('#hinput').addEventListener('input',event=>{state.query=event.target.value;applyFilters()});document.querySelectorAll('.filter-chip[data-filter]').forEach(button=>button.addEventListener('click',()=>{state.view='home';state.filter=button.dataset.filter;setActiveView('home');setActiveFilter(state.filter);updateSection();applyFilters()}));document.querySelectorAll('.primary-nav [data-view]').forEach(button=>button.addEventListener('click',()=>updateView(button.dataset.view)));$('#homeLink').onclick=event=>{event.preventDefault();closeGame();updateView('home')};$('#viewerBack').onclick=closeGame;$('#viewerRefresh').onclick=()=>state.current&&loadGameDocument(state.current);$('#viewerFull').onclick=()=>setImmersiveMode(!$('#fw').classList.contains('immersive'));$('#viewerExitImmersive').onclick=()=>setImmersiveMode(false);$('#frame-retry').onclick=()=>state.current&&loadGameDocument(state.current);$('#surpriseButton').onclick=()=>{const pool=state.filtered.length?state.filtered:state.games;if(pool.length)playGame(pool[Math.floor(Math.random()*pool.length)])};document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.current){if($('#fw').classList.contains('immersive'))setImmersiveMode(false);else closeGame()}if(event.key==='/'&&document.activeElement!==$('#hinput')){event.preventDefault();$('#hinput').focus()}})});
document.addEventListener('DOMContentLoaded',setupSaveTransfer);
