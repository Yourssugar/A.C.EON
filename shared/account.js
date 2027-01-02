/* Twenty Words: аккаунт на сайте. Тот же аккаунт, что в Twenty Words Launcher.
   Запросы идут прямо к службе аккаунтов. Вход хранится в cookie HttpOnly, которую ставит
   служба: скриптам страницы она не видна, поэтому токена здесь нет и быть не должно.

   TWAccount.call('login', {login, password})   запрос по имени из списка OPS
       ответ: объект службы или {error:'код'}; без сети или сервера {error:'offline'}
   TWAccount.hint()   {nick, avatar} последнего входа в этом браузере или null.
       Только для показа ника до ответа службы, доступа не даёт.
   TWAccount.base   адрес службы, по нему же играют в шахматы по сети (games/chess/js/net.js)
   TWAccount.button(a)   превращает ссылку в кнопку аккаунта: "аккаунт" для гостя, аватар и ник
       после входа. Внутри: .acc-pic (значок или аватар), b (заголовок), i (подпись).
       Гость запросов к службе не делает, проверка входа идёт только при сохранённом hint. */
(function(){
'use strict';
if(window.TWAccount)return;

var LOCAL=location.hostname==='localhost';           // проверка на своём компьютере
var BASE=LOCAL?'http://localhost:8795':'https://accounts.twentywordsstudio.com';
var KEY='aceon:account', TIMEOUT=15000;
var ROOT=new URL('../',document.currentScript.src);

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
  saves:['POST','/v1/me/saves'],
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

/* opts.keepalive: запрос доживёт до конца, даже если страницу закрывают (тело до 64 КБ) */
function call(op,args,opts){
  var o=OPS[op], body=args?Object.assign({},args):null, path=o[1];
  if(op==='endSession'){ path+=encodeURIComponent(body.id); body=null; }
  if(o[2]&&o[2].device)body.device=device();
  var text=body?JSON.stringify(body):undefined;
  var ctl=new AbortController(), timer=setTimeout(function(){ ctl.abort(); },TIMEOUT);
  return fetch(BASE+path,{
    method:o[0], credentials:'include', cache:'no-store', signal:ctl.signal,
    headers:body?{'Content-Type':'application/json'}:{},
    body:text, keepalive:!!(opts&&opts.keepalive&&text&&text.length<20000)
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

/* заголовок и подпись кнопки для гостя, подпись после входа */
var TEXT={
  en:['ACCOUNT','SIGN IN OR SIGN UP','MY ACCOUNT'],
  ru:['АККАУНТ','ВХОД И РЕГИСТРАЦИЯ','МОЙ АККАУНТ'],
  de:['KONTO','ANMELDEN ODER ERSTELLEN','MEIN KONTO'],
  fr:['COMPTE','CONNEXION, INSCRIPTION','MON COMPTE'],
  es:['CUENTA','ACCESO Y REGISTRO','MI CUENTA'],
  it:['ACCOUNT','ACCESSO E REGISTRAZIONE','IL MIO ACCOUNT'],
  pl:['KONTO','LOGOWANIE I REJESTRACJA','MOJE KONTO']
};
var USER='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.2" r="3"/><path d="M2.4 14c.5-3.1 2.7-4.6 5.6-4.6s5.1 1.5 5.6 4.6"/></svg>';

function button(a){
  a.innerHTML='<span class="acc-pic"></span><span class="acc-t"><b></b><i></i></span>';
  a.href=new URL('account/',ROOT).href;
  var pic=a.querySelector('.acc-pic'), name=a.querySelector('b'), sub=a.querySelector('i');
  function paint(){
    var h=hint(), x=TEXT[document.documentElement.lang]||TEXT.en;
    a.classList.toggle('in',!!h);
    name.textContent=h?h.nick:x[0]; sub.textContent=h?x[2]:x[1];
    a.title=name.textContent+' / '+sub.textContent;
    if(!h){ pic.innerHTML=USER; return; }
    pic.textContent='';
    if(!/^[a-z-]{1,24}$/.test(h.avatar)){ pic.textContent=h.nick.charAt(0).toUpperCase(); return; }
    var im=new Image(); im.alt=''; im.src=new URL('account/avatars/'+h.avatar+'.webp',ROOT).href;
    im.onerror=function(){ im.remove(); pic.textContent=h.nick.charAt(0).toUpperCase(); };
    pic.appendChild(im);
  }
  paint();
  if(window.I18n)I18n.onChange(paint);
  /* вход или выход на странице аккаунта, открытой в портале или другой вкладке */
  window.addEventListener('storage',function(e){ if(e.key===KEY||e.key===null)paint(); });
  if(hint())call('me').then(paint);
}

window.TWAccount={base:BASE,call:call,hint:hint,button:button};
})();
