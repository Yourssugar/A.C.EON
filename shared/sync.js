/* Twenty Words: прогресс игр в аккаунте. Нужен раньше: shared/account.js.

   Гость и аккаунт живут раздельно. Игры об этом не знают: в их обычных ключах localStorage
   всегда лежит прогресс того, кто сейчас играет. При входе прогресс гостя целиком уходит
   в 'aceon:guest', на его место встаёт прогресс аккаунта, при выходе всё возвращается.
   Перенести прогресс гостя в аккаунт можно один раз, пока в аккаунте ещё ничего не сохраняли:
   об этом спрашивает окно TWSync.ask.

   Сохраняются: 19 игр ARCADE, меню ARCADE, карточки достижений, KOTAE!, старые рекорды (old)
   и память сайта (memory). Язык и громкость (aceon:site) остаются у каждого устройства свои.

   Ключи: aceon:who    номер аккаунта, чей прогресс сейчас в браузере ('' или нет ключа: гость)
          aceon:sync   {id, at, open, items:{кусок:{r версия на сервере, h отпечаток
                       последнего общего вида, t когда менялся здесь, p отправлено без ответа}}}
          aceon:guest  {v, keys} прогресс гостя, пока открыт аккаунт
          aceon:stash:<id>  неотправленное, если вход закончился раньше отправки

   TWSync.ready     обещание: прогресс на месте, игру можно запускать (не дольше GATE мс)
   TWSync.enter(a)  вошёл аккаунт a -> {state:'in'|'ask'|'error'}
   TWSync.ask()     вопрос о переносе, если он ещё не задан
   TWSync.push()    отправить изменения сейчас
   TWSync.leave(drop)  вернуть прогресс гостя; drop: аккаунт удалён, ничего не придерживать
   TWSync.stale()   прогресс в браузере сменился, пока страница была открыта: писать нельзя
   TWSync.status()  {state:'guest'|'saved'|'wait'|'ask'|'accept'|'full', at}
   TWSync.onChange(fn) */
(function(){
'use strict';
var A=window.TWAccount;
if(window.TWSync||!A)return;

var GAMES=['chess','solitaire','minesweeper','tetris','breakout','snake','2048','tictactoe','battleship',
  'pong','runner','stacker','bubbles','checkers','simon','wordle','flood','mastermind','puzzle15'];
var SECTIONS=GAMES.concat(['hub','achieve','quiz']);
var ITEMS=SECTIONS.concat(['old','memory']);
var OLD=/^aceon_(hi_\w+|cl_\w+|chess_\w+|wl_wins|mm_wins|bs_wins|plays)$/;
var MEMORY=['aceon:trace','aceon_visits','aceon_greet_i','aceon_universe'];
var WHO='aceon:who',META='aceon:sync',GUEST='aceon:guest',STASH='aceon:stash:';
var GATE=1500,EVERY=15000,MEM_EVERY=300000,ITEM_MAX=250000,BODY_MAX=1500000;

/* ── localStorage ── */
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function set(k,v){localStorage.setItem(k,v);}
function del(k){try{localStorage.removeItem(k);}catch(e){}}
function json(s){try{return JSON.parse(s);}catch(e){return null;}}
function isObj(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function keys(){var r=[];try{for(var i=0;i<localStorage.length;i++)r.push(localStorage.key(i));}catch(e){}return r;}
function who(){return get(WHO)||'';}

/* отпечаток: сравнить содержимое, не храня вторую копию */
function hash(s){
  var a=0xdeadbeef,b=0x41c6ce57;
  for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
  b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (4294967296*(2097151&b)+(a>>>0)).toString(36)+'.'+s.length;
}

function groupKeys(item){return item==='memory'?MEMORY:keys().filter(function(k){return OLD.test(k);}).sort();}
function isGroup(item){return item==='old'||item==='memory';}
function keyOf(item){return 'aceon:'+item;}

/* объект куска или null; строка куска всегда JSON.stringify(read(item)) */
function read(item){
  if(!isGroup(item)){var v=json(get(keyOf(item))||'null');return isObj(v)?v:null;}
  var o={},n=0;
  groupKeys(item).forEach(function(k){
    var s=get(k);if(s===null)return;
    o[k]=k==='aceon:trace'?json(s):s;n++;
  });
  return n?o:null;
}
function write(item,o){
  if(!isGroup(item)){set(keyOf(item),JSON.stringify(o));return;}
  for(var k in o)if(item==='old'?OLD.test(k):MEMORY.indexOf(k)>=0)set(k,typeof o[k]==='string'?o[k]:JSON.stringify(o[k]));
}
function liveKeys(){
  return keys().filter(function(k){return OLD.test(k)||MEMORY.indexOf(k)>=0||SECTIONS.some(function(s){return k===keyOf(s);});});
}
function clearLive(){liveKeys().forEach(del);}

/* ── соединить результаты двух устройств ──
   Рекорды берутся лучшие, открытые карточки и уровни складываются, незаконченная партия
   и настройки остаются от того устройства, где играли позже. */
var WHOLE=['settings','save','game','dkSave','hrSave','ceSave','bjSave','rating','cat'];
var LESS={minesweeper:1,flood:1,mastermind:1,puzzle15:1};      // здесь best это время или ходы
function lower(item,k,path){
  if(k==='bestTime'||k==='bestMoves'||k==='bestShots'||k==='low')return true;
  if(k==='best')return !!LESS[item]||(item==='tetris'&&(path.indexOf('sprint')>=0||path.indexOf('dig-clear')>=0));
  return (item==='achieve'&&path[0]==='got')||(item==='memory'&&k==='first');
}
function num(v){return +v||0;}
function merge(item,ours,theirs,oursNewer){
  function newer(a,b){return oursNewer?a:b;}
  function list(a,b,k){
    if(item==='chess'&&k==='history'){
      var seen={};
      return a.concat(b).filter(function(h){var id=h&&h.t;if(seen[id])return false;return (seen[id]=true);})
        .sort(function(x,y){return x.t-y.t;}).slice(-200);
    }
    var numbers=a.concat(b).every(function(v){return v===null||typeof v==='number';});
    if(numbers&&(item!=='quiz'||k==='stars')){
      var r=[];for(var i=0;i<Math.max(a.length,b.length);i++)r.push(Math.max(num(a[i]),num(b[i])));return r;
    }
    if(a.concat(b).some(isObj))return newer(a,b);
    return a.concat(b.filter(function(v){return a.indexOf(v)<0;}));
  }
  /* ежедневная задача: более поздний день, в нём законченная */
  function day(a,b){
    var da=num(a.date||a.day),db=num(b.date||b.day);
    if(da!==db)return da>db?a:b;
    if(!a.done!==!b.done)return a.done?a:b;
    return newer(a,b);
  }
  function walk(a,b,k,path){
    if(a===undefined||a===null)return b===undefined?a:b;
    if(b===undefined||b===null)return a;
    if(path.length===1&&WHOLE.indexOf(k)>=0)return newer(a,b);
    if(Array.isArray(a)&&Array.isArray(b))return list(a,b,k);
    if(isObj(a)&&isObj(b)){
      if(path[0]==='day'&&Array.isArray(a.rows)&&Array.isArray(b.rows))return day(a,b);
      if(k==='last')return num(a.ts)===num(b.ts)?newer(a,b):num(a.ts)>num(b.ts)?a:b;
      var o={},f;
      for(f in a)o[f]=walk(a[f],b[f],f,path.concat(f));
      for(f in b)if(!(f in a))o[f]=b[f];
      if('streak' in a&&'streak' in b){
        var d='lastDate' in a?'lastDate':'last' in a?'last':'',x=newer(a,b);
        if(d&&num(a[d])!==num(b[d]))x=num(a[d])>num(b[d])?a:b;
        else if(d)x=num(a.streak)>=num(b.streak)?a:b;
        o.streak=x.streak;
      }
      return o;
    }
    if(typeof a==='number'&&typeof b==='number'){
      if(lower(item,k,path))return a&&b?Math.min(a,b):a||b;
      return Math.max(a,b);
    }
    if(typeof a==='boolean'&&typeof b==='boolean')return a||b;
    if((item==='old'||item==='memory')&&/^-?\d+$/.test(a)&&/^-?\d+$/.test(b)&&k!=='aceon_universe')return String(Math.max(+a,+b));
    return newer(a,b);
  }
  var out={},f;
  /* null в незаконченной партии тоже ответ: партию доиграли */
  for(f in ours)out[f]=f in theirs&&WHOLE.indexOf(f)>=0?newer(ours[f],theirs[f]):walk(ours[f],theirs[f],f,[f]);
  for(f in theirs)if(!(f in ours))out[f]=theirs[f];
  return out;
}

/* переписать объект на месте: игра держит ссылки на его части */
function assign(t,s,keep){
  var k;
  if(Array.isArray(t)){t.length=0;s.forEach(function(v){t.push(v);});return;}
  for(k in t)if(!(k in s)&&!(keep&&keep[k]))delete t[k];
  for(k in s){
    if(t[k]===s[k]||(keep&&keep[k]))continue;
    if((isObj(t[k])&&isObj(s[k]))||(Array.isArray(t[k])&&Array.isArray(s[k])))assign(t[k],s[k]);
    else t[k]=s[k];
  }
}
/* раздел, который страница уже держит в памяти */
function held(item){return window.Store&&Store.held?Store.held(item):null;}

/* ── обмен со службой ── */
var me0=who(),stopped='',opened=false,asked=null,subs=[],lastMem=0,lastHide={h:'',t:0},hiddenAt=0;
function emit(){subs.forEach(function(f){try{f();}catch(e){}});}
function stale(){return who()!==me0;}
function meta(){
  var m=json(get(META)||'null');
  if(!m||m.id!==who())m={id:who(),at:0,items:{}};
  return m;
}
function saveMeta(m){try{set(META,JSON.stringify(m));}catch(e){}}
function entry(m,item){return m.items[item]||(m.items[item]={r:0,h:'',t:0});}

/* вкладок может быть несколько: обмен идёт по очереди */
var chain=Promise.resolve();
function lock(fn){
  if(navigator.locks&&navigator.locks.request)return navigator.locks.request('aceon-sync',fn);
  return (chain=chain.then(fn,fn));
}

/* что изменилось здесь с последнего обмена */
function changes(m){
  var out={put:[],have:{},more:false},size=0;
  ITEMS.forEach(function(item){
    var o=read(item),e=m.items[item];
    if(e&&e.r&&o)out.have[item]=e.r;
    if(!o)return;
    var s=JSON.stringify(o),h=hash(s);
    if(e&&e.h===h)return;
    if(s.length>ITEM_MAX)return;
    if(size+s.length>BODY_MAX){out.more=true;return;}
    size+=s.length;
    out.put.push({item:item,rev:e?e.r:0,data:o,h:h});
  });
  return out;
}
function body(id,c,start){
  return {account:+id,start:!!start,have:c.have,put:c.put.map(function(p){return {item:p.item,rev:p.rev,data:p.data};})};
}
/* запомнить, что отправлено: ответ может потеряться вместе со страницей */
function mark(m,c){
  var now=Date.now();
  c.put.forEach(function(p){var e=entry(m,p.item);if(!e.p||e.p.h!==p.h)e.t=now;e.p={r:p.rev,h:p.h};});
  saveMeta(m);
}

/* ответ службы -> localStorage. true: есть что отправить ещё раз */
function apply(r,c){
  var m=meta(),again=c.more;
  c.put.forEach(function(p){
    var rev=r.saved&&r.saved[p.item],e=entry(m,p.item);
    if(rev>e.r){e.r=rev;e.h=p.h;delete e.p;}
  });
  (r.items||[]).forEach(function(it){
    if(ITEMS.indexOf(it.item)<0||!isObj(it.data))return;
    var e=entry(m,it.item);
    if(it.rev<=e.r)return;
    var live=held(it.item),cur=live||read(it.item),h=cur?hash(JSON.stringify(cur)):'',th=hash(JSON.stringify(it.data));
    if(h===th){e.r=it.rev;e.h=th;delete e.p;return;}
    if(!cur||h===e.h){
      if(live)return;                  // игра открыта и не менялась: новый вид возьмём при следующем запуске
      try{write(it.item,it.data);}catch(x){return;}
      e.r=it.rev;e.h=hash(JSON.stringify(read(it.item)));delete e.p;
      if(it.item==='achieve'&&window.Achieve&&Achieve.reload)Achieve.reload();
      return;
    }
    if(e.p&&e.p.h===th&&it.rev===e.p.r+1){e.r=it.rev;e.h=th;delete e.p;again=true;return;}   // это наша же прошлая отправка
    var o=merge(it.item,cur,it.data,e.r>0&&(!!live||e.t>it.at));
    var keep={};                       // партию на экране не трогаем
    if(live)WHOLE.forEach(function(k){if(k!=='settings'&&live[k]){o[k]=live[k];keep[k]=1;}});
    o=json(JSON.stringify(o));
    try{write(it.item,o);}catch(x){return;}
    if(live)assign(live,o,keep);
    if(it.item==='achieve'&&window.Achieve&&Achieve.reload)Achieve.reload();
    e.r=it.rev;e.h=th;delete e.p;
    if(hash(JSON.stringify(read(it.item)))!==th)again=true;
  });
  m.at=Date.now();
  saveMeta(m);
  return again;
}

function exchange(pull,round){
  var id=who();
  if(!id||stopped||stale())return Promise.resolve({state:status().state});
  var m=meta();
  var c=changes(m);
  if(!pull&&!c.put.length)return Promise.resolve({state:'in'});
  if(!pull&&c.put.length===1&&c.put[0].item==='memory'&&Date.now()-lastMem<MEM_EVERY)return Promise.resolve({state:'in'});
  lastMem=Date.now();
  mark(m,c);
  return A.call('saves',body(id,c)).then(function(r){
    if(who()!==id)return {state:'guest'};
    if(r.error)return failed(r.error);
    var again=apply(r,c);
    if(again&&(round||0)<3)return exchange(false,(round||0)+1);
    emit();
    return {state:'in'};
  });
}
function failed(code){
  if(code==='unauthorized'||code==='other_account'){
    /* вход закончился. Посреди игры прогресс не меняем, разберёмся при следующем открытии страницы */
    if(window.Boot&&opened)stopped='out';
    else leaveNow();
    emit();
    return {state:'guest',again:code==='other_account'};
  }
  if(code==='needs_accept')stopped='accept';
  else if(code!=='offline'&&code!=='server'){
    stopped='full';
    if(code==='too_many_attempts')setTimeout(function(){stopped='';},600000);
  }
  emit();
  return {state:'error',error:code};
}

/* ── смена игрока ── */
function swap(id,items){
  var g={};
  liveKeys().forEach(function(k){g[k]=get(k);});
  try{set(GUEST,JSON.stringify({v:1,keys:g}));}catch(e){del(GUEST);return {state:'error',error:'storage'};}
  var m={id:id,at:Date.now(),open:1,items:{}};
  try{
    saveMeta(m);set(WHO,id);me0=id;
    clearLive();
    items.forEach(function(it){
      if(ITEMS.indexOf(it.item)<0||!isObj(it.data))return;
      write(it.item,it.data);
      m.items[it.item]={r:it.rev,h:hash(JSON.stringify(read(it.item))),t:0};
    });
    /* то, что не успело уйти в прошлый раз */
    var st=json(get(STASH+id)||'null');
    if(st)for(var k in st.items){
      var s=st.items[k],e=m.items[k],now=read(k);
      if(ITEMS.indexOf(k)<0||!isObj(s.data))continue;
      if(!e)m.items[k]={r:0,h:'',t:0};
      write(k,!now||(e&&e.r===s.r)?s.data:merge(k,s.data,now,false));
    }
  }catch(e){restoreGuest();return {state:'error',error:'storage'};}
  delete m.open;saveMeta(m);
  del(STASH+id);
  return moved();
}
function moved(){
  asked=null;stopped='';
  if(window.Boot&&opened)location.reload();
  if(window.Achieve&&Achieve.reload)Achieve.reload();
  emit();
  return {state:who()?'in':'guest'};
}
function restoreGuest(){
  var g=json(get(GUEST)||'null');
  del(WHO);me0='';
  clearLive();
  if(g&&g.keys)for(var k in g.keys)try{set(k,g.keys[k]);}catch(e){}
  del(GUEST);del(META);
}
function leaveNow(drop){
  var id=who();if(!id)return moved();
  var m=meta();
  if(drop)del(STASH+id);
  else if(!m.open){
    var left={},n=0;
    changes(m).put.forEach(function(p){left[p.item]={r:p.rev,data:p.data};n++;});
    if(n)try{set(STASH+id,JSON.stringify({v:1,items:left}));}catch(e){}
  }
  restoreGuest();
  return moved();
}

/* сколько наиграл гость; null: переносить нечего */
function guest(){
  var a=read('achieve')||{},q=read('quiz')||{},n={games:0,cards:0,quiz:0},k;
  for(k in a.played||{})n.games++;
  for(k in a.got||{})n.cards++;
  for(k in q.prog||{})n.quiz+=num(q.prog[k]&&q.prog[k].done);
  var any=n.games||n.cards||n.quiz||num(get('aceon_plays'))||num(q.stats&&q.stats.runs);
  return any?n:null;
}
function enterNow(a){
  var id=String(a.id);
  stopped='';
  if(who()===id)return exchange(true);
  if(who())leaveNow();
  return A.call('saves',{account:a.id,have:{},put:[]}).then(function(r){
    if(r.error)return {state:'error',error:r.error};
    if(r.fresh&&!get(STASH+id)){
      var g=guest();
      if(g){asked={account:a,guest:g};emit();return {state:'ask'};}
    }
    return swap(id,r.items||[]);
  });
}
function answer(yes){
  var a=asked&&asked.account;if(!a)return Promise.resolve({state:'guest'});
  var id=String(a.id);
  return lock(function(){
    if(who())return {state:'in'};
    var c=yes?changes({items:{}}):{put:[],have:{}};
    return A.call('saves',body(id,c,true)).then(function(r){
      if(r.error)return {state:'error',error:r.error};
      if(!yes)return swap(id,r.items||[]);
      /* пока окно было открыто, аккаунт начал сохраняться на другом устройстве: гость остаётся гостем */
      if((r.items||[]).length)return A.call('saves',{account:a.id,have:{},put:[]}).then(function(f){
        return f.error?{state:'error',error:f.error}:swap(id,f.items||[]);
      });
      var m={id:id,at:Date.now(),items:{}};
      c.put.forEach(function(p){if(r.saved[p.item])m.items[p.item]={r:r.saved[p.item],h:p.h,t:0};});
      try{set(GUEST,JSON.stringify({v:1,keys:{}}));saveMeta(m);set(WHO,id);}catch(e){return {state:'error',error:'storage'};}
      me0=id;
      return moved();
    });
  });
}

function status(){
  if(!who())return {state:asked?'ask':'guest',at:0};
  if(stopped==='accept'||stopped==='full')return {state:stopped,at:meta().at};
  var m=meta(),left=changes(m).put.filter(function(p){return p.item!=='memory';}).length;
  return {state:left||stopped?'wait':'saved',at:m.at};
}

/* ── окно вопроса ── */
var TEXT={
  ru:['Привязать прогресс к аккаунту?','В этом браузере уже есть прогресс гостя ({s}). Его можно один раз перенести в аккаунт {nick}: игры ARCADE, KOTAE! и память сайта. Дальше прогресс гостя и аккаунта хранится отдельно.','Если начать с нуля, прогресс гостя останется в этом браузере и вернётся после выхода из аккаунта.','Привязать','Начать с нуля','Сервер не ответил. Попробуйте ещё раз.','игр: {n}','карточек: {n}','уровней KOTAE!: {n}','В браузере не хватает места для второго прогресса.'],
  en:['Link this progress to your account?','This browser already has guest progress ({s}). You can move it to the account {nick} once: ARCADE games, KOTAE! and site memory. After that, guest and account progress are kept separately.','If you start fresh, the guest progress stays in this browser and comes back after you sign out.','Link it','Start fresh','The server did not respond. Please try again.','games: {n}','cards: {n}','KOTAE! levels: {n}','There is not enough space in this browser for a second set of progress.'],
  de:['Fortschritt mit dem Konto verknüpfen?','In diesem Browser gibt es bereits Gastfortschritt ({s}). Er lässt sich einmal in das Konto {nick} übernehmen: ARCADE-Spiele, KOTAE! und das Gedächtnis der Website. Danach werden Gast und Konto getrennt gespeichert.','Wenn Sie neu beginnen, bleibt der Gastfortschritt in diesem Browser und kommt nach dem Abmelden zurück.','Verknüpfen','Neu beginnen','Der Server hat nicht geantwortet. Bitte erneut versuchen.','Spiele: {n}','Karten: {n}','KOTAE!-Level: {n}','In diesem Browser ist nicht genug Platz für einen zweiten Fortschritt.'],
  fr:['Associer la progression au compte ?','Ce navigateur contient déjà une progression d\'invité ({s}). Vous pouvez la transférer une fois vers le compte {nick} : jeux ARCADE, KOTAE! et mémoire du site. Ensuite, l\'invité et le compte sont enregistrés séparément.','Si vous repartez de zéro, la progression d\'invité reste dans ce navigateur et revient après la déconnexion.','Associer','Repartir de zéro','Le serveur n\'a pas répondu. Veuillez réessayer.','jeux : {n}','cartes : {n}','niveaux KOTAE! : {n}','Il n\'y a pas assez de place dans ce navigateur pour une seconde progression.'],
  es:['¿Vincular el progreso a la cuenta?','En este navegador ya hay progreso de invitado ({s}). Se puede pasar una sola vez a la cuenta {nick}: juegos ARCADE, KOTAE! y la memoria del sitio. Después, el progreso de invitado y el de la cuenta se guardan por separado.','Si empieza de cero, el progreso de invitado se queda en este navegador y vuelve al cerrar sesión.','Vincular','Empezar de cero','El servidor no respondió. Inténtelo de nuevo.','juegos: {n}','cartas: {n}','niveles de KOTAE!: {n}','No hay espacio suficiente en este navegador para un segundo progreso.'],
  it:['Collegare i progressi all\'account?','In questo browser ci sono già progressi da ospite ({s}). Si possono trasferire una sola volta nell\'account {nick}: giochi ARCADE, KOTAE! e memoria del sito. Poi i progressi da ospite e dell\'account restano separati.','Se si riparte da zero, i progressi da ospite restano in questo browser e tornano dopo l\'uscita dall\'account.','Collega','Riparti da zero','Il server non ha risposto. Riprovare.','giochi: {n}','carte: {n}','livelli KOTAE!: {n}','In questo browser non c\'è abbastanza spazio per altri progressi.'],
  pl:['Połączyć postępy z kontem?','W tej przeglądarce są już postępy gościa ({s}). Można je raz przenieść na konto {nick}: gry ARCADE, KOTAE! i pamięć strony. Potem postępy gościa i konta są zapisywane osobno.','Jeśli zaczniesz od zera, postępy gościa zostaną w tej przeglądarce i wrócą po wylogowaniu.','Połącz','Zacznij od zera','Serwer nie odpowiedział. Spróbuj ponownie.','gry: {n}','karty: {n}','poziomy KOTAE!: {n}','W tej przeglądarce brakuje miejsca na drugie postępy.']
};
/* стили файлом: на странице аккаунта встроенные запрещены */
var LOOK=new URL('sync.css?v=1',document.currentScript.src).href,styled=null;
function style(){
  return styled||(styled=new Promise(function(ok){
    var l=document.createElement('link');l.rel='stylesheet';l.href=LOOK;l.onload=l.onerror=ok;document.head.appendChild(l);
  }));
}
var box=null;
function ask(){
  if(!asked||box||!window.HTMLDialogElement)return;
  var x=TEXT[document.documentElement.lang]||TEXT.en,a=asked,n=a.guest;
  var sum=[[n.games,6],[n.cards,7],[n.quiz,8]].filter(function(p){return p[0];}).map(function(p){return x[p[1]].replace('{n}',p[0]);}).join(', ');
  function tag(t,text,c){var e=document.createElement(t);if(text)e.textContent=text;if(c)e.className=c;box.appendChild(e);return e;}
  box=document.createElement('dialog');box.className='tws';
  var h=tag('h2',x[0]);h.id='tws-h';box.setAttribute('aria-labelledby','tws-h');
  tag('p',(sum?x[1]:x[1].replace(' ({s})','')).replace('{s}',sum).replace('{nick}',a.account.nick));
  tag('p',x[2],'n');
  var err=tag('p','','e');err.setAttribute('role','alert');err.hidden=true;
  var row=tag('div','','b');
  [[3,true],[4,false]].forEach(function(p){
    var b=document.createElement('button');b.type='button';b.textContent=x[p[0]];if(p[1])b.className='m';
    b.addEventListener('click',function(){
      row.querySelectorAll('button').forEach(function(q){q.disabled=true;});err.hidden=true;
      answer(p[1]).then(function(r){
        if(r.state!=='error'){box.close();return;}
        row.querySelectorAll('button').forEach(function(q){q.disabled=false;});
        err.textContent=x[r.error==='storage'?9:5];err.hidden=false;
      });
    });
    row.appendChild(b);
  });
  /* главная и игры слушают клавиши и касания на всей странице */
  ['keydown','keyup','pointerdown','click','wheel'].forEach(function(t){box.addEventListener(t,function(e){e.stopPropagation();});});
  box.addEventListener('close',function(){box.remove();box=null;});
  var d=box;
  style().then(function(){if(box!==d)return;document.body.appendChild(d);d.showModal();});
}

/* ── запуск ── */
function start(){
  /* вход или выход оборвался на середине: вернуть гостя, вход повторится ниже */
  if(get(GUEST)&&(!who()||meta().open))restoreGuest();
  if(!opened)me0=who();
  var h=A.hint();
  if(who()&&!h){leaveNow();return Promise.resolve();}
  if(!h)return Promise.resolve();
  function byMe(){
    return A.call('me').then(function(r){
      if(!r.account||r.account.needs_accept)return;
      if(window.Boot&&opened)return;                     // игра уже запущена со старым прогрессом
      return enterNow(r.account);
    });
  }
  return who()?exchange(true).then(function(r){if(r.again)return byMe();}):byMe();
}
var busy=false;
function tick(pull){
  if(busy||!who()||stopped)return;
  busy=true;
  lock(function(){return exchange(pull);}).then(function(){busy=false;},function(){busy=false;});
}
function hide(){
  hiddenAt=hiddenAt||Date.now();
  if(!who()||stopped||stale())return;
  var id=who(),m=meta();if(m.open)return;
  var c=changes(m);if(!c.put.length)return;
  var sig=c.put.map(function(p){return p.h;}).join();
  if(sig===lastHide.h&&Date.now()-lastHide.t<5000)return;
  lastHide={h:sig,t:Date.now()};
  mark(m,c);
  A.call('saves',body(id,c),{keepalive:true}).then(function(r){
    if(r.error)return;
    lock(function(){if(who()===id&&!stale())apply(r,c);emit();});
  });
}

var ready=new Promise(function(ok){
  var first=lock(start).catch(function(){});
  first.then(ok);
  setTimeout(ok,GATE);
}).then(function(){opened=true;});

document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='hidden')return hide();
  var away=hiddenAt?Date.now()-hiddenAt:0;hiddenAt=0;
  if(away>60000)tick(true);
});
window.addEventListener('pagehide',hide);
window.addEventListener('online',function(){tick(true);});
function changed(){
  if(!stale())return;
  if(window.Boot){location.reload();return;}
  me0=who();asked=null;if(box&&box.open)box.close();
  box=null;
  emit();
}
window.addEventListener('storage',function(e){if(e.key===WHO||e.key===null)changed();});
window.addEventListener('pageshow',function(e){if(e.persisted)changed();});
setInterval(function(){if(document.visibilityState==='visible')tick(false);},EVERY);

window.TWSync={
  ready:ready,
  enter:function(a){return lock(function(){return enterNow(a);});},
  ask:ask,answer:answer,
  push:function(){return lock(function(){return exchange(true);});},
  leave:function(drop){return lock(function(){return leaveNow(drop);});},
  stale:stale,status:status,onChange:function(f){subs.push(f);},
  merge:merge
};
})();
