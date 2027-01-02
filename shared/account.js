/* Twenty Words: аккаунт на сайте. Тот же аккаунт, что в Twenty Words Launcher.
   Запросы идут прямо к службе аккаунтов. Вход хранится в cookie HttpOnly, которую ставит
   служба: скриптам страницы она не видна, поэтому токена здесь нет и быть не должно.

   TWAccount.call('login', {login, password})   запрос по имени из списка OPS
       ответ: объект службы или {error:'код'}; без сети или сервера {error:'offline'}
   TWAccount.hint()   {nick, avatar} последнего входа в этом браузере или null.
       Только для показа ника до ответа службы, доступа не даёт. */
(function(){
'use strict';
if(window.TWAccount)return;

var LOCAL=location.hostname==='localhost';           // проверка на своём компьютере
var BASE=LOCAL?'http://localhost:8795':'https://accounts.twentywordsstudio.com';
var KEY='aceon:account', TIMEOUT=15000;

/* device: добавить название браузера, оно видно в списке устройств */
var OPS={
  info:['GET','/v1/info'],
  register:['POST','/v1/register'],
  resend:['POST','/v1/register/resend'],
  confirm:['POST','/v1/register/confirm',{device:1}],
  login:['POST','/v1/login',{device:1}],
  forgot:['POST','/v1/password/forgot'],
  reset:['POST','/v1/password/reset',{device:1}],
  logout:['POST','/v1/logout'],
  me:['GET','/v1/me'],
  update:['PATCH','/v1/me'],
  accept:['POST','/v1/me/accept'],
  password:['POST','/v1/me/password'],
  email:['POST','/v1/me/email'],
  emailConfirm:['POST','/v1/me/email/confirm'],
  sessions:['GET','/v1/me/sessions'],
  endSession:['DELETE','/v1/me/sessions/'],
  exportData:['GET','/v1/me/export'],
  remove:['DELETE','/v1/me']
};

function device(){
  var u=navigator.userAgent;
  var b=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/YaBrowser\//.test(u)?'Yandex':/SamsungBrowser\//.test(u)?'Samsung Internet':
    /Firefox\/|FxiOS\//.test(u)?'Firefox':/Chrome\/|CriOS\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Browser';
  var s=/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iOS':/Windows/.test(u)?'Windows':/Mac OS X/.test(u)?'macOS':/Linux/.test(u)?'Linux':'';
  return b+(s?', '+s:'');
}

function hint(){ try{ var h=JSON.parse(localStorage.getItem(KEY)||'null'); return h&&h.nick?h:null; }catch(e){ return null; } }
function remember(a){
  try{ if(a)localStorage.setItem(KEY,JSON.stringify({v:1,nick:a.nick,avatar:a.avatar||''})); else localStorage.removeItem(KEY); }catch(e){}
}

function call(op,args){
  var o=OPS[op], body=args?Object.assign({},args):null, path=o[1];
  if(op==='endSession'){ path+=encodeURIComponent(body.id); body=null; }
  if(o[2]&&o[2].device)body.device=device();
  var ctl=new AbortController(), timer=setTimeout(function(){ ctl.abort(); },TIMEOUT);
  return fetch(BASE+path,{
    method:o[0], credentials:'include', cache:'no-store', signal:ctl.signal,
    headers:body?{'Content-Type':'application/json'}:{},
    body:body?JSON.stringify(body):undefined
  }).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(d){
      if(!r.ok){
        var code=typeof d.error==='string'?d.error:'server';
        if(code==='unauthorized')remember(null);
        return {error:code,tries_left:d.tries_left};
      }
      if(d.account)remember(d.account);
      if(op==='logout'||op==='remove')remember(null);
      return d;
    });
  }).catch(function(){ return {error:'offline'}; }).then(function(d){ clearTimeout(timer); return d; });
}

window.TWAccount={call:call,hint:hint};
})();
