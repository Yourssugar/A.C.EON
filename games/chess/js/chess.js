/* Twenty Words CHESS: меню, партия, интерфейс, персонаж Twenty Words, итоги.
   Правила rules.js, движок engine.js, режимы и уровни modes.js, часы clock.js,
   подсказки coach.js, игра по сети net.js (сам сервер в службе аккаунтов), доска board2d.js, фигуры pieces.js, тексты lang.js. */
(function(){
'use strict';

var R=window.ChessRules,E=window.Engine,A=window.Arcade,PC=window.ChessPieces,M=window.ChessModes;
var t=I18n.t,pick=I18n.pick;
var $=function(id){return document.getElementById(id);};
function pieceSvg(p){return PC.svg(p[1],p[0]);}
var VAL={P:1,N:3,B:3,R:5,Q:9,K:0};
var MODES=M.MODES;
var HISTORY_MAX=200,HISTORY_FULL=30;
/* картинки от Codex (фон, фигуры, портреты соперников): пока не выложены, false; тогда всё рисуется кодом */
var ART_READY=true,ART=new URL('../art/chess/',location.href).href;

/* ── хранилище: настройки, уровни, история, незаконченная партия ── */
Store.define('chess',{
  version:2,
  defaults:{
    settings:{level:'beginner',theme:'wood',view:'2d',side:'r',blitz:300,lclock:0,rotate:'auto',log:true,pieces:'art',pintime:600,pinside:'r'},
    rating:{adaptive:M.START,blitz:null},
    wins:{},history:[],game:null
  },
  legacy:function(raw,json){
    var o={settings:{},wins:{}},s=json('aceon_chess_settings');
    if(s)['level','theme','side'].forEach(function(k){if(s[k])o.settings[k]=s[k];});
    ['beginner','professional','aceon_professional','aceon_expert','aceon_grandmaster'].forEach(function(k){
      var w=parseInt(raw('aceon_chess_wins_'+k),10);if(w)o.wins[k]=w;
    });
    return o;
  },
  migrate:function(d){
    /* v1 -> v2: режим «Профи» заменён адаптивным */
    if(d.settings&&d.settings.level==='professional')d.settings.level='adaptive';
    if(d.game&&d.game.level==='professional')d.game.level='adaptive';
    return d;
  }
});
var DB=Store.get('chess');
var S=DB.settings;
if(S.level==='professional')S.level='adaptive';
if(!MODES[S.level])S.level='beginner';
if(S.theme!=='wood'&&S.theme!=='neon')S.theme='wood';
if(S.side!=='w'&&S.side!=='b'&&S.side!=='r')S.side='r';
if(S.blitz!==300&&S.blitz!==600)S.blitz=300;
if(S.lclock!==0&&S.lclock!==300&&S.lclock!==600)S.lclock=0;
if(S.rotate!=='auto'&&S.rotate!=='off')S.rotate='auto';
if(S.view!=='2d'&&S.view!=='3d')S.view='2d';
function has3d(){return !!(window.Board3D&&Board3D.supported());}
if(S.view==='3d'&&!has3d())S.view='2d';
if(!DB.rating.adaptive)DB.rating.adaptive=M.START;
function saveDB(){Store.save('chess');}

var G={
  st:R.startState(),human:'w',ai:'b',dead:true,sel:null,
  history:[],keys:[],uci:[],lastH:null,lastA:null,
  capByHuman:[],capByAi:[],start:0,gameId:0,thinking:false,promo:null,started:false,
  mode:'beginner',lvl:null,undoLeft:0,clock:null,coach:null,hint:null,evalW:null,
  result:null,lvlChange:null,msg:null,
  net:null,    // последний вид партии с сервера, если игра по сети
  bot:false,   // бот вместо соперника, который не нашёлся
  keep:false   // в сохранении лежит другая незаконченная партия, не затирать её
};
function mode(){return MODES[G.mode];}
function isLocal(){return mode().kind==='local';}
/* результат в режиме вдвоём хранится со стороны белых: win = победили белые */
function isNet(){return mode().kind==='net';}
function resKey(r){return isLocal()&&r!=='draw'?(r==='win'?'wWin':'bWin'):r;}
function sideName(c){return t(c==='w'?'side.w':'side.b');}
function show(id){$(id).classList.remove('hidden');}
function hide(id){$(id).classList.add('hidden');}

/* уровень соперника для режима (для фиксированных режимов null) */
function modeLevel(key){
  var m=MODES[key];
  if(m.kind==='adaptive'||m.kind==='training')return DB.rating.adaptive;
  if(m.kind==='blitz'){
    if(DB.rating.blitz==null)DB.rating.blitz=M.clamp(DB.rating.adaptive+m.offset);
    return DB.rating.blitz;
  }
  return null;
}
function modeBars(key){var L=modeLevel(key);return L==null?MODES[key].bars:M.levelBars(L);}

/* что получает Stockfish в этой партии */
function aiParams(){
  var m=mode();
  if(m.kind==='fixed')return {depth:m.depth,skill:m.skill,movetime:m.movetime,contempt:m.contempt||0};
  var p=M.levelParams(G.lvl);
  if(m.kind==='blitz')p.movetime=Math.min(p.movetime||2,2);   // в блице не дольше 2 с
  return p;
}

/* ── статус над доской: хранится ключами, чтобы переводиться при смене языка ── */
function msg(parts,cls){
  if(!Array.isArray(parts[0]))parts=[parts];
  G.msg={parts:parts,cls:cls===true?'check':(cls||'')};
  paintMsg();
}
function paintMsg(){
  if(!G.msg)return;
  var el=$('ch-msg');
  el.textContent=G.msg.parts.map(function(p){return t(p[0],p[1]);}).join(' / ');
  el.className=G.msg.cls;
}
function turnMsg(){
  if(isLocal()){msg(['msg.turn'+G.st.turn.toUpperCase()]);return;}
  if(isNet()){netMsg();return;}
  msg(['msg.turnSide',{side:sideName(G.human)}]);
}

/* ── персонаж ── */
var Bot=(function(){
  var root,statusEl,subEl,cur='idle',revert=null;
  function set(m){cur=m;root.className='mood-'+m;statusEl.textContent=pick('bot.'+m);}
  function sub(){subEl.textContent=t('lvl.'+G.mode)+(G.lvl!=null?' '+t('lvl.n',{n:G.lvl}):'');}
  return{
    init:function(){root=$('aceon-bot');statusEl=$('aceon-bot-status');subEl=$('aceon-bot-sub');},
    mode:function(){root.style.setProperty('--bot-accent',mode().accent);sub();},
    repaint:function(){set(cur);sub();},
    react:function(m){
      if(revert){clearTimeout(revert);revert=null;}
      set(m);
      if({moved:1,attack:1,hurt:1,check:1,aiChecked:1}[m]){
        revert=setTimeout(function(){if(cur===m)set(G.thinking?'thinking':'idle');},1700);
      }
    }
  };
})();

/* ════════ МЕНЮ ════════ */
function barsHtml(n){var h='';for(var i=0;i<5;i++)h+='<i class="'+(i<n?'on':'')+'"></i>';return h;}
function popRow(labelKey,valueHtml){return '<span class="pop-row"><span data-i18n="'+labelKey+'"></span><b>'+valueHtml+'</b></span>';}
function i18nSpan(key,vars){return '<span>'+t(key,vars)+'</span>';}

function modeStats(key){
  var list=DB.history.filter(function(h){return h.mode===key;});
  var w=list.filter(function(h){return h.res==='win';}).length;
  return {games:list.length,pct:list.length?Math.round(w/list.length*100):0};
}

function buildLevels(){
  var list=$('lvl-list');list.innerHTML='';
  M.KEYS.forEach(function(k){
    var m=MODES[k],L=modeLevel(k),bars=modeBars(k);
    var b=document.createElement('button');
    b.type='button';b.className='lvl-card';b.dataset.lvl=k;
    b.style.setProperty('--acc',m.accent);
    var rows='';
    if(m.kind==='fixed'){
      rows+=popRow('pop.depth',m.depth);
      rows+=popRow('pop.time',i18nSpan(m.movetime?'pop.long':'pop.fast'));
    }else{
      rows+=popRow('pop.level',L+' / '+M.MAX);
      if(m.kind!=='training'){var st=modeStats(k);rows+=popRow('pop.games',st.games)+popRow('pop.winrate',st.pct+'%');}
    }
    if(m.coach)rows+=popRow('pop.hints',i18nSpan('pop.yes'));
    if(m.clock)rows+=popRow('pop.clock',i18nSpan('pop.min',{n:S.blitz/60}));
    rows+=popRow('pop.undo',i18nSpan(m.undo===Infinity?'pop.unlimited':m.undo?'pop.undoN':'pop.no',{n:m.undo}));
    rows+=popRow('pop.strength','<span class="bars">'+barsHtml(bars)+'</span>');
    b.innerHTML=(ART_READY?'<img class="lvl-ava" alt="" src="'+ART+'opp_'+k+'.webp">':'')+
      '<span class="lvl-name"><span data-i18n="lvl.'+k+'"></span>'+(L!=null?'<small>'+t('lvl.n',{n:L})+'</small>':'')+'</span>'+
      '<span class="bars">'+barsHtml(bars)+'</span>'+
      '<span class="lvl-pop" role="tooltip">'+
        '<span class="pop-name" data-i18n="lvl.'+k+'"></span>'+
        '<span class="pop-desc" data-i18n="desc.'+k+'"></span>'+rows+
      '</span>';
    b.addEventListener('click',function(){S.level=k;saveDB();paintMenu();Sound.sfx('select');});
    list.appendChild(b);
  });
  I18n.apply(list);
}

/* с людьми: на одном устройстве, по PIN-коду, с тем, кто ищет соперника */
function buildFriends(){
  var list=$('friend-list');list.innerHTML='';
  function card(key,tag,rows,onClick){
    var b=document.createElement('button');
    b.type='button';b.className='lvl-card friend-card';b.dataset.lvl=key;
    b.style.setProperty('--acc',MODES[key].accent);
    b.innerHTML=
      '<span class="lvl-name"><span data-i18n="lvl.'+key+'"></span><small data-i18n="sub.'+key+'"></small></span>'+
      '<span class="fr-tag">'+tag+'</span>'+
      '<span class="lvl-pop" role="tooltip">'+
        '<span class="pop-name" data-i18n="lvl.'+key+'"></span>'+
        '<span class="pop-desc" data-i18n="desc.'+key+'"></span>'+rows+
      '</span>';
    b.addEventListener('click',onClick);
    list.appendChild(b);
  }
  card('local','2P',popRow('pop.undo',i18nSpan('pop.unlimited'))+
    popRow('pop.clock',i18nSpan(S.lclock?'pop.min':'pop.no',{n:S.lclock/60})),
    function(){S.level='local';saveDB();paintMenu();Sound.sfx('select');});
  card('pin','PIN','',function(){openPin();});
  card('online','WEB','',openFind);
  I18n.apply(list);
}

/* ════════ ПО СЕТИ ════════ */
var PIN_LEN=6,FIND_SEC=60,AVATARS=new URL('../../account/avatars/',location.href).href;
function note(id,code){
  var el=$(id);el.textContent=code?t('err.'+(I18n.t('err.'+code)==='err.'+code?'offline':code)):'';
  if(code){el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');}
}

/* окно PIN */
function openPin(pin){
  Sound.sfx('select');
  $('pin-input').value=pin||'';note('pin-note');
  pinStage(null);paintPin();show('pin-modal');
}
function pinStage(code){
  $('pin-setup').classList.toggle('hidden',!!code);
  $('pin-wait').classList.toggle('hidden',!code);
  $('pin-code').textContent=code||'';
  $('pin-close').textContent=t(code?'pin.cancel':'rep.close');
}
function paintPin(busy){
  $('pin-join').disabled=busy||$('pin-input').value.length!==PIN_LEN;
  $('pin-new').disabled=!!busy;
}
function pinAsk(request){
  note('pin-note');paintPin(true);
  request.then(function(v){paintPin();if(v.error)note('pin-note',v.error);});
}
function closePin(){
  hide('pin-modal');
  if(!Net.active()||isNet())return;
  Net.cancel().then(function(v){if(v.state==='playing'||v.state==='over')Net.leave();});
}
function copyPin(){
  var link=location.origin+location.pathname+'?pin='+$('pin-code').textContent;
  function done(){$('pin-note').textContent=t('pin.copied');}
  function byHand(){$('pin-note').textContent=link;}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(done,byHand);else byHand();
}

/* поиск: минуту ждём соперника, потом бот из адаптивного режима */
var findTimer=null,findEnd=0;
function openFind(){
  Sound.sfx('select');
  note('find-note');hide('report-modal');show('find-modal');
  findEnd=Date.now()+FIND_SEC*1000;
  clearInterval(findTimer);findTimer=setInterval(paintFind,250);paintFind();
  findAsk();
}
function findAsk(){
  Net.find().then(function(v){
    if(!findTimer){if(v.state==='waiting')Net.leave();return;}   // окно закрыли раньше ответа
    note('find-note',v.error);
    if(v.error==='offline')setTimeout(function(){if(findTimer&&!Net.active())findAsk();},3000);
  });
}
function paintFind(){
  var left=Math.max(0,findEnd-Date.now()),s=Math.ceil(left/1000);
  $('find-left').textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2);
  $('find-fill').style.transform='scaleX('+(left/FIND_SEC/1000).toFixed(3)+')';
  if(!left)findStop(playBot);
}
function closeFind(){clearInterval(findTimer);findTimer=null;hide('find-modal');}
/* соперник мог найтись в последний миг: тогда сервер вернёт партию, и она начнётся */
function findStop(then){
  clearInterval(findTimer);findTimer=null;
  if(!Net.active()){closeFind();then();return;}
  Net.cancel().then(function(v){
    if(v.state==='playing')return;
    Net.leave();closeFind();then();
  });
}
function playBot(){
  parkGame();
  startGame('adaptive',Math.random()<0.5?'w':'b',true);
}
/* своя незаконченная партия остаётся в сохранении, пока идёт другая */
function parkGame(){
  if(!G.started||G.dead||isNet())return;
  if(G.keep)abandonCheck();else saveGame();
}
function restoreLocal(){
  G.net=null;
  if(restoreGame())return;
  G.mode='beginner';G.lvl=null;G.started=false;G.dead=true;G.clock=null;G.keep=G.bot=false;
  paintGamePanel();
}

function oppName(){
  var o=G.net&&G.net.opp;
  return !o?t('net.opp'):o.nick||t('net.guest',{n:o.guest});
}
function netMsg(){
  var v=G.net,parts;
  if(!v||G.dead)return;
  var mine=G.st.turn===G.human;
  if(!Net.linked())parts=[['net.link']];
  else if(v.draw==='opp')parts=[['net.drawOffer']];
  else if(!v.opp.here)parts=[['net.away']];
  else if(!mine)parts=[['net.oppTurn']];
  else if(R.inCheck(G.st.board,G.st.turn))parts=[['msg.check']];
  else parts=[['msg.turnSide',{side:sideName(G.human)}]];
  msg(parts,!Net.linked()||v.draw==='opp'||!v.opp.here||(mine&&R.inCheck(G.st.board,G.st.turn)));
}
function paintNet(){
  var net=isNet()&&!!G.net,v=G.net;
  document.body.classList.toggle('mode-net',net);
  $('net-opp').classList.toggle('hidden',!net);
  $('ch-new').classList.toggle('hidden',net&&!G.dead);
  $('ch-draw').classList.toggle('hidden',!net||G.dead);
  $('ch-claim').classList.toggle('hidden',!net||G.dead||!v.claim);
  if(!net){$('rep-new').disabled=false;$('rep-new').querySelector('span').textContent=t(G.bot?'find.again':'game.new');return;}
  var o=v.opp,name=oppName(),pic=$('net-ava');
  $('net-opp').classList.toggle('on',o.here);
  $('net-name').textContent=name;
  $('net-link').textContent=t(o.here?'net.here':'net.gone');
  if(pic.dataset.of!==name+o.avatar){
    pic.dataset.of=name+o.avatar;pic.textContent=o.nick?o.nick.charAt(0).toUpperCase():'?';
    if(/^[a-z-]{1,24}$/.test(o.avatar||'')){
      var im=new Image();im.alt='';im.onload=function(){pic.textContent='';pic.appendChild(im);};im.src=AVATARS+o.avatar+'.webp';
    }
  }
  $('ch-draw').textContent=t(v.draw==='opp'?'net.drawTake':v.draw==='me'?'net.drawSent':'net.draw');
  $('ch-draw').disabled=v.draw==='me';$('ch-draw').classList.toggle('sel',v.draw==='opp');
  document.querySelector('#ch-clocks .clk-ai span').textContent=name;
  /* реванш, а если случайный соперник ушёл, сразу новый поиск */
  var gone=!o.here||!Net.active();
  $('rep-new').disabled=v.again==='me'&&!gone||gone&&!v.online;
  $('rep-new').querySelector('span').textContent=t(gone?(v.online?'find.again':'net.left'):v.again==='me'?'net.againSent':v.again==='opp'?'net.againTake':'net.again');
}
function onNewGame(){
  if(isNet()){
    if(!G.dead)return;
    if(Net.active()&&G.net.opp.here){Net.act('rematch');return;}
    if(!G.net.online)return;
    Net.leave();
  }else if(!G.bot){newGame();return;}
  openFind();
}

/* новый вид партии с сервера. Приходит после каждого события и просто раз в 15 секунд */
function onNet(v){
  if(v.state==='waiting'){
    if(!v.online){pinStage(v.pin);show('pin-modal');}
    return;
  }
  var fresh=!G.net||G.net.game!==v.game||G.net.round!==v.round;
  if(fresh){
    if(v.state==='over'&&!isNet()){Net.leave();return;}   // партия кончилась, пока страница была закрыта
    if(!isNet())parkGame();
    closeFind();hide('pin-modal');
    G.net=v;
    resetGame(v.online?'online':'pin',v.side,null);
    G.keep=true;
    if(v.moves.length)replay(v.moves);else{A.trackPlay();Sound.sfx('check');}
    render();showScreen('game');
    if(!v.moves.length)render({deal:true});
  }
  G.net=v;
  if(!fresh)netMoves(v.moves);
  var old=G.clock;G.clock=null;if(old)old.stop();
  if(v.clock){
    G.clock=ChessClock(v.clock,paintClocks,function(){});   // время судит сервер
    if(v.run&&v.state==='playing')G.clock.start(v.run);
  }
  if(fresh)paintGamePanel();
  paintClocks();
  if(v.state==='over'&&!G.dead){
    G.promo=null;hide('promo-modal');resetResign();
    finish({result:v.reason==='aborted'?'abort':!v.winner?'draw':v.winner===G.human?'win':'lose',reason:'reason.'+v.reason});
  }else netMsg();
  paintNet();
}
function netMoves(list){
  var n=G.uci.length,same=G.uci.every(function(m,i){return i>=list.length||m===list[i];});
  if(same&&n===list.length+1&&G.sending)return;              // свой ход ещё в пути
  if(!same||n>list.length){replay(list);render();return;}
  for(var i=n;i<list.length;i++){
    var mv=R.fromUCI(G.st,list[i]);
    if(i<list.length-1)record(mv);else play(mv);
  }
}
function netMove(mv){
  var ply=G.uci.length-1;
  G.sending=true;
  Net.act('move',{move:R.toUCI(mv),ply:ply}).then(function(){G.sending=false;});
  netMsg();
}
function onLost(){
  if(G.net&&isNet()){
    if(!G.dead)finish({result:'abort',reason:'reason.lost'});
    paintNet();return;
  }
  if(!$('pin-modal').classList.contains('hidden')){pinStage(null);note('pin-note','offline');}
  if(findTimer)findAsk();
}
/* уйти в меню: из партии по сети это сдача, поэтому второе нажатие подтверждает */
function toMenu(){
  if(isNet()){
    if(!G.dead&&!confirmed($('ch-menu').querySelector('span'),'game.menu'))return;
    Net.leave();restoreLocal();
  }else if(G.dead&&(G.keep||G.bot))restoreLocal();
  clearTimeout(reportTimer);hide('report-modal');showScreen('menu');
}

/* превью: кусок доски в выбранной теме */
var PREVIEW=[['bR',null,'bK',null],['bP','bP',null,'bN'],[null,'wB',null,null],['wP',null,'wQ','wK']];
function buildPreview(){
  var h='';
  for(var r=0;r<4;r++)for(var c=0;c<4;c++){
    var p=PREVIEW[r][c];
    h+='<div class="ch-cell '+((r+c)%2===0?'ch-light':'ch-dark')+'">'+(p?'<div class="ch-pw">'+pieceSvg(p)+'</div>':'')+'</div>';
  }
  $('preview-board').innerHTML=h;
  $('ico-w').innerHTML=PC.svg('K','w');
  $('ico-b').innerHTML=PC.svg('K','b');
}

function paintMenu(){
  buildLevels();buildFriends();
  document.querySelectorAll('.lvl-card').forEach(function(b){b.classList.toggle('sel',b.dataset.lvl===S.level);});
  ['view','theme','side','blitz','lclock','rotate','pieces','pintime','pinside'].forEach(function(k){
    document.querySelectorAll('#seg-'+k+' .seg-btn').forEach(function(b){b.classList.toggle('sel',b.dataset.v===String(S[k]));});
  });
  var local=S.level==='local';
  $('opt-blitz').classList.toggle('hidden',S.level!=='blitz');
  $('opt-lclock').classList.toggle('hidden',!local);
  $('opt-rotate').classList.toggle('hidden',!local);
  $('opt-side').classList.toggle('hidden',local);
  setTheme(S.theme);usePieces();
  $('opt-pieces').classList.toggle('hidden',!ART_READY);
  $('preview').classList.toggle('tilt',S.view==='3d');
  $('tag-view').textContent=S.view.toUpperCase();
  $('tag-theme').textContent=t('theme.'+S.theme);
  $('btn-continue').classList.toggle('hidden',!(G.started&&!G.dead&&G.history.length));
}
/* набор фигур: SVG (рисуется кодом) или картинки; превью перерисовывается */
var piecesNow='';
function usePieces(){
  var k=ART_READY&&S.pieces==='art'?'art':'svg';
  if(k===piecesNow)return;piecesNow=k;
  PC.setArt(k==='art'?ART+'pieces/':null);
  buildPreview();
  if(document.body.classList.contains('screen-game')&&G.st)render();
}
function setTheme(th){
  document.body.classList.remove('theme-wood','theme-neon');
  document.body.classList.add('theme-'+th);
}
function bindSeg(key){
  document.querySelectorAll('#seg-'+key+' .seg-btn').forEach(function(b){
    b.addEventListener('click',function(){
      if(b.classList.contains('soon')){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return;}
      S[key]=key==='blitz'||key==='lclock'||key==='pintime'?parseInt(b.dataset.v,10):b.dataset.v;saveDB();paintMenu();Sound.sfx('select');
      if(key==='view'&&S.view==='3d'&&has3d())Board3D.load().catch(function(){});   // three.js качается, пока игрок в меню
    });
  });
}

function showScreen(name){
  document.body.classList.toggle('screen-menu',name==='menu');
  document.body.classList.toggle('screen-game',name==='game');
  if(name==='menu'){
    if(G.clock&&G.clock.running())G.clock.stop();   // в меню часы стоят
    paintMenu();
  }else useView(S.view);
  Sound.music(name==='menu'?'menu':'game');
  window.scrollTo(0,0);
}

/* ════════ ПАРТИЯ ════════ */
function resetGame(modeKey,human,lvl){
  E.newGame();
  G.gameId++;
  G.mode=modeKey;G.lvl=lvl;
  G.st=R.startState();G.dead=false;G.sel=null;G.promo=null;G.thinking=false;G.result=null;G.endTime=null;G.lvlChange=null;
  G.history=[];G.keys=[R.positionKey(G.st)];G.uci=[];
  G.lastH=G.lastA=null;G.capByHuman=[];G.capByAi=[];G.start=Date.now();
  G.human=human;G.ai=R.opp(human);G.viewSide='w';clearTimeout(flipTimer);
  G.keep=G.bot=G.sending=false;if(!isNet())G.net=null;
  G.undoLeft=mode().undo;G.coach=null;G.hint=null;G.evalW=null;
  if(G.clock)G.clock.stop();
  G.clock=null;
  G.started=true;
  clearTimeout(reportTimer);hide('report-modal');hide('promo-modal');resetResign();
  paintGamePanel();paintEval();
  Bot.mode();Bot.react('idle');
}
function newGame(){
  abandonCheck();
  var local=MODES[S.level].kind==='local';
  startGame(S.level,local?'w':S.side==='r'?(Math.random()<0.5?'w':'b'):S.side,false);
}
/* bot: бот вместо соперника, который не нашёлся */
function startGame(key,human,bot){
  var local=MODES[key].kind==='local';
  resetGame(key,human,modeLevel(key));
  G.bot=bot;G.keep=bot&&!!DB.game;
  if(mode().clock)G.clock=makeClock({w:S.blitz*1000,b:S.blitz*1000});
  else if(local&&S.lclock)G.clock=makeClock({w:S.lclock*1000,b:S.lclock*1000});
  paintGamePanel();
  saveGame();
  render();
  showScreen('game');
  render({deal:true});
  A.trackPlay();
  /* часы и первый ход бота ждут, пока фигуры встанут на доску; игрок может ходить сразу */
  var id=G.gameId,wait=view.dealing?view.dealing():0;
  function untouched(){return id===G.gameId&&!G.dead&&!G.uci.length;}
  if(G.clock)setTimeout(function(){if(untouched()&&!G.clock.running()&&document.body.classList.contains('screen-game'))G.clock.start(G.st.turn);},wait);
  if(!local&&G.st.turn===G.ai){
    msg([bot?'net.noBot':'msg.aiFirst']);
    setTimeout(function(){if(untouched()&&!G.thinking)aiMove();},Math.max(bot?2500:500,wait+150));
  }
  else if(bot)msg([['net.noBot'],['msg.turnSide',{side:sideName(G.human)}]]);
  else{turnMsg();coachBefore();}
}
/* брошенная партия в адаптивных режимах засчитывается как поражение,
   иначе уровень можно было бы держать низким, просто начиная заново */
function abandonCheck(){
  if(!G.started||G.dead)return;
  var k=mode().kind;
  if((k==='adaptive'||k==='blitz')&&G.uci.length>=4){
    G.dead=true;G.endTime=Date.now();E.cancel();
    if(G.clock)G.clock.stop();
    recordResult({result:'lose',reason:'reason.abandoned'});
  }
}

function paintGamePanel(){
  var m=mode(),local=isLocal(),net=isNet();
  document.body.classList.toggle('mode-local',local);
  $('game-lvl-name').textContent=t('lvl.'+G.mode)+(G.lvl!=null?' '+t('lvl.n',{n:G.lvl}):'');
  $('game-lvl-bars').innerHTML=local||net?'':barsHtml(G.lvl!=null?M.levelBars(G.lvl):m.bars);
  $('game-lvl-bars').style.setProperty('--acc',m.accent);
  $('ch-side').textContent=local?t('game.local2p'):t('game.you',{side:sideName(G.human)});
  $('ch-undo').classList.toggle('hidden',!m.undo);
  $('ch-hint').classList.toggle('hidden',!m.coach);
  $('ch-clocks').classList.toggle('hidden',!G.clock);
  $('ch-eval').classList.toggle('hidden',!m.coach);
  /* подписи часов и взятых: в игре вдвоём белые и чёрные вместо «вы» и «ИИ» */
  function label(el,key){el.dataset.i18n=key;el.textContent=t(key);}
  label(document.querySelector('#ch-clocks .clk-you span'),local?'side.w':'clock.you');
  label(document.querySelector('#ch-clocks .clk-ai span'),local?'side.b':net?'net.opp':'clock.ai');
  label($('cap-lbl-you'),local?'cap.byW':'cap.you');
  label($('cap-lbl-ai'),local?'cap.byB':net?'net.opp':'cap.ai');
  paintNet();
  paintUndo();paintClocks();paintViewBtn();
  fitBoard();
}
function paintUndo(){
  var b=$('ch-undo');
  b.textContent=G.undoLeft===Infinity?t('game.undoInf'):t('game.undo',{n:G.undoLeft});
  b.disabled=!canUndo();
}

/* ── сохранение партии: хватает списка ходов, всё остальное восстанавливается повтором ── */
function saveGame(){
  if(isNet()||G.keep)return;
  DB.game=G.dead||!G.started?null:{
    level:G.mode,human:G.human,lvl:G.lvl,uci:G.uci.slice(),elapsed:Date.now()-G.start,
    undoLeft:G.undoLeft===Infinity?-1:G.undoLeft,
    clock:G.clock?G.clock.snapshot():null,
    q:G.history.map(function(h){return h.q||0;})
  };
  saveDB();
}
function restoreGame(){
  var sv=DB.game;
  if(!sv||!MODES[sv.level]||(sv.human!=='w'&&sv.human!=='b')||!Array.isArray(sv.uci))return false;
  var lvl=sv.lvl!=null?sv.lvl:modeLevel(sv.level);
  resetGame(sv.level,sv.human,lvl);
  if(!replay(sv.uci)||gameResult()){DB.game=null;saveDB();G.started=false;G.dead=true;return false;}
  (sv.q||[]).forEach(function(q,i){if(q&&G.history[i])G.history[i].q=q;});
  if(sv.undoLeft!=null)G.undoLeft=sv.undoLeft<0?Infinity:sv.undoLeft;
  if(sv.clock)G.clock=makeClock(sv.clock);
  else if(mode().clock)G.clock=makeClock({w:S.blitz*1000,b:S.blitz*1000});
  if(isLocal()&&S.rotate==='auto')G.viewSide=G.st.turn;
  G.start=Date.now()-(sv.elapsed||0);
  paintGamePanel();
  render();
  if(isLocal()||G.st.turn===G.human)turnMsg();
  return true;
}
function continueGame(){
  showScreen('game');
  if(G.dead)return;
  if(G.clock)G.clock.start(G.st.turn);
  if(isLocal())return;
  if(G.st.turn===G.ai&&!G.thinking)aiMove();
  else if(G.st.turn===G.human&&mode().coach&&!G.coach)coachBefore();
}

/* записать ход в партию (без картинки и звука; так же восстанавливается сохранение) */
function record(mv){
  var before=G.st,mover=before.turn,captured=before.board[mv.tr][mv.tc];
  if(mv.enPassant)captured=before.board[mv.r][mv.tc];
  var after=R.applyMove(before,mv);
  G.st=after;
  G.history.push({text:R.moveText(before,mv,after),side:mover});
  G.uci.push(R.toUCI(mv));
  G.keys.push(R.positionKey(after));
  if(captured)(mover===G.human?G.capByHuman:G.capByAi).push(captured);
  var last={r:mv.r,c:mv.c,tr:mv.tr,tc:mv.tc};
  if(mover===G.human)G.lastH=last;else G.lastA=last;
  G.sel=null;
  return {captured:captured,check:R.inCheck(after.board,after.turn)};
}
/* партия заново по списку ходов (восстановление и отмена хода) */
function replay(list){
  var keep=G.history;
  G.st=R.startState();G.history=[];G.keys=[R.positionKey(G.st)];G.uci=[];
  G.lastH=G.lastA=null;G.capByHuman=[];G.capByAi=[];G.sel=null;
  for(var i=0;i<list.length;i++){
    var mv=R.fromUCI(G.st,list[i]);
    if(!mv)return false;
    record(mv);
    if(keep[i]&&keep[i].q)G.history[i].q=keep[i].q;
  }
  return true;
}
/* ход любой стороны: запись, сохранение, часы, анимация, звук */
function play(mv,opts){
  var info=record(mv);
  G.hint=null;
  if(G.clock&&!G.dead&&(!isNet()||G.clock.running()))G.clock.start(G.st.turn);
  saveGame();
  var slides=opts&&opts.noSlide?[]:[[mv.r,mv.c,mv.tr,mv.tc]];
  if(mv.castle){var home=mv.r;slides.push(mv.castle==='K'?[home,7,home,5]:[home,0,home,3]);}
  render({slides:slides,burst:info.captured?[mv.tr,mv.tc]:null,
    drop:slides.length&&!(opts&&opts.noSlide)?null:[mv.tr,mv.tc],
    taken:info.captured?{p:info.captured,r:mv.enPassant?mv.r:mv.tr,c:mv.tc,dr:mv.tr-mv.r,dc:mv.tc-mv.c}:null,
    promo:mv.promo?R.opp(G.st.turn)+'P':null});
  Sound.sfx(info.check?'check':info.captured?'capture':'move');
  return {captured:!!info.captured,check:info.check};
}

/* ── конец партии ── */
function gameResult(){
  var st=G.st,moves=R.allLegal(st);
  if(!moves.length){
    if(R.inCheck(st.board,st.turn))return{result:st.turn===G.human?'lose':'win',reason:'reason.mate'};
    return{result:'draw',reason:'reason.stalemate'};
  }
  if(R.insufficient(st.board))return{result:'draw',reason:'reason.insufficient'};
  if(st.halfmove>=100)return{result:'draw',reason:'reason.fifty'};
  var key=G.keys[G.keys.length-1],n=0;
  for(var i=0;i<G.keys.length;i++)if(G.keys[i]===key)n++;
  if(n>=3)return{result:'draw',reason:'reason.repetition'};
  return null;
}
/* может ли сторона вообще поставить мат: нет, если у неё только король или король с одной лёгкой фигурой */
function canMate(color){
  var minors=0,b=G.st.board;
  for(var r=0;r<8;r++)for(var c=0;c<8;c++){
    var p=b[r][c];if(!p||p[0]!==color)continue;
    if(p[1]==='P'||p[1]==='R'||p[1]==='Q')return true;
    if(p[1]==='N'||p[1]==='B')minors++;
  }
  return minors>=2;
}
/* история и уровень: всё, что меняется после партии */
function recordResult(res){
  DB.history.push({t:Date.now(),mode:G.mode,lvl:G.lvl,res:res.result,reason:res.reason,plies:G.uci.length,human:G.human,uci:G.uci.join(' ')});
  if(DB.history.length>HISTORY_MAX)DB.history=DB.history.slice(-HISTORY_MAX);
  for(var i=0;i<DB.history.length-HISTORY_FULL;i++)delete DB.history[i].uci;
  var k=mode().kind;
  if(k==='adaptive'||k==='blitz'){
    var recent=DB.history.filter(function(h){return h.mode===G.mode;}).map(function(h){return M.score(h.res);});
    var from=G.lvl,to=M.nextLevel(from,res.result,recent);
    DB.rating[k==='adaptive'?'adaptive':'blitz']=to;
    G.lvlChange={from:from,to:to};
  }
  if(res.result==='win'&&!isLocal())DB.wins[G.mode]=(DB.wins[G.mode]||0)+1;
  if(!G.keep)DB.game=null;
  saveDB();
}
var reportTimer=null;
function finish(res){
  if(G.dead)return;
  G.dead=true;G.thinking=false;G.result=res;G.endTime=Date.now();G.hint=null;E.cancel();
  if(G.clock)G.clock.stop();
  if(res.result!=='abort')recordResult(res);
  var local=isLocal();
  msg([['res.'+(isNet()&&res.result==='lose'?'netLose':resKey(res.result))],[res.reason]],res.result==='lose'&&!local);
  Bot.react(res.result==='win'?'lose':res.result==='lose'?'win':'draw');
  Sound.duck(0.25,2600);
  if(res.result!=='abort')setTimeout(function(){Sound.sfx(local&&res.result!=='draw'?'win':res.result);},350);
  /* король проигравшего падает, итоги ждут, пока он упадёт */
  var k=fallenKing(),falls=k!=null&&view.topple&&view.topple(k>>3,k&7,450);
  clearTimeout(reportTimer);reportTimer=setTimeout(showReport,falls?1500:650);
  paintUndo();paintNet();
}

/* клетка короля, который проиграл матом или сдался; иначе null */
function fallenKing(){
  var res=G.result;
  if(!G.dead||!res||(res.reason!=='reason.mate'&&res.reason!=='reason.resigned')||(res.result!=='win'&&res.result!=='lose'))return null;
  var k=R.findKing(G.st.board,res.result==='win'?G.ai:G.human);
  return k[0]*8+k[1];
}

/* ── часы (блиц) ── */
function makeClock(times){return ChessClock(times,paintClocks,onFlag);}
function onFlag(color){
  if(G.dead)return;
  var other=R.opp(color);
  var draw=!canMate(other);
  if(color===G.human)finish({result:draw?'draw':'lose',reason:draw?'reason.timeDraw':'reason.time'});
  else finish({result:draw?'draw':'win',reason:draw?'reason.timeDraw':'reason.time'});
}
function paintClocks(){
  var box=$('ch-clocks');if(!G.clock){return;}
  var run=G.clock.running();
  [['you',G.human],['ai',G.ai]].forEach(function(x){
    var el=box.querySelector('.clk-'+x[0]),ms=G.clock.left(x[1]);
    el.querySelector('b').textContent=ChessClock.format(ms);
    el.classList.toggle('on',run===x[1]);
    el.classList.toggle('low',ms<20000);
  });
}

/* ── ход игрока: клик или перетаскивание ── */
function canAct(){return !G.dead&&!G.promo&&G.started&&(isLocal()||G.st.turn===G.human);}
function legalTo(r,c,tr,tc){
  return R.legal(G.st,r,c).filter(function(m){return m.tr===tr&&m.tc===tc;})[0]||null;
}
function ownMovable(r,c){
  var p=G.st.board[r][c];
  return !!p&&p[0]===G.st.turn&&R.legal(G.st,r,c).length>0;
}
/* opts.noSlide: фигуру уже перенесли рукой, ехать ей не нужно */
function tryHumanMove(r,c,tr,tc,opts){
  var mv=legalTo(r,c,tr,tc);if(!mv)return false;
  G.sel=null;
  if(R.isPromotion(G.st,mv)){render();askPromotion(mv,opts);return true;}
  humanMove(mv,opts);return true;
}
function humanMove(mv,opts){
  var before=G.coach&&G.coach.ply===G.uci.length?G.coach.cp:null;
  var info=play(mv,opts);
  paintUndo();
  if(isNet()){netMove(mv);return;}   // мат, ничью и время объявит сервер
  var res=gameResult();
  if(res){finish(res);return;}
  if(isLocal()){
    if(info.check)msg([['msg.checkShort'],['msg.turn'+G.st.turn.toUpperCase()]],true);else turnMsg();
    autoFlip();
    return;
  }
  if(info.check)Bot.react('aiChecked');else if(info.captured)Bot.react('hurt');
  if(mode().coach){coachAfter(before);return;}
  setTimeout(aiMove,(info.captured||info.check)?750:450);   // сначала доигрывает анимация своего хода
}

/* вдвоём: доска поворачивается к тому, чей ход, после того как фигура доехала */
var flipTimer=null;
function autoFlip(){
  clearTimeout(flipTimer);
  if(!isLocal()||S.rotate!=='auto')return;
  flipTimer=setTimeout(function(){
    if(!isLocal()||G.viewSide===G.st.turn)return;
    G.viewSide=G.st.turn;render();
  },800);
}

var drag=null;   // {r,c,x,y,wasSel,moving,ghost,size}
var orbitTap=null;   // 3D: касание пустого места, если палец не сдвинулся, это просто снятие выбора
/* В 3D палец, поставленный не на свою фигуру и не на клетку хода, крутит камеру. */
function onDown(e){
  if(e.isPrimary===false||(view.gesturing&&view.gesturing()))return;
  if(e.button!==undefined&&e.button!==0){if(view.orbitStart)view.orbitStart(e);return;}
  var list=view.squaresAt?view.squaresAt(e.clientX,e.clientY):[view.squareAt(e.clientX,e.clientY)].filter(Boolean);
  if(list.length&&canAct()){
    /* первая по лучу клетка, где можно сходить или взять свою фигуру */
    var own=null;
    for(var i=0;i<list.length&&!own;i++){
      var q=list[i];
      if(G.sel&&!(G.sel.r===q.r&&G.sel.c===q.c)&&legalTo(G.sel.r,G.sel.c,q.r,q.c)){tryHumanMove(G.sel.r,G.sel.c,q.r,q.c);return;}
      if(ownMovable(q.r,q.c))own=q;
    }
    if(own){
      var r=own.r,c=own.c;
      var wasSel=!!(G.sel&&G.sel.r===r&&G.sel.c===c);
      if(!wasSel){G.sel={r:r,c:c};render();Sound.sfx('select');}
      drag={r:r,c:c,x:e.clientX,y:e.clientY,wasSel:wasSel,moving:false,ghost:null,size:0};
      if(window.PointerEvent&&view.el.setPointerCapture)view.el.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
  }
  if(view.orbitStart){
    orbitTap={x:e.clientX,y:e.clientY};
    view.orbitStart(e);e.preventDefault();
    return;
  }
  if(G.sel){G.sel=null;render();}
}
function onMove(e){
  if(view.orbiting&&view.orbiting()){
    if(orbitTap&&Math.hypot(e.clientX-orbitTap.x,e.clientY-orbitTap.y)>=5)orbitTap=null;
    view.orbitMove(e);return;
  }
  if(!drag)return;
  if(!drag.moving){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    if(!G.st.board[drag.r][drag.c]){drag=null;return;}
    drag.moving=true;
    if(view.dragStart)view.dragStart(drag.r,drag.c);
    else{
      var size=view.cellSize();
      var g=document.createElement('div');g.id='ch-drag';
      g.style.width=g.style.height=size+'px';
      g.innerHTML=pieceSvg(G.st.board[drag.r][drag.c]);
      document.body.appendChild(g);
      drag.ghost=g;drag.size=size;
      view.lift(drag.r,drag.c,true);
    }
  }
  if(view.dragMove)view.dragMove(e.clientX,e.clientY);
  else drag.ghost.style.transform='translate('+(e.clientX-drag.size/2)+'px,'+(e.clientY-drag.size/2)+'px)';
  var sq=view.squareAt(e.clientX,e.clientY,true);
  view.over(sq?sq.r:null,sq?sq.c:null);
}
function onUp(e){
  if(view.orbiting&&view.orbiting()){
    view.orbitEnd();
    if(orbitTap&&G.sel){G.sel=null;render();}
    orbitTap=null;return;
  }
  if(!drag)return;
  var d=drag;drag=null;
  if(d.ghost)d.ghost.remove();
  if(view.dragEnd)view.dragEnd();
  if(d.moving){
    var sq=view.squareAt(e.clientX,e.clientY,true);
    if(sq&&!(sq.r===d.r&&sq.c===d.c)&&tryHumanMove(d.r,d.c,sq.r,sq.c,{noSlide:true}))return;
    render(d.ghost?{back:{r:d.r,c:d.c,x:e.clientX,y:e.clientY}}:null);
    return;
  }
  if(d.wasSel){G.sel=null;render();}
}
function onCancel(){
  if(view.orbiting&&view.orbiting())view.orbitEnd();
  orbitTap=null;
  if(!drag)return;
  if(drag.ghost)drag.ghost.remove();
  if(view.dragEnd)view.dragEnd();
  drag=null;render();
}

/* превращение пешки */
function askPromotion(mv,opts){
  G.promo=mv;
  var row=$('ch-promo-row');row.innerHTML='';
  [['q','Q'],['r','R'],['b','B'],['n','N']].forEach(function(d){
    var b=document.createElement('button');
    b.className='ch-promo-btn';
    b.innerHTML=PC.svg(d[1],G.st.turn);
    b.addEventListener('click',function(){
      hide('promo-modal');
      var m=G.promo;G.promo=null;
      if(!m)return;
      m.promo=d[0];humanMove(m,opts);
    });
    row.appendChild(b);
  });
  show('promo-modal');
}

/* ── отмена хода ── */
function canUndo(){
  if(G.dead||!G.started||G.promo||!mode().undo||G.undoLeft<=0)return false;
  if(isLocal())return G.history.length>0;
  return G.history.some(function(h){return h.side===G.human;});
}
function onUndo(){
  if(!canUndo())return;
  /* ход ИИ ещё не сделан: убрать только свой; иначе свой и ответ ИИ */
  var n=isLocal()||G.st.turn===G.ai?1:2;
  G.gameId++;E.cancel();G.thinking=false;G.coach=null;G.hint=null;
  replay(G.uci.slice(0,G.uci.length-n));
  if(G.undoLeft!==Infinity)G.undoLeft--;
  saveGame();
  render();paintUndo();
  msg(['msg.undone']);
  if(isLocal()){clearTimeout(flipTimer);if(S.rotate==='auto')G.viewSide=G.st.turn;render();}
  Bot.react('idle');
  Sound.sfx('select');
  coachBefore();
}

/* ── обучение: оценка позиции, подсказка, оценка хода ── */
function setEval(cpSideToMove,sideToMove){
  if(cpSideToMove==null)return;
  G.evalW=sideToMove==='w'?cpSideToMove:-cpSideToMove;
  paintEval();
}
function paintEval(){
  var box=$('ch-eval');
  if(!mode().coach||G.evalW==null){box.style.setProperty('--w','50%');box.querySelector('b').textContent='0.0';return;}
  var cp=Math.max(-2000,Math.min(2000,G.evalW));
  var w=50+50*(2/(1+Math.exp(-cp/350))-1);      // плавная шкала: перевес в пару пешек уже заметен
  box.style.setProperty('--w',w.toFixed(1)+'%');
  var txt=Math.abs(G.evalW)>=9000?'M':(G.evalW>0?'+':'')+(G.evalW/100).toFixed(1);
  box.querySelector('b').textContent=txt;
}
/* в начале хода игрока: лучший ход и оценка (для подсказки и для оценки его хода) */
function coachBefore(){
  if(!mode().coach||G.dead||G.st.turn!==G.human)return;
  var ply=G.uci.length,id=G.gameId;
  G.coach={ply:ply,best:null,cp:null};
  Coach.analyse(G.uci.slice(),function(res){
    if(id!==G.gameId||!G.coach||G.coach.ply!==ply||!res)return;
    G.coach.best=res.best;G.coach.cp=res.cp;
    setEval(res.cp,G.human);
    if(G.hintWanted){G.hintWanted=false;showHint();}
  });
}
/* после хода игрока: насколько ход хорош, потом отвечает ИИ */
function coachAfter(before){
  var id=G.gameId,ply=G.uci.length;
  E.cancel();   // подсказка могла ещё считаться
  msg(['msg.analysing']);
  Coach.analyse(G.uci.slice(),function(res){
    if(id!==G.gameId||G.dead)return;
    if(res){
      var after=-res.cp;   // оценка была со стороны ИИ
      setEval(res.cp,G.ai);
      var q=Coach.classify(before,after);
      if(q&&G.history[ply-1]){G.history[ply-1].q=q;renderLog();saveGame();}
      if(q)msg(['q.'+q],'q-'+q);
    }
    setTimeout(aiMove,350);
  });
}
function showHint(){
  if(!G.coach||!G.coach.best){G.hintWanted=true;msg(['msg.analysing']);return;}
  var mv=R.fromUCI(G.st,G.coach.best);if(!mv)return;
  G.hint={r:mv.r,c:mv.c,tr:mv.tr,tc:mv.tc};
  var after=R.applyMove(G.st,mv);
  msg(['msg.hint',{move:R.moveText(G.st,mv,after)}],'q-hint');
  render();
  Sound.sfx('select');
}
function onHint(){if(canAct()&&mode().coach)showHint();}

/* ── ход ИИ ── */
function aiMove(){
  if(G.dead||isLocal()||isNet()||G.st.turn!==G.ai)return;
  var id=G.gameId,m=mode(),P=aiParams();
  G.thinking=true;Bot.react('thinking');
  function stillValid(){return id===G.gameId&&!G.dead&&G.st.turn===G.ai;}
  function apply(mv,local){
    if(!stillValid())return;
    G.thinking=false;
    var info=play(mv);
    paintUndo();
    var res=gameResult();
    if(res){finish(res);return;}
    if(info.check)msg(['msg.check'],true);
    else if(local)msg(['msg.local']);
    else turnMsg();
    Bot.react(info.check?'check':info.captured?'attack':'moved');
    coachBefore();
  }
  function onBest(uci){
    if(!stillValid())return;
    var mv=R.fromUCI(G.st,uci);
    if(!mv){apply(localMove(),true);return;}
    apply(mv);
  }
  function search(){
    if(!stillValid())return;
    msg([m.think]);
    var ok=E.go({moves:G.uci,depth:P.depth,movetime:P.movetime,skill:P.skill,contempt:P.contempt,
      onDepth:function(d){if(stillValid())msg([[m.think],['msg.depth',{d:d}]]);}},onBest);
    if(!ok)fallback();
  }
  function fallback(){
    if(!stillValid())return;
    msg(['msg.offline']);
    setTimeout(function(){apply(localMove(),true);},300);
  }
  if(E.isReady())search();
  else{msg(['msg.loading']);E.load(search,fallback);}
}

/* запасной ИИ, если Stockfish не загрузился */
function localMove(){
  var st=G.st,all=R.allLegal(st);
  if(G.mode==='beginner'||(G.lvl!=null&&G.lvl<6)){
    var caps=all.filter(function(m){return st.board[m.tr][m.tc];});
    return (caps.length&&Math.random()<0.7)?caps[Math.random()*caps.length|0]:all[Math.random()*all.length|0];
  }
  var sign=st.turn==='w'?1:-1,best=[],bestV=-Infinity;
  function ab(s,d,a,b){
    var ms=R.allLegal(s);
    if(!ms.length)return R.inCheck(s.board,s.turn)?(s.turn==='w'?-1e6-d:1e6+d):0;
    if(d===0)return R.evaluate(s.board);
    var max=s.turn==='w',v=max?-Infinity:Infinity;
    for(var i=0;i<ms.length;i++){
      var x=ab(R.applyMove(s,ms[i]),d-1,a,b);
      if(max){if(x>v)v=x;if(v>a)a=v;}else{if(x<v)v=x;if(v<b)b=v;}
      if(a>=b)break;
    }
    return v;
  }
  all.forEach(function(m){
    var v=sign*ab(R.applyMove(st,m),2,-Infinity,Infinity);
    if(v>bestV+15){bestV=v;best=[m];}else if(v>=bestV-15)best.push(m);
  });
  return best[Math.random()*best.length|0];
}

/* сдаться или выйти из партии по сети: второе нажатие подтверждает */
var askTimer=null,askEl=null,askKey='';
function resetResign(){
  clearTimeout(askTimer);
  if(!askEl)return;
  askEl.dataset.i18n=askKey;askEl.textContent=t(askKey);askEl.closest('.btn').classList.remove('sel');askEl=null;
}
function confirmed(el,key){
  var again=askEl===el;
  resetResign();
  if(again)return true;
  askEl=el;askKey=key;
  el.dataset.i18n='game.sure';el.textContent=t('game.sure');el.closest('.btn').classList.add('sel');
  askTimer=setTimeout(resetResign,3000);
  return false;
}
function onResign(){
  if(G.dead||(!G.history.length&&!isNet()))return;
  if(!confirmed($('ch-resign'),'game.resign'))return;
  if(isNet()){Net.act('resign');return;}
  /* вдвоём сдаётся тот, чей сейчас ход */
  finish({result:isLocal()&&G.st.turn==='b'?'win':'lose',reason:'reason.resigned'});
}

/* ── старые браузеры (без container queries или aspect-ratio): размер доски считает JS ── */
var CSS_OK=!!(window.CSS&&CSS.supports&&CSS.supports('container-type','inline-size')&&CSS.supports('aspect-ratio','1/1'));
function mq(q){return !!(window.matchMedia&&matchMedia(q).matches);}
function fitBoard(){
  var b=$('ch-board'),wrap=b.parentNode;
  if(mq('(orientation:landscape) and (max-height:520px)')){
    /* телефон боком: доска во всю высоту окна под строкой статуса, но справа остаётся место панелям */
    if(!wrap.offsetParent)return;
    var hh=window.innerHeight-wrap.getBoundingClientRect().top-6;
    var sz=Math.floor(Math.max(160,Math.min(hh,window.innerWidth-230)));
    wrap.style.width=wrap.style.height=sz+'px';
    if(!CSS_OK)b.style.width=b.style.height=sz+'px';
    return;
  }
  wrap.style.width=wrap.style.height='';
  if(CSS_OK){b.style.width=b.style.height='';return;}
  if(!wrap.clientWidth)return;
  var w=wrap.clientWidth,h=wrap.clientHeight,size;
  if(false){}
  else if(mq('(max-width:760px)'))size=w;          // телефон: высота обёртки зависит от доски, считаем по ширине
  else size=Math.min(w,h||w);
  size=Math.max(160,Math.floor(size));
  b.style.width=b.style.height=size+'px';
}
window.addEventListener('resize',function(){setTimeout(fitBoard,50);});

/* ── отрисовка: доску рисует сменный модуль, Board2D или Board3D ── */
var view=null,view2d=null,view3d=null,v3state='none';   // none | loading | ready | failed

function bindView(v){
  if(!window.PointerEvent){bindLegacy(v.el);return;}
  v.el.addEventListener('pointerdown',onDown);
  v.el.addEventListener('pointermove',onMove);
  v.el.addEventListener('pointerup',onUp);
  v.el.addEventListener('pointercancel',onCancel);
  v.el.addEventListener('contextmenu',function(e){e.preventDefault();});
}
/* браузеры без Pointer Events (старый Safari): мышь и касания переводятся в тот же вид.
   Движение и отпускание мыши ловим на всём окне, как при захвате указателя. */
function bindLegacy(el){
  function conv(fn){
    return function(e){
      var t=e.changedTouches?e.changedTouches[0]:e;if(!t)return;
      fn({clientX:t.clientX,clientY:t.clientY,button:e.changedTouches?0:e.button,isPrimary:true,pointerId:1,
          preventDefault:function(){if(e.cancelable)e.preventDefault();}});
    };
  }
  var down=conv(onDown),move=conv(onMove),up=conv(onUp),lastTouch=0;
  /* после касания браузер присылает ещё и мышиные события, их пропускаем */
  function mouse(fn){return function(e){if(Date.now()-lastTouch>800)fn(e);};}
  function touch(fn){return function(e){lastTouch=Date.now();fn(e);};}
  el.addEventListener('mousedown',mouse(down));
  window.addEventListener('mousemove',mouse(move));
  window.addEventListener('mouseup',mouse(up));
  el.addEventListener('touchstart',touch(down));
  el.addEventListener('touchmove',touch(function(e){if(drag&&e.cancelable)e.preventDefault();move(e);}));
  el.addEventListener('touchend',touch(function(e){if(e.cancelable)e.preventDefault();up(e);}));   // без этого после касания придёт ещё и щелчок мыши
  el.addEventListener('touchcancel',onCancel);
  el.addEventListener('contextmenu',function(e){e.preventDefault();});
}
function activate(v){
  if(view!==v){
    if(drag||orbitTap)onCancel();
    view=v;
    document.body.classList.toggle('view-3d',v===view3d);
    if(view3d)view3d.show(v===view3d);
  }
  render();paintViewBtn();
}
/* 3D: three.js качается при первом включении, пока что видна 2D-доска */
function useView(kind){
  if(kind!=='3d'||v3state==='failed'||!has3d()){activate(view2d);return;}
  if(view3d){activate(view3d);return;}
  activate(view2d);
  if(v3state==='loading')return;
  v3state='loading';
  var box=$('b3-load');box.textContent=t('b3.loading',{p:0});show('b3-load');
  Board3D.load(function(p){box.textContent=t('b3.loading',{p:Math.round(p*100)});}).then(function(){
    view3d=Board3D($('ch-board3d'),{onGesture:onCancel,onLost:fail3d});
    if(!view3d)throw new Error('webgl');
    bindView(view3d);
    v3state='ready';hide('b3-load');
    if(S.view==='3d')activate(view3d);
  }).catch(fail3d);
}
function fail3d(){
  v3state='failed';hide('b3-load');
  if(view3d){view3d.show(false);}
  S.view='2d';saveDB();
  activate(view2d);
  msg(['b3.failed']);
}
function paintViewBtn(){
  var b=$('ch-view');if(!b)return;
  var is3d=!!view3d&&view===view3d;
  b.textContent=is3d?'2D':'3D';
  b.disabled=v3state==='failed'||!has3d();
}
function toggleView(){
  S.view=S.view==='3d'?'2d':'3d';saveDB();
  useView(S.view);Sound.sfx('select');
}
function scene(){
  var st=G.st,hints={},check=null;
  if(G.sel)R.legal(st,G.sel.r,G.sel.c).forEach(function(m){hints[m.tr*8+m.tc]=st.board[m.tr][m.tc]||m.enPassant?'cap':'go';});
  if(R.inCheck(st.board,st.turn)){var k=R.findKing(st.board,st.turn);check=k[0]*8+k[1];}
  var flip=isLocal()?G.viewSide==='b':G.human==='b';
  return {board:st.board,flip:flip,sel:G.sel,hints:hints,lastH:G.lastH,lastA:G.lastA,check:check,coach:G.hint,theme:S.theme,fallen:fallenKing()};
}
/* anim: см. board2d.js */
function render(anim){
  fitBoard();
  view.draw(scene(),anim);
  renderLog();renderCaptured();
}
var QMARK={inacc:'?!',mistake:'?',blunder:'??'};
function renderLog(){
  var body=$('ch-movelog-body'),h=G.history;
  $('ch-log-count').textContent=h.length?'('+Math.ceil(h.length/2)+')':'';
  if(S.log===false)return;
  if(!h.length){body.innerHTML='<div class="mlog-empty">'+t('log.empty')+'</div>';return;}
  function cell(e,cls){
    if(!e)return '<span class="'+cls+'"></span>';
    var mark=e.q&&QMARK[e.q]?'<i class="mq-'+e.q+'">'+QMARK[e.q]+'</i>':'';
    return '<span class="'+cls+'">'+e.text+mark+'</span>';
  }
  var out='',n=h.length;
  for(var i=0;i<n;i+=2){
    out+='<div class="mlog-row"><span class="mlog-n">'+(i/2+1)+'.</span>'+
         cell(h[i],'mlog-w'+(i===n-1?' mlog-last':''))+cell(h[i+1],'mlog-b'+(i+1===n-1?' mlog-last':''))+'</div>';
  }
  body.innerHTML=out;body.scrollTop=body.scrollHeight;
}
function renderCaptured(){
  function row(list){
    return list.slice().sort(function(a,b){return VAL[b[1]]-VAL[a[1]];}).map(pieceSvg).join('');
  }
  var sum=function(l){return l.reduce(function(s,p){return s+VAL[p[1]];},0);};
  var d=sum(G.capByHuman)-sum(G.capByAi);
  $('cap-human').innerHTML=row(G.capByHuman)+(d>0?'<span class="cap-adv">+'+d+'</span>':'');
  $('cap-ai').innerHTML=row(G.capByAi)+(d<0?'<span class="cap-adv" style="color:var(--err)">+'+(-d)+'</span>':'');
}

/* ── итоги ── */
function esc(s){var d=document.createElement('i');d.textContent=s;return d.innerHTML;}
function showReport(){
  var res=G.result;if(!res||!G.dead)return;
  var title=$('ch-report-title');
  var local=isLocal();
  title.textContent=t('rep.'+resKey(res.result));
  var net=isNet();
  title.className='ch-report-title '+(local&&res.result!=='draw'?'win':res.result==='abort'?'draw':res.result);
  $('ch-report-sub').textContent=t(res.reason);
  var secs=Math.round(((G.endTime||Date.now())-G.start)/1000);
  function row(k,v){return '<div class="ch-rep-row"><span class="ch-rep-k">'+t(k)+'</span><span class="ch-rep-v">'+v+'</span></div>';}
  var html=(net?row('net.opp',esc(oppName())):'')+(local?'':row('rep.played',sideName(G.human)))+row('rep.mode',t('lvl.'+G.mode));
  if(G.lvlChange){
    var c=G.lvlChange,arrow=c.to>c.from?' &#9650;':c.to<c.from?' &#9660;':'';
    html+=row('rep.level',c.from===c.to?String(c.to):c.from+' &gt; '+c.to+arrow);
  }else if(G.lvl!=null)html+=row('rep.level',String(G.lvl));
  html+=row('rep.moves',Math.ceil(G.history.length/2))+
        row(local?'rep.capW':'rep.capYou',G.capByHuman.length)+
        row(local?'rep.capB':net?'net.cap':'rep.capAi',G.capByAi.length)+
        row('rep.time',Math.floor(secs/60)+':'+('0'+secs%60).slice(-2));
  if(mode().coach){
    var cnt={inacc:0,mistake:0,blunder:0};
    G.history.forEach(function(h){if(h.side===G.human&&cnt[h.q]!==undefined)cnt[h.q]++;});
    html+=row('q.inacc',cnt.inacc)+row('q.mistake',cnt.mistake)+row('q.blunder',cnt.blunder);
  }
  $('ch-report-stats').innerHTML=html;paintNet();
  show('report-modal');
}

/* смена языка: всё, что собрано из кода, перерисовать */
function onLang(){
  paintMsg();paintGamePanel();Bot.repaint();renderLog();paintMenu();resetResign();
  $('pin-close').textContent=t($('pin-code').textContent?'pin.cancel':'rep.close');
  if(!$('report-modal').classList.contains('hidden'))showReport();
}

/* ── запуск ── */
/* свернуть или развернуть журнал ходов; выбор запоминается */
function paintLogToggle(){
  var on=S.log!==false;$('ch-movelog').classList.toggle('collapsed',!on);$('ch-log-toggle').setAttribute('aria-expanded',on?'true':'false');
}
function boot(){
  document.body.classList.toggle('art',ART_READY);
  bindSeg('pieces');
  $('ch-log-toggle').addEventListener('click',function(){S.log=S.log===false;saveDB();paintLogToggle();if(S.log)renderLog();Sound.sfx('select');});
  paintLogToggle();
  A.topbar('ch.title');
  Bot.init();
  buildPreview();
  bindSeg('view');bindSeg('theme');bindSeg('side');bindSeg('blitz');bindSeg('lclock');bindSeg('rotate');bindSeg('pintime');bindSeg('pinside');
  if(!has3d()){var v3=document.querySelector('#seg-view [data-v="3d"]');v3.classList.add('soon');v3.title='WebGL';}
  I18n.apply();
  I18n.onChange(onLang);

  /* наведение на 3D наклоняет превью: видно, что это будет объёмная доска */
  var b3=document.querySelector('#seg-view [data-v="3d"]');
  b3.addEventListener('mouseenter',function(){$('preview').classList.add('tilt');});
  b3.addEventListener('mouseleave',function(){$('preview').classList.toggle('tilt',S.view==='3d');});

  view=view2d=Board2D($('ch-board'));
  bindView(view2d);
  /* время партии и часы дописываются при уходе со страницы */
  window.addEventListener('pagehide',function(){if(G.started&&!G.dead)saveGame();});

  $('btn-play').addEventListener('click',newGame);
  $('btn-continue').addEventListener('click',continueGame);
  $('ch-new').addEventListener('click',onNewGame);
  $('ch-resign').addEventListener('click',onResign);
  $('ch-undo').addEventListener('click',onUndo);
  $('ch-hint').addEventListener('click',onHint);
  $('ch-menu').addEventListener('click',toMenu);
  $('ch-draw').addEventListener('click',function(){Net.act('draw');});
  $('ch-claim').addEventListener('click',function(){Net.act('claim');});
  $('rep-new').addEventListener('click',onNewGame);
  $('rep-menu').addEventListener('click',toMenu);
  $('rep-close').addEventListener('click',function(){hide('report-modal');});
  $('btn-licenses').addEventListener('click',function(){show('lic-modal');});
  $('ch-view').addEventListener('click',toggleView);
  $('b3-reset').addEventListener('click',function(){if(view3d)view3d.resetCamera();Sound.sfx('select');});
  $('pin-input').addEventListener('input',function(){
    var v=this.value.replace(/\D+/g,'').slice(0,PIN_LEN);if(v!==this.value)this.value=v;
    note('pin-note');paintPin();
  });
  $('pin-input').addEventListener('keydown',function(e){if(e.key==='Enter'&&!$('pin-join').disabled)$('pin-join').click();});
  $('pin-new').addEventListener('click',function(){pinAsk(Net.create({time:S.pintime,side:S.pinside}));});
  $('pin-join').addEventListener('click',function(){pinAsk(Net.join($('pin-input').value));});
  $('pin-copy').addEventListener('click',copyPin);
  $('pin-close').addEventListener('click',closePin);
  $('find-bot').addEventListener('click',function(){findStop(playBot);});
  $('find-close').addEventListener('click',function(){findStop(function(){});});
  $('lic-close').addEventListener('click',function(){hide('lic-modal');});

  if(!restoreGame()){paintGamePanel();render();}
  showScreen('menu');
  /* вернуться в партию после перезагрузки; иначе открыть приглашение из ссылки ?pin= */
  var pin=(new URLSearchParams(location.search).get('pin')||'').replace(/\D+/g,'').slice(0,PIN_LEN);
  if(pin)history.replaceState(null,'',location.pathname);
  Net.start({view:onNet,link:function(){netMsg();},lost:onLost});
  Net.resume().then(function(v){if(pin&&v.error)openPin(pin);});
  E.load();   // движок грузится, пока игрок в меню
}

window.AceonChess={state:G,settings:S,db:DB,newGame:newGame,play:play,tryMove:tryHumanMove,showScreen:showScreen,
  undo:onUndo,hint:onHint,setLevel:function(k){S.level=k;paintMenu();},
  useView:function(k){S.view=k;useView(k);},view:function(){return view;}};
boot();
})();
