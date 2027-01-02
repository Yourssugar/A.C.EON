/* Страница аккаунта: регистрация по приглашению, вход, сброс пароля и кабинет.
   Порядок экранов и тексты как в Twenty Words Launcher (src/renderer/account.js).
   Данные с сервера попадают на страницу только через textContent, innerHTML не используется.

   Ссылка с кодом: /account/#invite=TW-XXXX-XXXX-XXXX сразу открывает регистрацию.
   Часть после # на сервер не уходит. */
(function(){
'use strict';

// Пароль вводят только по https. По http служба вход с сайта всё равно не пустит.
// Страница может стоять в окне портала главной, поэтому переводится вся вкладка.
if(location.protocol==='http:'&&location.hostname!=='localhost'){
  top.location.replace('https://'+location.host+location.pathname+location.hash);
  return;
}

var t=I18n.t, api=TWAccount.call;
var app=document.getElementById('app');
var AGE_KEY='aceon:agegate';   // ответ "младше 16" держится сутки, чтобы не перебирать год
var FACES=['robot','cat','fox','owl','ghost','astronaut','wizard','knight','dragon','alien','panda','frog','octopus','bunny','pumpkin','snowman',
  'strawberry','orange','watermelon','blueberry','apple','pineapple','peach','lemon','pear','cherry',
  'scholar','baker','cosmo','gardener','fairy','singer','postman','paleo','sledder','rainy','magician',
  'snowfall','potter','autumn','rain-walk','harbor'];

var me=null;          // аккаунт или null
var info=null;        // режим регистрации и версии документов
var view='loading';
var form={};          // введённое, живёт только в памяти страницы
var error='';
var busy=false;
var resendAt=0, resendTimer=null;
var pick=false;       // открыт выбор аватара
var nickEdit=false, mailSent=false;

/* ── помощники ── */
function el(tag,attrs){
  var n=document.createElement(tag), i, k, c;
  for(k in attrs||{}){
    var v=attrs[k];
    if(v===false||v==null)continue;
    if(k==='text')n.textContent=v;
    else if(k==='on')for(c in v)n.addEventListener(c,v[c]);
    else n.setAttribute(k,v===true?'':v);
  }
  for(i=2;i<arguments.length;i++){
    c=arguments[i];
    if(Array.isArray(c))c.forEach(function(x){ if(x)n.appendChild(x); });
    else if(c)n.appendChild(c);
  }
  return n;
}
function btn(text,fn,cls){ return el('button',{type:'button','class':cls||'btn',text:text,on:{click:fn}}); }
function link(text,fn){ return btn(text,fn,'link'); }
function errText(r){
  if(r.error==='offline')return t('offline');
  if(r.error==='bad_code'&&typeof r.tries_left==='number')return t('err.bad_code_left',{n:r.tries_left});
  var k='err.'+r.error, s=t(k);
  return s===k?t('err.unknown',{code:r.error}):s;
}
function day(s){
  if(!s)return '';
  var d=new Date(s.length===10?s+'T12:00:00':s);
  return isNaN(d)?s:d.toLocaleDateString(I18n.lang);
}
var toastTimer=null;
function toast(s){
  var b=document.getElementById('toast');
  b.textContent=s; b.classList.add('on');
  clearTimeout(toastTimer); toastTimer=setTimeout(function(){ b.classList.remove('on'); },4000);
}
function digits(s){ return String(s||'').replace(/\D/g,''); }
function val(k){ return String(form[k]||'').trim(); }

function field(name,label,o){
  o=o||{};
  var inp=el('input',{'class':'in'+(o.code?' code':''),name:o.name||name,type:o.type||'text',maxlength:o.max||254,
    autocomplete:o.auto||'off',placeholder:o.ph,inputmode:o.mode,spellcheck:'false',autocapitalize:'none',
    on:{input:function(){ form[name]=inp.value; }}});
  inp.value=form[name]||'';
  var eye=o.type==='password'&&btn(t('show'),function(){
    var open=inp.type==='password';
    inp.type=open?'text':'password'; eye.textContent=t(open?'hide':'show');
  },'link eye');
  return el('label',{'class':'field'},el('span',{text:label}),
    el('span',{'class':'inrow'+(eye?' haseye':'')},inp,eye),
    o.hint&&el('span',{'class':'hint',text:o.hint}));
}
var codeField=function(name){ return field(name,t('code'),{code:true,max:6,mode:'numeric',auto:'one-time-code'}); };
function errBox(){ return error?el('div',{'class':'err',role:'alert',text:error}):null; }
function submitBtn(text,cls){ var b=el('button',{type:'submit','class':cls||'btn main',text:text}); b.disabled=busy; return b; }
/* card: окно с формой. kids: содержимое, go: отправка */
function card(title,go,kids){
  return el('div',{'class':'glass box'},el('h2',{text:title}),
    el('form',{novalidate:true,on:{submit:function(e){ e.preventDefault(); if(!busy)go(); }}},kids));
}
function docLinks(){
  return el('div',{'class':'links'},link(t('terms'),function(){ openDoc('terms'); }),link(t('privacy'),function(){ openDoc('privacy'); }));
}

function go(v,keepError){ view=v; if(!keepError)error=''; render(true); }
function fail(s){ error=s; render(); var b=app.querySelector('.err'); if(b)b.scrollIntoView({block:'nearest'}); }
/* запрос с блокировкой кнопок; ответ приходит в fn только без ошибки */
function run(op,args,fn){
  busy=true; error='';
  app.querySelectorAll('button[type=submit]').forEach(function(b){ b.disabled=true; });
  return api(op,args).then(function(r){
    busy=false;
    if(r.error==='unauthorized'&&me){ TWSync.leave(); me=null; form={}; view='login'; fail(errText(r)); return; }
    if(r.error==='needs_accept'){ go('accept'); return; }
    if(r.error){ fail(errText(r)); return; }
    fn(r);
  });
}
/* прогресс аккаунта встаёт на место гостевого; если его ещё не было, спросить о переносе */
function progress(){
  if(!me||me.needs_accept)return;
  TWSync.enter(me).then(function(r){ TWSync.ask(); paintProgress(); });
}
var progRow=null;
function paintProgress(){
  if(!progRow||!progRow.isConnected)return;
  var s=TWSync.status(), row=progRow;
  row.textContent='';
  var key={saved:'progSaved',wait:'progWait',ask:'progAsk',accept:'progAccept',full:'progFull'}[s.state]||'progOff';
  row.appendChild(el('p',{'class':'hint',text:t(key,{d:s.at?new Date(s.at).toLocaleString(I18n.lang,{dateStyle:'medium',timeStyle:'short'}):''})}));
  if(s.state==='ask')row.appendChild(el('div',{'class':'acts'},btn(t('progAskBtn'),TWSync.ask,'btn main')));
  if(s.state==='wait'||s.state==='guest')row.appendChild(el('div',{'class':'acts'},btn(t('retry'),progress)));
}
TWSync.onChange(paintProgress);

function signedIn(a,key){
  me=a; form={}; pick=nickEdit=mailSent=false;
  clearInterval(resendTimer);
  go(a.needs_accept?'accept':'cabinet');
  toast(t(key,{nick:a.nick}));
  progress();
}

/* ── экраны ── */
var V={};
V.loading=function(){ return el('div',{'class':'glass box'},el('p',{text:t('loading')})); };
V.offline=function(){
  return el('div',{'class':'glass box'},el('h2',{text:t('offlineTitle')}),el('p',{text:t('offline')}),
    el('div',{'class':'acts'},btn(t('retry'),boot,'btn main')));
};
V.login=function(){
  return card(t('loginTitle'),function(){
    if(!val('login')||!form.password)return fail(t('err.need_fields'));
    busy=true; render();
    api('login',{login:val('login'),password:form.password}).then(function(r){
      busy=false;
      if(r.account)return signedIn(r.account,'loggedIn');
      if(r.error==='not_verified'){
        if(val('login').indexOf('@')<0)return fail(t('needEmail'));
        form.email=val('login'); form.password='';
        return api('resend',{email:form.email}).then(function(){ resendAt=Date.now()+60000; go('code'); });
      }
      fail(errText(r));
    });
  },[
    field('login',t('loginField'),{auto:'username',name:'username'}),
    field('password',t('password'),{type:'password',auto:'current-password',max:200}),
    errBox(),
    el('div',{'class':'acts'},submitBtn(t('login'))),
    el('div',{'class':'links'},link(t('forgotLink'),function(){ go('forgot'); }),link(t('register'),startRegister))
  ]);
};
V.message=function(){
  return el('div',{'class':'glass box'},el('h2',{text:t('title')}),el('p',{text:form.message}),
    el('div',{'class':'acts'},btn(t('login'),function(){ go('login'); },'btn main')));
};
V.age=function(){
  var cy=new Date().getFullYear(), border=+form.year===cy-16, y;
  var sel=el('select',{'class':'in',name:'year',on:{change:function(){ form.year=sel.value; delete form.turned; error=''; render(); app.querySelector('select').focus(); }}},
    el('option',{value:'',text:''}));
  for(y=cy-5;y>=cy-100;y--)sel.appendChild(el('option',{value:y,text:y}));
  sel.value=form.year||'';
  function turn(v){ var b=btn(t(v?'ageYes':'ageNo'),function(){ form.turned=v; render(); },'btn'+(form.turned===v?' main':'')); b.setAttribute('aria-pressed',form.turned===v); return b; }
  return card(t('ageTitle'),function(){
    var year=+form.year;
    if(!year||(border&&form.turned===undefined))return fail(t('err.need_fields'));
    var ok=year<cy-16||(border&&form.turned);
    delete form.year; delete form.turned;          // год рождения нигде не сохраняется
    if(!ok){ try{ localStorage.setItem(AGE_KEY,Date.now()+864e5); }catch(e){} return go('young'); }
    form.age16=true; go('register');
  },[
    el('p',{text:t('ageText')}),
    el('label',{'class':'field'},el('span',{text:t('agePick')}),sel),
    border&&el('p',{text:t('ageBorder')}),
    border&&el('div',{'class':'acts'},turn(true),turn(false)),
    errBox(),
    el('div',{'class':'acts'},submitBtn(t('next')),btn(t('cancel'),function(){ go('login'); }))
  ]);
};
V.young=function(){
  return el('div',{'class':'glass box'},el('h2',{text:t('youngTitle')}),el('p',{text:t('youngText')}),
    el('div',{'class':'acts'},el('a',{'class':'btn main',href:'../games/',target:'_top',text:t('youngBack')})));
};
V.register=function(){
  var invite=info.registration==='invite';
  var agree=el('input',{type:'checkbox',on:{change:function(){ form.agree=agree.checked; }}});
  agree.checked=!!form.agree;
  return card(t('regTitle'),function(){
    if((invite&&!val('invite'))||!val('nick')||!val('email')||!form.password)return fail(t('err.need_fields'));
    if(!form.agree)return fail(t('err.need_agree'));
    run('register',{invite:val('invite'),nick:val('nick'),email:val('email'),password:form.password,
      age16:form.age16===true,terms:info.terms,privacy:info.privacy,lang:I18n.lang},function(){
      form={email:val('email')}; resendAt=Date.now()+60000; go('code');
    });
  },[
    invite&&field('invite',t('invite'),{hint:t('inviteHint'),max:40,ph:'TW-XXXX-XXXX-XXXX',code:true}),
    field('nick',t('nick'),{hint:t('nickHint'),max:20,auto:'username',name:'username'}),
    field('email',t('email'),{hint:t('emailHint'),type:'email',auto:'email'}),
    field('password',t('password'),{hint:t('passwordHint'),type:'password',auto:'new-password',max:200}),
    docLinks(),
    el('label',{'class':'check'},agree,el('span',{text:t('agree')})),
    errBox(),
    el('div',{'class':'acts'},submitBtn(t('create')),btn(t('cancel'),function(){ form={}; go('login'); }))
  ]);
};
V.code=function(){
  var again=link('',function(){
    resendAt=Date.now()+60000; tick();
    api('resend',{email:form.email}).then(function(r){ if(r.error)fail(errText(r)); else toast(t('resent')); });
  });
  function tick(){
    var left=Math.ceil((resendAt-Date.now())/1000);
    again.disabled=left>0; again.textContent=left>0?t('resendIn',{s:left}):t('resend');
    if(left<=0||!again.isConnected)clearInterval(resendTimer);
  }
  clearInterval(resendTimer); resendTimer=setInterval(tick,1000); setTimeout(tick,0);
  return card(t('codeTitle'),function(){
    if(digits(form.code).length!==6)return fail(t('err.bad_code'));
    run('confirm',{email:form.email,code:digits(form.code)},function(r){ signedIn(r.account,'welcome'); });
  },[
    el('p',{text:t('codeText',{email:form.email})}),
    codeField('code'),errBox(),
    el('div',{'class':'acts'},submitBtn(t('confirm')),btn(t('cancel'),function(){ form={}; go('login'); })),
    el('div',{'class':'links'},again)
  ]);
};
V.forgot=function(){
  return card(t('forgotTitle'),function(){
    if(!val('login'))return fail(t('err.need_fields'));
    run('forgot',{login:val('login')},function(){ form={login:val('login')}; go('reset'); });
  },[
    el('p',{text:t('forgotText')}),
    field('login',t('loginField'),{auto:'username',name:'username'}),errBox(),
    el('div',{'class':'acts'},submitBtn(t('sendCode')),btn(t('back'),function(){ go('login'); }))
  ]);
};
V.reset=function(){
  return card(t('resetTitle'),function(){
    if(digits(form.code).length!==6||!form.password)return fail(t('err.need_fields'));
    run('reset',{login:val('login'),code:digits(form.code),password:form.password},function(r){ signedIn(r.account,'passwordSaved'); });
  },[
    el('p',{text:t('resetText')}),
    codeField('code'),
    field('password',t('newPassword'),{type:'password',hint:t('passwordHint'),auto:'new-password',max:200}),errBox(),
    el('div',{'class':'acts'},submitBtn(t('savePassword')),btn(t('back'),function(){ form.code=form.password=''; go('forgot'); }))
  ]);
};
V.accept=function(){
  return card(t('acceptTitle'),function(){
    run('info',null,function(i){
      info=i;
      run('accept',{terms:i.terms,privacy:i.privacy},function(r){ me=r.account; go('cabinet'); progress(); });
    });
  },[
    el('p',{text:t('acceptText')}),docLinks(),errBox(),
    el('div',{'class':'acts'},submitBtn(t('acceptBtn')),btn(t('later'),function(){ go('cabinet'); }))
  ]);
};

/* ── кабинет ── */
function face(a,cls){
  if(FACES.indexOf(a.avatar)>=0)return el('img',{'class':cls,src:'avatars/'+a.avatar+'.webp',alt:'',width:88,height:88});
  return el('div',{'class':cls,'aria-hidden':'true',text:a.nick.charAt(0).toUpperCase()});
}
function saveMe(patch,key){
  return run('update',patch,function(r){ me=r.account; pick=nickEdit=false; render(); toast(t(key)); });
}
/* сначала отправить прогресс, потом выйти: после выхода служба его не примет */
function logout(){
  busy=true; render();
  TWSync.push().then(function(){
    busy=false;
    run('logout',null,function(){ TWSync.leave(); me=null; form={}; go('login'); toast(t('loggedOut')); });
  });
}
/* block: раздел кабинета; ошибка показывается внутри того раздела, где нажали */
var errAt='';
function block(id,title,goFn,kids,cls){
  var inner=errAt===id?[].concat(kids,errBox()):kids;
  return el('section',{'class':'glass '+(cls||'')},title&&el('h2',{text:title}),
    goFn?el('form',{novalidate:true,on:{submit:function(e){ e.preventDefault(); if(busy)return; errAt=id; goFn(); }}},inner):el('div',{},inner));
}
V.cabinet=function(){
  var wait=me.nick_change_after&&new Date(me.nick_change_after)>new Date();
  var who=[el('div',{'class':'who'},face(me,'face'),
    el('div',{'class':'who-t'},el('div',{'class':'who-n',text:me.nick}),
      el('div',{'class':'hint',text:me.email||''}),
      el('div',{'class':'hint',text:t('createdRow')+': '+day(me.created)})),
    btn(t('logout'),function(){ errAt='who'; logout(); }))];
  if(nickEdit)who.push(field('nick',t('nick'),{hint:t('nickHint'),max:20}),
    el('div',{'class':'acts'},submitBtn(t('save')),btn(t('cancel'),function(){ nickEdit=false; error=''; render(); })));
  else who.push(el('div',{'class':'links'},
    link(t('avatarChange'),function(){ pick=!pick; render(); }),
    wait?el('span',{'class':'hint',text:t('nickWait',{d:day(me.nick_change_after)})}):
      link(t('nickChange'),function(){ nickEdit=true; pick=false; form.nick=me.nick; render(); app.querySelector('input[name=nick]').focus(); })));
  if(pick)who.push(el('div',{'class':'faces'},[''].concat(FACES).map(function(id){
    var b=el('button',{type:'button','aria-pressed':String((me.avatar||'')===id),'aria-label':id||t('avatarNone'),on:{click:function(){ errAt='who'; saveMe({avatar:id},'avatarSaved'); }}},
      id&&el('img',{src:'avatars/'+id+'.webp',alt:'',loading:'lazy',width:64,height:64}));
    if(!id)b.textContent=me.nick.charAt(0).toUpperCase();
    return b;
  })));

  var mail=mailSent?[
    el('p',{'class':'hint',text:t('emailCodeText')}),codeField('mailCode'),
    el('div',{'class':'acts'},submitBtn(t('confirm'),'btn'),btn(t('cancel'),function(){ mailSent=false; render(); }))
  ]:[
    field('newEmail',t('newEmail'),{type:'email',auto:'email'}),
    field('mailPass',t('password'),{type:'password',auto:'current-password',max:200}),
    el('div',{'class':'acts'},submitBtn(t('sendCode'),'btn'))
  ];

  var list=el('div',{'class':'list'},el('p',{'class':'hint',text:t('loading')}));
  api('sessions').then(function(r){
    list.textContent='';
    if(r.error){ list.appendChild(el('p',{'class':'hint',text:errText(r)})); return; }
    (r.sessions||[]).forEach(function(s){
      list.appendChild(el('div',{'class':'row'},
        el('span',{},el('span',{text:s.device||'?'}),el('span',{'class':'hint',text:s.current?t('thisDevice'):t('lastSeen',{d:day(s.last_seen)})})),
        !s.current&&btn(t('endSession'),function(){ errAt='dev'; run('endSession',{id:s.id},function(){ render(); toast(t('sessionEnded')); }); })));
    });
  });

  progRow=el('div',{}); setTimeout(paintProgress,0);

  var del=submitBtn(t('deleteBtn'),'btn bad');
  return el('div',{'class':'cab'},
    me.needs_accept&&block('acc',t('acceptTitle'),null,[el('div',{'class':'acts'},btn(t('next'),function(){ go('accept'); },'btn main'))],'wide'),
    block('who','',function(){
      if(!val('nick'))return fail(t('err.need_fields'));
      if(val('nick')===me.nick){ nickEdit=false; return render(); }
      saveMe({nick:val('nick')},'nickSaved');
    },who,'wide'),
    block('prog',t('progTitle'),null,[el('p',{text:t('progText')}),progRow],'wide'),
    block('pass',t('passwordTitle'),function(){
      if(!form.oldPass||!form.newPass)return fail(t('err.need_fields'));
      run('password',{old:form.oldPass,'new':form.newPass},function(){ form.oldPass=form.newPass=''; render(); toast(t('passwordChanged')); });
    },[
      field('oldPass',t('oldPassword'),{type:'password',auto:'current-password',max:200}),
      field('newPass',t('newPassword'),{type:'password',hint:t('passwordHint'),auto:'new-password',max:200}),
      el('div',{'class':'acts'},submitBtn(t('changePassword'),'btn'))
    ]),
    block('mail',t('emailTitle'),function(){
      if(mailSent){
        if(digits(form.mailCode).length!==6)return fail(t('err.bad_code'));
        return run('emailConfirm',{code:digits(form.mailCode)},function(r){ me=r.account; mailSent=false; form.mailCode=''; render(); toast(t('emailSaved')); });
      }
      if(!val('newEmail')||!form.mailPass)return fail(t('err.need_fields'));
      run('email',{email:val('newEmail'),password:form.mailPass},function(){ mailSent=true; form.newEmail=form.mailPass=''; render(); });
    },mail),
    block('dev',t('devices'),null,[list]),
    block('data',t('dataTitle'),null,[
      el('p',{'class':'hint',text:t('dataText')}),
      el('div',{'class':'acts'},btn(t('exportBtn'),function(){ errAt='data'; run('exportData',null,saveFile); })),
      docLinks()
    ]),
    block('del',t('deleteTitle'),function(){
      if(!form.delPass)return fail(t('err.need_fields'));
      if(!del.classList.contains('sure')){ del.classList.add('sure'); del.textContent=t('deleteSure'); return; }   // второе нажатие удаляет
      run('remove',{password:form.delPass},function(){ TWSync.leave(true); me=null; form={}; go('login'); toast(t('deleted')); });
    },[
      el('p',{'class':'hint',text:t('deleteText')}),
      field('delPass',t('password'),{type:'password',auto:'current-password',max:200}),
      el('div',{'class':'acts'},del)
    ],'wide')
  );
};
function saveFile(d){
  var url=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));
  var a=el('a',{href:url,download:'twenty-words-account.json'});
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); },10000);
  render();
}

/* ── документы: черновики в docs/<вид>.<язык>.md, пока только русские ── */
function inline(parent,s){
  s.split(/\*\*(.+?)\*\*/).forEach(function(p,i){ if(p)parent.appendChild(i%2?el('b',{text:p}):document.createTextNode(p)); });
  return parent;
}
function openDoc(kind){
  function get(l){ return fetch('docs/'+kind+'.'+l+'.md').then(function(r){ if(!r.ok)throw 0; return r.text(); }); }
  get(I18n.lang).catch(function(){ return get('ru').then(function(x){ return {ru:x}; }); }).then(function(x){
    var other=typeof x!=='string', box=el('div',{'class':'doc-in'}), ul=null;
    (other?x.ru:x).split(/\r?\n/).forEach(function(s){
      if(/^- /.test(s)){ if(!ul)box.appendChild(ul=el('ul')); ul.appendChild(inline(el('li'),s.slice(2))); return; }
      ul=null;
      if(/^# /.test(s)){ box.appendChild(el('h2',{text:s.slice(2)})); if(other)box.appendChild(el('p',{'class':'hint',text:t('docRu')})); }
      else if(/^#+ /.test(s))box.appendChild(el('h3',{text:s.replace(/^#+ /,'')}));
      else if(s.trim())box.appendChild(inline(el('p'),s));
    });
    var dlg=el('dialog',{'class':'doc','aria-label':t(kind),on:{close:function(){ dlg.remove(); },click:function(e){ if(e.target===dlg)dlg.close(); }}},
      box,el('div',{'class':'acts'},btn(t('close'),function(){ dlg.close(); },'btn main')));
    document.body.appendChild(dlg); dlg.showModal(); dlg.scrollTop=0;
  }).catch(function(){ toast(t('docFail')); });
}

/* ── запуск ── */
function render(focus){
  if(view!=='cabinet')errAt='';
  app.textContent='';
  app.appendChild((V[view]||V.loading)());
  if(focus&&view!=='cabinet'&&view!=='loading'){ var i=app.querySelector('input:not([type=checkbox]),select'); if(i)i.focus({preventScroll:true}); window.scrollTo(0,0); }
}
function startRegister(){
  var gate=0; try{ gate=+localStorage.getItem(AGE_KEY)||0; }catch(e){}
  if(gate>Date.now())return go('young');
  api('info').then(function(i){
    if(i.error)return i.error==='offline'?go('offline'):fail(errText(i));
    info=i;
    if(i.registration==='closed'){ form.message=t('closed'); return go('message'); }
    go('age');
  });
}
function boot(){
  go('loading');
  var m=/^#invite=([\w-]{1,40})$/.exec(location.hash);
  if(m){ form.invite=m[1].toUpperCase(); history.replaceState(null,'',location.pathname); }
  api('me').then(function(r){
    if(r.account){ me=r.account; go(me.needs_accept?'accept':'cabinet'); return progress(); }
    if(r.error==='offline')return go('offline');
    if(form.invite)return startRegister();
    go('login');
  });
}

/* пришли из ARCADE: "назад" ведёт туда же */
if(/\/games\/(index\.html)?$/.test(document.referrer.split(/[?#]/)[0])&&document.referrer.indexOf(location.origin)===0){
  var backLink=document.getElementById('back');
  backLink.setAttribute('href','../games/'); backLink.querySelector('span').dataset.i18n='youngBack';
}

var sel=document.getElementById('lang');
I18n.langs.forEach(function(l){ sel.appendChild(el('option',{value:l.code,text:l.name})); });
sel.value=I18n.lang;
sel.addEventListener('change',function(){ I18n.set(sel.value); });
I18n.onChange(function(l){ sel.value=l; error=''; render(); });
I18n.apply();

/* небо по времени суток, как на главной и в INFO */
(function(){
  var h=new Date().getHours(), g=h<5?'night':h<10?'dawn':h<17?'day':h<21?'dusk':'eve';
  var src='../home/u/sky/'+g+'_'+('0'+(1+Math.random()*10|0)).slice(-2)+'.webp?v=1', im=new Image();
  im.onload=function(){ var s=document.getElementById('sky'); s.style.backgroundImage='url("'+src+'")'; s.classList.add('on'); };
  im.src=src;
})();

/* внутри портала главной «На главную» закрывает портал без перезагрузки */
(function(){
  var inside; try{ inside=window.self!==window.top; }catch(e){ inside=true; }
  if(!inside)return;
  function tell(m){ try{ window.parent.postMessage({aceon:m},location.origin); }catch(e){} }
  tell('ready');
  document.getElementById('back').addEventListener('click',function(e){ e.preventDefault(); tell('close'); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!document.querySelector('dialog[open]'))tell('close'); });
})();

boot();
})();
