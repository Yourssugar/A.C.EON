/* Twenty Words CHESS: связь с сервером партий (служба аккаунтов, /v1/chess/).
   Без DOM. Нужен раньше: shared/account.js, он знает адрес службы.

   Net.start({view, link, lost})  обработчики: новый вид партии; связь есть или пропала; партии на сервере больше нет
   Net.create({time, side}), Net.join(pin), Net.find()  -> обещание вида партии или {error:'код'}
   Net.act(do, {move, ply})       ход, ничья, сдача, реванш...
   Net.cancel()                   перестать ждать -> {state:'cancelled'} или вид партии, если соперник уже нашёлся
   Net.leave()                    уйти из партии
   Net.resume()                   вернуться в партию после перезагрузки страницы

   Ключ от места лежит в sessionStorage: у каждой вкладки своя партия. */
(function(){
'use strict';

var BASE=window.TWAccount&&TWAccount.base;
var KEY='aceon:chess-net';
var cur=null,on={};

function store(v){try{if(v)sessionStorage.setItem(KEY,JSON.stringify(v));else sessionStorage.removeItem(KEY);}catch(e){}}
function stored(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null');}catch(e){return null;}}
function sleep(ms){return new Promise(function(ok){setTimeout(ok,ms);});}

function post(path,body,opts){
  if(!BASE)return Promise.resolve({error:'offline'});
  var ctl=opts&&opts.ctl||new AbortController(),timer=setTimeout(function(){ctl.abort();},opts&&opts.timeout||12000);
  return fetch(BASE+'/v1/chess/'+path,{method:'POST',credentials:'include',cache:'no-store',signal:ctl.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:!!(opts&&opts.keepalive)
  }).then(function(r){
    /* 5xx от Cloudflare, пока служба перезапускается: это потеря связи, а не ответ */
    return r.json().catch(function(){return {error:'offline'};}).then(function(d){
      return r.ok||d.error?d:{error:'offline'};
    });
  }).catch(function(){return {error:'offline'};}).then(function(d){clearTimeout(timer);return d;});
}

function accept(s,v){
  if(cur!==s||v.rev<s.rev)return;
  s.rev=v.rev;s.state=v.state;s.online=v.online;
  on.view(v);
}
function setLink(s,ok){if(s.link===ok)return;s.link=ok;on.link(ok);}
function close(s){
  if(s.ctl)s.ctl.abort();
  if(cur===s){cur=null;store(null);}
}

/* пока партия открыта, висит запрос wait: сервер отвечает, когда что-то изменилось, или через 15 с */
function loop(s){
  var fails=0;
  (function next(){
    if(cur!==s)return;
    s.ctl=new AbortController();
    post('wait',{game:s.game,key:s.key,rev:s.rev},{ctl:s.ctl,timeout:25000}).then(function(v){
      if(cur!==s)return;
      if(v.error==='no_game'){close(s);on.lost();return;}
      if(v.error){
        if(++fails>1)setLink(s,false);
        sleep(Math.min(5000,500*Math.pow(2,fails))).then(next);return;
      }
      fails=0;setLink(s,true);
      accept(s,v);next();
    });
  })();
}
function open(v){
  if(cur)close(cur);
  var s=cur={game:v.game,key:v.key,rev:-1,state:v.state,link:true,ctl:null};
  store({game:s.game,key:s.key});
  accept(s,v);loop(s);
  return v;
}
function enter(path,body){
  return post(path,body).then(function(v){return v.error?v:open(v);});
}

function act(what,extra){
  var s=cur;if(!s)return Promise.resolve({error:'no_game'});
  var body={game:s.game,key:s.key,do:what};
  for(var k in extra)body[k]=extra[k];
  var tries=what==='move'?40:what==='cancel'?1:4;
  return (function send(n){
    return post('act',body).then(function(v){
      if(cur!==s)return {error:'no_game'};
      if(v.error==='offline'){
        setLink(s,false);
        if(n>=tries)return v;
        return sleep(1500).then(function(){return cur===s?send(n+1):{error:'no_game'};});
      }
      if(v.error==='no_game'){close(s);on.lost();return v;}
      if(v.error){
        /* сервер видит партию иначе: взять его вид целиком */
        return post('wait',{game:s.game,key:s.key,rev:-1}).then(function(w){if(!w.error)accept(s,w);return v;});
      }
      setLink(s,true);
      if(v.state==='cancelled')close(s);else accept(s,v);
      return v;
    });
  })(1);
}
function leave(){
  var s=cur;if(!s)return;
  close(s);
  post('act',{game:s.game,key:s.key,do:'leave'},{keepalive:true});
}
function resume(){
  var s=stored();if(!s||!s.game||cur)return Promise.resolve({error:'no_game'});
  return post('wait',{game:s.game,key:s.key,rev:-1}).then(function(v){
    if(v.error){if(v.error==='no_game')store(null);return v;}
    v.key=s.key;return open(v);
  });
}

/* закрыл страницу во время поиска: не держать место, соперник попал бы в пустую партию */
window.addEventListener('pagehide',function(){if(cur&&cur.state==='waiting'&&cur.online)leave();});

window.Net={start:function(h){on=h;},
  create:function(o){return enter('create',o);},join:function(pin){return enter('join',{pin:pin});},find:function(){return enter('find',{});},
  act:act,cancel:function(){return act('cancel');},leave:leave,resume:resume,
  active:function(){return !!cur;},linked:function(){return !cur||cur.link;}};
})();
