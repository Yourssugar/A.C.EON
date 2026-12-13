/* LAYER_01 / тема 06 "Осторожно: данные и мошенники": подробная страница.
   Устроена как темы 04-05: разделы въезжают при прокрутке (.rv -> .in), фон меняется по текущему разделу, робот NODE (../../bot.js) комментирует.
   Пособия: lt светофор данных, mk закрась лишнее, sw найди переключатель, fr обман или нет, fx что делать первым, qz три вопроса.
   За проверку даётся наклейка темы, хранится в Store('aicourse').l01.deep. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const AU=window.AceonUniverse||{id:2,capMs:16,dprCap:1.5};
const TIER=AU.id||2;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR=window.Trace||null;
const TOPIC='careful';
if(RM)document.documentElement.classList.add('nomo');

/* ---------- язык ---------- */
const LL=window.W06_LANG||{};
const CODES=['en','ru','de','fr','es','it','pl'];
const hasI18n=!!(window.I18n&&window.Store);
function readSite(){ try{ return JSON.parse(localStorage.getItem('aceon:site')||'null')||{}; }catch(e){ return {}; } }
let fbLang=(function(){ const s=readSite().lang; if(CODES.indexOf(s)>=0)return s; const n=(navigator.languages||[navigator.language||'en']); for(const c of n){ const k=String(c).slice(0,2).toLowerCase(); if(CODES.indexOf(k)>=0)return k; } return 'en'; })();
const lang=()=>hasI18n?I18n.lang:fbLang;
const D=()=>LL[lang()]||LL.en;
function T(k,v){ const d=D(); let s=d[k]!==undefined?d[k]:(LL.en[k]!==undefined?LL.en[k]:k); if(typeof s==='string'&&v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!==undefined?v[n]:m); return s; }
function setLang(c){
  if(CODES.indexOf(c)<0||c===lang())return;
  if(hasI18n)I18n.set(c); else { fbLang=c; const o=readSite(); o.lang=c; if(!o.v)o.v=1; try{ localStorage.setItem('aceon:site',JSON.stringify(o)); }catch(e){} }
  if(TR)TR.event('lang.change');
  texts(); TOOLS.forEach(t=>t.render());
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

/* печать текста по буквам в элемент */
function typeIn(el,txt,done){
  if(el._ty)clearTimeout(el._ty);
  if(RM){ el.textContent=txt; if(done)done(); return; }
  let i=0; const step=()=>{ i+=3; el.textContent=txt.slice(0,i); if(i<txt.length)el._ty=setTimeout(step,16); else if(done)done(); };
  step();
}

/* ---------- память и наклейка ---------- */
let mem={level:null,l01:{st:[],deep:[]}};
if(window.Store){ try{ Store.define('aicourse',{version:1,defaults:{level:null,l01:{st:[],deep:[]}}}); mem=Store.get('aicourse'); }catch(e){} }
else { try{ const o=JSON.parse(localStorage.getItem('aceon:aicourse')||'null'); if(o)mem=o; }catch(e){} }
if(!mem.l01)mem.l01={st:[]};
if(!Array.isArray(mem.l01.deep))mem.l01.deep=[];
function save(){ if(window.Store){ try{ Store.save('aicourse'); return; }catch(e){} } try{ localStorage.setItem('aceon:aicourse',JSON.stringify(mem)); }catch(e){} }
const done=()=>mem.l01.deep.indexOf(TOPIC)>=0;
function award(){
  if(done())return;
  mem.l01.deep.push(TOPIC); save(); if(TR)TR.event('course.sticker');
  const t=$('toast'); t.querySelector('span').textContent=T('st_got',{n:T('st')});
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2800);
  const b=$('stk'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  stickerUI();
}
function stickerUI(){
  const g=done();
  $('stk').classList.toggle('got',g); $('stk').querySelector('span').textContent=(g?1:0)+'/1';
  $('finBig').classList.toggle('got',g);
}

/* ---------- робот ---------- */
const bot=window.NodeBot?NodeBot.create({base:'../../img/',reduce:RM,
  seqBase:{'seq-cheer':'../img/','seq-facepalm':'../img/','seq-blush':'../img/','seq-think':'../img/','seq-guard':'img/'}}):null;
const bc=$('bot'), bx=bc.getContext('2d'), say=$('say'), hit=$('botHit');
let W=innerWidth,H=innerHeight,DPR=Math.min(AU.dprCap||1.5,devicePixelRatio||1);
let botMode='idle', botFace='happy', modeUntil=0, botT=0, mx=0, my=0, tmx=0, tmy=0;
addEventListener('pointermove',e=>{ tmx=e.clientX/W*2-1; tmy=e.clientY/H*2-1; },{passive:true});
addEventListener('resize',()=>{ W=innerWidth; H=innerHeight; });
function botPlace(){
  const free=W-(Math.max(16,Math.min(96,W*.06))+Math.min(760,W-32))-24;
  if(W<=760||free<200){ const h=Math.min(104,H*.13); return {x:W-h*.36-4,y:H-4,h,small:true}; }
  const h=Math.min(H*.44,free*1.25,380); return {x:W-free/2-8,y:H-14,h,small:false};
}
/* на телефоне робот стоит в углу поверх колонки: если там пособие, гасим его, чтобы не закрывал кнопки и вопросы */
let dockQ=false;
function botDock(){
  dockQ=false;
  let cover=false;
  if(W<=760){ const y0=H-Math.min(104,H*.13)-(say.classList.contains('on')?Math.max(say.offsetHeight,64)+8:0); document.querySelectorAll('.tool').forEach(t=>{ const r=t.getBoundingClientRect(); if(r.top<H&&r.bottom>y0)cover=true; }); }
  document.documentElement.classList.toggle('botdim',cover);
}
const botDockSoon=()=>{ if(!dockQ){ dockQ=true; requestAnimationFrame(botDock); } };
addEventListener('scroll',botDockSoon,{passive:true}); addEventListener('resize',botDockSoon); setTimeout(botDock,300);
let sayT=null, typing=null;
function talk(txt,ms){
  if(!txt)return;
  clearTimeout(sayT); clearTimeout(typing); say.classList.add('on'); say.textContent=''; botDockSoon();
  let i=0; const step=()=>{ say.textContent=txt.slice(0,i); if(i++<txt.length)typing=setTimeout(step,RM?0:20); };
  if(RM)say.textContent=txt; else step();
  if(bot)bot.talk(Math.min(2400,txt.length*45));
  sayT=setTimeout(()=>say.classList.remove('on'),W<=760?Math.min(ms||9e9,Math.max(2200,txt.length*45)):(ms||Math.max(3200,txt.length*70)));
}
/* кадры поверх собранного робота: cheer, facepalm, blush, think (сидя), guard (тсс, замок, щит, палец вверх) */
let sq=null, sqN=0;
function playSeq(name,dur){ if(!bot||RM||TIER<2)return false; const im=bot.seqImg(name); if(!im.complete||!im.naturalWidth)return false; sq={name,t:0,dur:dur||1.7}; return true; }
function react(kind,line){
  if(!bot)return;
  sqN++;
  if(kind==='ok'&&sqN%2===0)playSeq('seq-cheer',1.6);
  else if(kind==='bad'&&sqN%2===1)playSeq('seq-facepalm',1.9);
  else if(kind==='think')playSeq('seq-think',2.2);
  else if(kind==='guard')playSeq('seq-guard',2.8);
  else if(kind==='blush')playSeq('seq-blush',2);
  if(kind==='ok'){ botMode='cheer'; bot.emote('happy',1400); }
  else if(kind==='bad'){ botMode='no'; bot.emote('wow',1200); }
  else if(kind==='guard'){ botMode='cheer'; bot.emote('happy',1500); }
  else if(kind==='think'){ botMode='think'; bot.emote('think',1500); }
  else if(kind==='blush'){ botMode='idle'; bot.emote('wink',1500); }
  modeUntil=botT+1.3;
  if(line!==false)talk(line||pick(T(kind==='bad'?'bad':'ok')),2600);
}
let last=performance.now(), lastDraw=0;
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||!bot)return;
  if(now-lastDraw<(AU.capMs||16)-1)return;
  const dt=Math.min(.1,(now-last)/1000); last=now; lastDraw=now; botT+=dt;
  mx+=(tmx-mx)*Math.min(1,dt*3); my+=(tmy-my)*Math.min(1,dt*3);
  const dw=Math.round(W*DPR), dh=Math.round(H*DPR);
  if(bc.width!==dw||bc.height!==dh){ bc.width=dw; bc.height=dh; }
  bx.setTransform(DPR,0,0,DPR,0,0); bx.clearRect(0,0,W,H);
  const p=botPlace();
  if(botT>modeUntil)botMode='idle';
  bot.set({form:'novice',mode:botMode,face:botFace,look:[mx*.6,my*.3]});
  let sa=0;
  if(sq){ sq.t+=dt; if(sq.t>=sq.dur)sq=null; else { const e=.14; sa=Math.min(1,sq.t/e,(sq.dur-sq.t)/e); bot.drawSeq(bx,sq.name,Math.min(15,sq.t/sq.dur*16),p.x,p.y,p.h,sa); } }
  if(sa<.99)bot.draw(bx,p.x,p.y,p.h,dt,1-sa); else bot.draw(bx,-9999,-9999,1,dt,0);
  const bw=p.h*.62, hh=p.small?p.h*.5:p.h; hit.style.transform='translate('+(p.x-bw/2).toFixed(0)+'px,'+(p.y-p.h).toFixed(0)+'px)'; hit.style.width=bw.toFixed(0)+'px'; hit.style.height=hh.toFixed(0)+'px';
  const sw=say.offsetWidth, sh=say.offsetHeight;
  say.style.transform='translate('+Math.round(Math.max(8,Math.min(W-sw-8,p.x-sw+bw*.3)))+'px,'+Math.round(Math.max(56,p.y-p.h*1.02-sh))+'px)';
}
if(bot){ requestAnimationFrame(frame); hit.addEventListener('click',()=>{ const r=Math.random(); if(r<.34)react('blush'); else if(r<.67)react('guard'); else { bot.jump(); react('ok'); } }); setTimeout(()=>['seq-cheer','seq-facepalm','seq-think','seq-blush','seq-guard'].forEach(n=>bot.seqImg(n)),1200); }
else { bc.style.display='none'; hit.style.display='none'; }

/* ---------- фон и текущий раздел ---------- */
const BG=['../../img/bg-novice','img/w06-light','img/w06-mask','img/w06-switch','img/w06-phone','img/w06-fix','../../img/bg-choose'];
const bgs=$('bgs'), bgEl=[]; let bgCur=-1;
const mob=()=>W/H<.8||W<=760;
BG.forEach(()=>{ const d=document.createElement('div'); d.className='bgi'; bgs.appendChild(d); bgEl.push(d); });
function setBg(i){
  if(i===bgCur)return; bgCur=i;
  bgEl.forEach((d,k)=>{ if(k===i&&!d.dataset.v){ d.style.backgroundImage='url("'+BG[k]+'-'+(mob()?'m':'w')+'.webp")'; d.dataset.v=1; } d.classList.toggle('on',k===i); });
}
let curSec=-1;
const vis=new Map();
const io=new IntersectionObserver(es=>{
  es.forEach(e=>vis.set(e.target,e.intersectionRatio));
  let best=null, br=0; vis.forEach((r,el)=>{ if(r>br){ br=r; best=el; } });
  if(best){ const i=+best.dataset.sec; if(i!==curSec){ curSec=i; setBg(i); botFace='happy'; talk(T('say'+i)); if(i===1||i===4)setTimeout(()=>{ if(curSec===i)react('guard',false); },900); markMenu(); } }
},{threshold:[0,.2,.4,.6]});
document.querySelectorAll('main section').forEach(s=>io.observe(s));
const rio=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); rio.unobserve(e.target); } }),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
function reveal(root){ (root||document).querySelectorAll('.rv:not(.in)').forEach((el,i)=>{ el.style.transitionDelay=((i%4)*.06).toFixed(2)+'s'; rio.observe(el); }); }
reveal();
addEventListener('scroll',()=>{ const h=document.documentElement.scrollHeight-innerHeight; $('prog').style.width=(h>0?scrollY/h*100:0).toFixed(1)+'%'; },{passive:true});
const SEC_ID=['top0','t1','t2','t3','t4','t5','fin'];

/* =========================================================
   Пособия
   ========================================================= */
const TOOLS=[];
function head(n,k,dk){ return '<h3><span class="tag">'+n+'</span><span>'+esc(T(k))+'</span></h3><p class="d">'+esc(T(dk))+'</p>'; }
/* общий ход раундов: перемешанный порядок, счёт, итог с кнопкой "ещё раз" */
function rounds(key,keep){
  const st={order:null,i:0,score:0,ln:null};
  st.start=()=>{ const n=[...Array(D()[key].length).keys()]; st.order=keep?n:shuffle(n); st.i=0; st.score=0; st.ln=lang(); };
  st.need=()=>{ if(!st.order||st.ln!==lang())st.start(); };
  st.cur=()=>D()[key][st.order[st.i]];
  st.fin=()=>st.i>=st.order.length;
  st.end=(box,n,tk,dk,rk,donek,render)=>{
    box.innerHTML=head(n,tk,dk)+(rk?'<div class="qcard">'+esc(T(rk,{s:st.score,t:st.order.length}))+'</div>':'')+'<p class="msg ok">'+esc(T(donek))+'</p><div class="row"><button class="btn ghost" type="button" data-again>'+esc(T('again'))+'</button></div>';
    box.querySelector('[data-again]').addEventListener('click',()=>{ st.start(); render(); });
  };
  return st;
}
function nextBtn(box,id,go){ box.querySelector('#'+id).insertAdjacentHTML('beforeend','<div class="row" style="margin-top:12px"><button class="btn" type="button" data-next>'+esc(T('next'))+'</button></div>'); box.querySelector('#'+id+' [data-next]').addEventListener('click',go); }
function mark(box,sel,right,k){ box.querySelectorAll(sel).forEach(b=>{ b.disabled=true; if(b.dataset.k===right)b.classList.add('ok'); else if(b.dataset.k===k)b.classList.add('no'); }); }

/* 1. Светофор данных: карточка уходит в зелёный, жёлтый или красный */
TOOLS.push((function(){
  const box=$('lt'), R=rounds('lt'), K=['ok','mask','never']; let bin=[];
  function render(){
    if(R.ln!==lang())bin=[];
    R.need();
    if(R.fin())return R.end(box,'01','lt_t','lt_d','lt_res','lt_done',render);
    const c=R.cur();
    box.innerHTML=head('01','lt_t','lt_d')
      +'<p class="qn2">'+esc(T('lt_n',{i:R.i+1,t:R.order.length}))+'</p><div class="qcard ltc in"><img src="img/dt-'+c[1]+'.webp" alt="" width="160" height="160"><span>'+esc(c[0])+'</span></div>'
      +'<div class="pick p3">'+K.map(k=>'<button type="button" data-k="'+k+'"><i class="dot '+k+'"></i>'+esc(T('lt_k_'+k))+'</button>').join('')+'</div>'
      +'<div id="ltR"></div><div class="ltbin">'+bin.map(b=>'<img src="img/dt-'+b[0]+'.webp" alt="" class="'+b[1]+'">').join('')+'</div>';
    box.querySelectorAll('.pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    mark(box,'.pick button',c[2],k);
    if(ok)R.score++;
    bin.push([c[1],c[2]]);
    $('ltR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'ltR',()=>{ R.i++; if(R.fin())bin=[]; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('lt_done')); if(TR)TR.event('course.w06.light'); } });
    react(ok?(c[2]==='never'?'guard':'ok'):'bad',false);
  }
  return {render};
})());

/* 2. Закрась лишнее: куски [текст, метка], пустая метка значит "оставить" */
TOOLS.push((function(){
  const box=$('mk'); let ti=0, ln=null, hid=new Set(), keep=new Set(), sent=false;
  const P=()=>D().mk[ti][0];
  const need=()=>P().map((p,k)=>[p,k]).filter(x=>Array.isArray(x[0])&&x[0][1]).map(x=>x[1]);
  function render(){
    if(ln!==lang()){ ln=lang(); ti=0; hid=new Set(); keep=new Set(); sent=false; }
    const N=need(), fin=hid.size>=N.length;
    box.innerHTML=head('02','mk_t','mk_d')
      +'<div class="mkw"><div><p class="qn2" id="mkLeft">'+esc(fin?T('mk_done'):T('mk_left',{n:N.length-hid.size}))+'</p>'
      +'<div class="paperbox mkt">'+P().map((p,k)=>Array.isArray(p)?(hid.has(k)?'<span class="mp hid" data-k="'+k+'">'+esc(p[1])+'</span>':'<span class="mp'+(keep.has(k)?' keep':'')+'" data-k="'+k+'">'+esc(p[0])+'</span>'):esc(p)).join('')+'</div>'
      +'<div id="mkN"></div>'
      +'<div class="row" style="margin-top:12px"><button class="btn" type="button" id="mkSend"'+(fin&&!sent?'':' disabled')+'>'+esc(T('mk_send'))+'</button><button class="btn ghost" type="button" id="mkNext">'+esc(T('mk_next'))+'</button></div>'
      +'<div id="mkA">'+(sent?ans():'')+'</div></div>'
      +'<img src="img/mk-marker.webp" alt="" width="256" height="256" id="mkM"></div>';
    box.querySelectorAll('.mp:not(.hid)').forEach(s=>s.addEventListener('click',()=>tap(+s.dataset.k)));
    $('mkSend').addEventListener('click',send);
    $('mkNext').addEventListener('click',()=>{ ti=(ti+1)%D().mk.length; hid=new Set(); keep=new Set(); sent=false; render(); });
  }
  const ans=()=>'<div class="mkr"><b>'+esc(T('mk_from'))+'</b><span>'+esc(D().mk[ti][1])+'</span></div>';
  function tap(k){
    const p=P()[k];
    if(!p[1]){ keep.add(k); box.querySelector('.mp[data-k="'+k+'"]').classList.add('keep'); $('mkN').innerHTML='<p class="msg ok res">'+esc(T('mk_keep'))+'</p>'; bot&&bot.emote('wink',900); return; }
    hid.add(k); $('mkN').innerHTML='';
    const M=$('mkM'); M.classList.remove('swipe'); void M.offsetWidth; M.classList.add('swipe');
    const el=box.querySelector('.mp[data-k="'+k+'"]'); el.classList.add('hid'); el.textContent=p[1];
    const N=need(), fin=hid.size>=N.length;
    $('mkLeft').textContent=fin?T('mk_done'):T('mk_left',{n:N.length-hid.size});
    if(fin){ $('mkSend').disabled=false; react('ok',T('mk_done')); }
  }
  function send(){
    if(sent)return; sent=true; $('mkSend').disabled=true;
    botMode='think'; modeUntil=botT+1.2; bot&&bot.emote('think',1200);
    $('mkA').innerHTML='<div class="mkr"><b>'+esc(T('mk_from'))+'</b><span id="mkAT"></span></div>';
    typeIn($('mkAT'),D().mk[ti][1],()=>{ react('ok',false); if(TR)TR.event('course.w06.mask'); });
  }
  return {render};
})());

/* 3. Найди переключатель: условный экран настроек, задание раунда говорит, что сделать */
TOOLS.push((function(){
  const box=$('sw'), R=rounds('sw',true), ROWS=['theme','notif','mem','lang','voice','train','temp'];
  let st={}, order=[], solved=false;
  function setup(){ const c=R.cur(); order=shuffle(ROWS); st={theme:true,notif:Math.random()<.5,mem:Math.random()<.5,lang:false,voice:Math.random()<.5,train:c[1]==='train'?c[2]:Math.random()<.5}; solved=false; }
  function render(){
    const was=R.order&&R.ln===lang(); R.need();
    if(R.fin())return R.end(box,'03','sw_t','sw_d',null,'sw_done',()=>{ setup(); render(); });
    if(!was||!order.length)setup();
    const c=R.cur(), rw=D().sw_rows;
    box.innerHTML=head('03','sw_t','sw_d')
      +'<p class="qn2">'+esc(T('sw_n',{i:R.i+1,t:R.order.length}))+'</p><div class="qcard in swq">'+esc(c[0])+'</div>'
      +'<div class="swp"><div class="swh"><img src="img/sw-gear.webp" alt="" width="256" height="256"><span>'+esc(T('sw_head'))+'</span></div>'
      +order.map(k=>k==='temp'?'<button type="button" class="swr swb" data-k="temp"><span>'+esc(rw.temp)+'</span><i>+</i></button>'
        :'<button type="button" class="swr" data-k="'+k+'" role="switch" aria-checked="'+(st[k]?'true':'false')+'"><span>'+esc(rw[k])+'</span><i class="tg'+(st[k]?' on':'')+'"><em>'+esc(st[k]?T('sw_on'):T('sw_off'))+'</em></i></button>').join('')
      +'</div><div id="swR"></div>';
    box.querySelectorAll('.swr').forEach(b=>b.addEventListener('click',()=>tap(b.dataset.k,b)));
  }
  function paths(){ return '<p class="lbl2" style="margin-top:12px">'+esc(T('sw_real'))+'</p><div class="swpath">'+D().sw_paths.map(p=>'<div><b>'+esc(p[0])+'</b><span>'+esc(p[1])+'</span><span class="tmp">'+esc(p[2])+'</span></div>').join('')+'</div><p class="note">'+esc(T('sw_note'))+'</p>'; }
  function tap(k,b){
    if(solved)return;
    const c=R.cur();
    if(k!==c[1]){
      if(k!=='temp'){ st[k]=!st[k]; b.querySelector('.tg').classList.toggle('on',st[k]); b.querySelector('em').textContent=st[k]?T('sw_on'):T('sw_off'); b.setAttribute('aria-checked',st[k]?'true':'false'); }
      b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
      $('swR').innerHTML='<p class="msg bad res">'+esc(T('sw_wrong',{x:D().sw_rows[k]}))+'</p>';
      react('think',false); return;
    }
    if(k==='train'){ st.train=!st.train; b.querySelector('.tg').classList.toggle('on',st.train); b.querySelector('em').textContent=st.train?T('sw_on'):T('sw_off'); b.setAttribute('aria-checked',st.train?'true':'false'); if(st.train!==c[3]){ $('swR').innerHTML=''; return; } }
    solved=true; b.classList.add('ok'); R.score++;
    $('swR').innerHTML='<p class="msg ok res">'+esc(c[4])+'</p>'+paths();
    nextBtn(box,'swR',()=>{ R.i++; if(!R.fin())setup(); render(); if(R.fin()){ react('ok',T('sw_done')); if(TR)TR.event('course.w06.switch'); } });
    react(k==='temp'?'guard':'ok',false);
  }
  return {render};
})());

/* 4. Обман или нет: сообщение на экране телефона, после ответа подсвечиваются признаки */
TOOLS.push((function(){
  const box=$('fr'), R=rounds('fr'), K=['scam','ok'];
  function msg(c,show){ return c[1].map(p=>Array.isArray(p)?'<span class="'+(show&&p[1]==='f'?'fl on':'fl')+'">'+esc(p[0])+'</span>':esc(p)).join(''); }
  function render(){
    R.need();
    if(R.fin())return R.end(box,'04','fr_t','fr_d','fr_res','fr_done',render);
    const c=R.cur();
    box.innerHTML=head('04','fr_t','fr_d')
      +'<p class="qn2">'+esc(T('fr_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="phn in"><div class="phf">'+esc(c[0])+'</div><div class="phm" id="frM">'+msg(c,false)+'</div></div>'
      +'<div class="pick">'+K.map(k=>'<button type="button" data-k="'+k+'"><img src="img/fr-'+(k==='scam'?'hook':'ok')+'.webp" alt="">'+esc(T('fr_k_'+k))+'</button>').join('')+'</div><div id="frR"></div>';
    box.querySelectorAll('.pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    mark(box,'.pick button',c[2],k);
    if(ok)R.score++;
    $('frM').innerHTML=msg(c,true);
    $('frR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'frR',()=>{ R.i++; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('fr_done')); if(TR)TR.event('course.w06.fraud'); } });
    react(ok?(c[2]==='scam'?'guard':'ok'):'bad',false);
  }
  return {render};
})());

/* 5. Что делать первым: шаги вперемешку, нажимать по порядку */
TOOLS.push((function(){
  const box=$('fx'), R=rounds('fx',true); let got=0, miss=0, mix=[];
  function render(){
    const was=R.order&&R.ln===lang(); R.need(); if(!was){ got=0; miss=0; mix=[]; }
    if(R.fin()){ mix=[]; return R.end(box,'05','fx_t','fx_d','fx_res','fx_done',render); }
    const c=R.cur(); if(!mix.length){ mix=shuffle([0,1,2,3]); got=0; miss=0; }
    box.innerHTML=head('05','fx_t','fx_d')
      +'<p class="qn2">'+esc(T('fx_n',{i:R.i+1,t:R.order.length}))+'</p><div class="qcard in fxq"><img src="img/fx-lock.webp" alt="" width="256" height="256"><span>'+esc(c[0])+'</span></div>'
      +'<ol class="fxl">'+c[1].slice(0,got).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'
      +'<div class="fxb">'+mix.filter(i=>i>=got).map(i=>'<button type="button" data-i="'+i+'">'+esc(c[1][i])+'</button>').join('')+'</div><div id="fxR"></div>';
    box.querySelectorAll('.fxb button').forEach(b=>b.addEventListener('click',()=>tap(+b.dataset.i,b)));
    if(got>=4)fin();
  }
  function tap(i,b){
    if(i!==got){ miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); $('fxR').innerHTML='<p class="msg bad res">'+esc(T('fx_later'))+'</p>'; react('bad',false); return; }
    got++; render(); if(got<4)bot&&bot.emote('happy',600);
  }
  function fin(){
    if(!miss&&!fin.c){ R.score++; } fin.c=1;
    $('fxR').innerHTML='<p class="msg ok res">'+esc(T('fx_ok'))+'</p>';
    react('ok',false);
    nextBtn(box,'fxR',()=>{ R.i++; mix=[]; fin.c=0; render(); if(R.fin()){ react('ok',T('fx_done')); if(TR)TR.event('course.w06.fix'); } });
  }
  return {render};
})());

/* 6. Три вопроса из набора и наклейка */
TOOLS.push((function(){
  const box=$('qz'); let qi=0, score=0, res=[], started=false, set=[];
  const Qs=()=>set.map(k=>D().quiz[k]);
  function render(){
    if(started&&set.some(k=>k>=D().quiz.length))started=false;
    const Q=started?Qs():[0,1,2];
    if(!started){ box.innerHTML='<h3><span class="tag">06</span><span>'+esc(T('q_t'))+'</span></h3><div class="parts" style="margin-top:12px">'+'<i></i>'.repeat(Q.length)+'</div><button class="btn" type="button" id="qGo">'+esc(T('go'))+'</button>'; $('qGo').addEventListener('click',begin); return; }
    if(qi>=Q.length)return finish();
    const q=Q[qi];
    box.innerHTML='<div class="parts">'+Q.map((x,k)=>'<i class="'+(res[k]===true?'on':res[k]===false?'off':'')+'"></i>').join('')+'</div>'
      +'<p class="qn">'+esc(T('q_n',{i:qi+1,t:Q.length}))+'</p><p class="qq">'+esc(q[0])+'</p><div class="qa">'
      +q[1].map((a,k)=>'<button type="button" data-i="'+k+'">'+esc(a)+'</button>').join('')+'</div><p class="qx" id="qX"></p><div class="row" style="margin-top:12px"><button class="btn" type="button" id="qNext" style="display:none">'+esc(T('next'))+'</button></div>';
    box.querySelectorAll('.qa button').forEach(b=>b.addEventListener('click',()=>{
      const k=+b.dataset.i, ok=k===q[2];
      box.querySelectorAll('.qa button').forEach(x=>{ x.disabled=true; if(+x.dataset.i===q[2])x.classList.add('ok'); });
      if(!ok)b.classList.add('no');
      res[qi]=ok; if(ok)score++;
      box.querySelectorAll('.parts i')[qi].className=ok?'on':'off';
      $('qX').textContent=(ok?T('q_ok'):T('q_bad'))+' '+q[3];
      react(ok?'ok':'bad');
      $('qNext').style.display='';
    }));
    $('qNext').addEventListener('click',()=>{ qi++; render(); });
  }
  function begin(){ started=true; qi=0; score=0; res=[]; set=shuffle([...Array(D().quiz.length).keys()]).slice(0,3); render(); }
  function finish(){
    const Q=Qs(), pass=score>=Q.length-1;
    box.innerHTML='<div class="parts">'+res.map(r=>'<i class="'+(r?'on':'off')+'"></i>').join('')+'</div><p class="qq">'+esc(T('q_res',{s:score,t:Q.length}))+'</p><p class="qx">'+esc(pass?T('q_pass'):T('q_fail'))+'</p>'
      +'<div class="row" style="margin-top:12px"><button class="btn ghost" type="button" id="qAgain">'+esc(T('again'))+'</button></div>';
    $('qAgain').addEventListener('click',begin);
    if(pass){ award(); botMode='cheer'; modeUntil=botT+2.5; react('ok',T('q_pass')); if(TR)TR.event('course.w06.done'); }
    else react('bad',T('q_fail'));
  }
  return {render};
})());

/* ---------- меню ---------- */
const drawer=$('drawer'), menuBtn=$('menuBtn'); let menuPushed=false;
function buildMenu(){
  $('drParts').innerHTML=[1,2,3,4,5,6].map(i=>'<button class="dbtn" type="button" data-s="'+i+'"><span class="n">0'+i+'</span><span>'+esc(T('t'+i))+'</span></button>').join('');
  $('drParts').querySelectorAll('.dbtn').forEach(b=>b.addEventListener('click',()=>{ closeMenu(); setTimeout(()=>$(SEC_ID[+b.dataset.s]).scrollIntoView({behavior:RM?'auto':'smooth'}),RM?0:220); }));
  const lg=$('langs'); lg.innerHTML='';
  CODES.forEach(c=>{ const b=document.createElement('button'); b.type='button'; b.textContent=c.toUpperCase(); b.classList.toggle('sel',c===lang()); b.addEventListener('click',()=>setLang(c)); lg.appendChild(b); });
  markMenu();
}
function markMenu(){ document.querySelectorAll('#drParts .dbtn').forEach(b=>b.classList.toggle('cur',+b.dataset.s===curSec)); }
function openMenu(){
  if(document.body.classList.contains('menu'))return;
  document.body.classList.add('menu'); drawer.setAttribute('aria-hidden','false'); menuBtn.setAttribute('aria-expanded','true');
  try{ history.pushState({w06Menu:1},''); menuPushed=true; }catch(e){ menuPushed=false; }
}
function closeMenu(fromPop){
  if(!document.body.classList.contains('menu'))return;
  document.body.classList.remove('menu'); drawer.setAttribute('aria-hidden','true'); menuBtn.setAttribute('aria-expanded','false');
  if(menuPushed&&!fromPop){ menuPushed=false; try{ history.back(); }catch(e){} }
  menuPushed=false;
}
menuBtn.addEventListener('click',()=>document.body.classList.contains('menu')?closeMenu():openMenu());
$('drClose').addEventListener('click',()=>closeMenu());
$('veil').addEventListener('click',()=>closeMenu());
addEventListener('keydown',e=>{ if(e.key==='Escape')closeMenu(); });
addEventListener('popstate',()=>closeMenu(true));

/* ---------- тексты ---------- */
function texts(){
  document.documentElement.lang=lang();
  document.title=T('title')+' / LAYER_01 / NODE AI / TWENTY WORDS';
  document.querySelectorAll('[data-k]').forEach(el=>{ el.textContent=T(el.dataset.k); });
  $('back').textContent=T('back'); $('core').querySelector('.lbl').textContent=T('core');
  menuBtn.querySelector('.lbl').textContent=T('menu'); menuBtn.setAttribute('aria-label',T('menu'));
  $('drTitle').textContent=T('menu'); $('drClose').setAttribute('aria-label',T('close'));
  $('eyebrow').textContent=T('eyebrow'); $('title').textContent=T('title'); $('lead').textContent=T('lead'); $('mapT').textContent=T('mapT'); $('go').textContent=T('go')+' >';
  $('map').innerHTML=[1,2,3,4,5,6].map(i=>'<a href="#'+SEC_ID[i]+'"><span class="n">0'+i+'</span><span>'+esc(T('s'+i))+'</span></a>').join('');
  $('fNext').textContent=T('f_next')+' >';
  $('footR').textContent=T('title');
  buildMenu(); stickerUI();
}

/* ---------- старт ---------- */
texts(); TOOLS.forEach(t=>t.render());
setBg(0);
if(TR)TR.event('course.w06');
})();
