/* Тема 06 "Свои инструменты", урок 01: "Первый запрос через API": подробная страница.
   Движок как у урока 02-01: разделы въезжают при прокрутке (.rv -> .in), фон меняется по текущему разделу, робот NODE (../../bot.js) комментирует.
   Пособия: ln в какую дверь, sm заполни бланк, dp какую графу поправить, nw под колпаком или на виду, bl посчитай чек, qz три вопроса.
   За проверку даётся наклейка урока, хранится в Store('aicourse').t06.deep. Лента уроков темы: ../nav.js. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const AU=window.AceonUniverse||{id:2,capMs:16,dprCap:1.5};
const TIER=AU.id||2;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR=window.Trace||null;
const TOPIC='api';
if(RM)document.documentElement.classList.add('nomo');

/* ---------- язык ---------- */
const LL=window.K01_LANG||{};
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
/* тема 06 хранит пройденные уроки в Store('aicourse').t06.deep, хаб по ним ставит отметку */
let mem={level:null,t06:{deep:[]}};
if(window.Store){ try{ Store.define('aicourse',{version:1,defaults:{level:null,l01:{st:[],deep:[]},t02:{deep:[]},t03:{deep:[]},t04:{deep:[]},t05:{deep:[]},t06:{deep:[]}}}); mem=Store.get('aicourse'); }catch(e){} }
else { try{ const o=JSON.parse(localStorage.getItem('aceon:aicourse')||'null'); if(o)mem=o; }catch(e){} }
if(!mem.t06)mem.t06={deep:[]};
if(!Array.isArray(mem.t06.deep))mem.t06.deep=[];
function save(){ if(window.Store){ try{ Store.save('aicourse'); return; }catch(e){} } try{ localStorage.setItem('aceon:aicourse',JSON.stringify(mem)); }catch(e){} }
const done=()=>mem.t06.deep.indexOf(TOPIC)>=0;
function award(){
  if(done())return;
  mem.t06.deep.push(TOPIC); save(); if(TR)TR.event('course.sticker');
  const t=$('toast'); t.querySelector('span').textContent=T('st_got',{n:T('st')});
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2800);
  const b=$('stk'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  stickerUI();
}
function stickerUI(){
  if(window.TopicNav)TopicNav.render(lang(),mem.t06.deep);
  const g=done();
  $('stk').classList.toggle('got',g); $('stk').querySelector('span').textContent=(g?1:0)+'/1';
  $('finBig').classList.toggle('got',g);
}

/* ---------- робот ---------- */
const bot=window.NodeBot?NodeBot.create({base:'../../img/',reduce:RM,
  seqBase:{'seq-cheer':'../../layer_01/img/','seq-facepalm':'../../layer_01/img/','seq-blush':'../../layer_01/img/','seq-think':'../../layer_01/img/'}}):null;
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
/* кадры поверх собранного робота: cheer, facepalm, blush, think (сидя), без своих кадров у урока */
let sq=null, sqN=0;
function playSeq(name,dur){ if(!bot||RM||TIER<2)return false; const im=bot.seqImg(name); if(!im.complete||!im.naturalWidth)return false; sq={name,t:0,dur:dur||1.7}; return true; }
function react(kind,line){
  if(!bot)return;
  sqN++;
  if(kind==='ok'&&sqN%2===0)playSeq('seq-cheer',1.6);
  else if(kind==='bad'&&sqN%2===1)playSeq('seq-facepalm',1.9);
  else if(kind==='think')playSeq('seq-think',2.2);
    else if(kind==='blush')playSeq('seq-blush',2);
  if(kind==='ok'){ botMode='cheer'; bot.emote('happy',1400); }
  else if(kind==='bad'){ botMode='no'; bot.emote('wow',1200); }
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
if(bot){ requestAnimationFrame(frame); hit.addEventListener('click',()=>{ const r=Math.random(); if(r<.34)react('blush'); else if(r<.67)react('think'); else { bot.jump(); react('ok'); } }); setTimeout(()=>['seq-cheer','seq-facepalm','seq-think','seq-blush'].forEach(n=>bot.seqImg(n)),1200); }
else { bc.style.display='none'; hit.style.display='none'; }

/* ---------- фон и текущий раздел ---------- */
const BG=['img/k01-door','img/k01-door','img/k01-order','img/k01-knobs','img/k01-key','img/k01-bill','../../img/bg-choose'];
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
  if(best){ const i=+best.dataset.sec; if(i!==curSec){ curSec=i; setBg(i); botFace='happy'; talk(T('say'+i)); if(i===1||i===4)setTimeout(()=>{ if(curSec===i)react('think',false); },900); markMenu(); } }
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
/* общий ход раундов: порядок, счёт, итог с кнопкой "ещё раз" */
function rounds(key,keep){
  const st={order:null,i:0,score:0,ln:null};
  st.start=()=>{ const n=[...Array(D()[key].length).keys()]; st.order=keep?n:shuffle(n); st.i=0; st.score=0; st.ln=lang(); };
  st.need=()=>{ if(!st.order||st.ln!==lang())st.start(); };
  st.cur=()=>D()[key][st.order[st.i]];
  st.fin=()=>st.i>=st.order.length;
  st.end=(box,n,tk,dk,rk,donek,render,extra)=>{
    box.innerHTML=head(n,tk,dk)+(rk?'<div class="qcard">'+esc(T(rk,{s:st.score,t:st.order.length}))+'</div>':'')+'<p class="msg ok">'+esc(T(donek))+'</p>'+(extra||'')+'<div class="row" style="margin-top:12px"><button class="btn ghost" type="button" data-again>'+esc(T('again'))+'</button></div>';
    box.querySelector('[data-again]').addEventListener('click',()=>{ st.start(); render(); });
  };
  return st;
}
function nextBtn(box,id,go){ box.querySelector('#'+id).insertAdjacentHTML('beforeend','<div class="row" style="margin-top:12px"><button class="btn" type="button" data-next>'+esc(T('next'))+'</button></div>'); box.querySelector('#'+id+' [data-next]').addEventListener('click',go); }

/* 1. В какую дверь: по одному делу, две кнопки */
TOOLS.push((function(){
  const box=$('ln'), R=rounds('ln',true);
  function render(){
    R.need();
    if(R.fin())return R.end(box,'01','ln_t','ln_d','ln_res','ln_done',render);
    const c=R.cur();
    box.innerHTML=head('01','ln_t','ln_d')
      +'<p class="qn2">'+esc(T('ln_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="qcard in svq"><span>'+esc(c[0])+'</span></div>'
      +'<div class="pick svp"><button type="button" data-v="1">'+esc(T('ln_yes'))+'</button><button type="button" data-v="0">'+esc(T('ln_no'))+'</button></div><div id="lnR"></div>';
    box.querySelectorAll('.svp button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.v==='1',b)));
  }
  function choose(v,b){
    const c=R.cur(), ok=v===c[1];
    box.querySelectorAll('.svp button').forEach(x=>{ x.disabled=true; if((x.dataset.v==='1')===c[1])x.classList.add('ok'); else x.classList.add('dim'); });
    if(!ok)b.classList.add('no'); else R.score++;
    $('lnR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[2])+'</p>';
    nextBtn(box,'lnR',()=>{ R.i++; render(); if(R.fin()){ react('think',T('ln_done')); if(TR)TR.event('course.k01.door'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 2. Заполни бланк: четыре хода в любом порядке, каждый чинит свою строку ответа */
TOOLS.push((function(){
  const box=$('sm'); let on=[0,0,0,0], last=-1, ln=null;
  function reset(){ on=[0,0,0,0]; last=-1; }
  function render(){
    if(ln!==lang()){ ln=lang(); reset(); }
    const d=D(), n=on.reduce((a,b)=>a+b,0), fin=n===4;
    const a=d.sm_ln.map((x,k)=>'<p'+(on[k]?' class="smx"':'')+'>'+esc(x[on[k]])+'</p>').join('');
    box.innerHTML=head('02','sm_t','sm_d')
      +'<div class="smt"><img src="img/ap-msgs.webp" alt="" width="160" height="160"><p><small>'+esc(T('sm_tk'))+'</small>'+esc(d.sm_task)+'</p></div>'
      +'<div class="smm"><span>'+esc(T('sm_sig'))+'</span><i>'+[0,1,2,3].map(k=>'<u class="'+(k<n?'on':'')+'"></u>').join('')+'</i><span>'+n+'/4</span></div>'
      +'<div class="sma'+(last>=0?' fl':'')+'"><small>'+esc(T('sm_round',{n:n+1}))+'</small>'+a+'</div>'
      +(last>=0?'<p class="smy">'+esc(T('sm_you'))+' <b>'+esc(d.sm_say[last])+'</b></p>':'')
      +'<p class="msg '+(fin?'ok':'')+'" style="margin-top:10px">'+esc(d.sm_lv[n])+'</p>'
      +'<div class="smb">'+d.sm_mv.map((x,k)=>'<button type="button" data-k="'+k+'"'+(on[k]?' disabled':'')+'>'+esc(x)+'</button>').join('')+'</div>'
      +'<div class="row" style="margin-top:12px"><button class="btn ghost" type="button" id="smA">'+esc(T('sm_reset'))+'</button></div>';
    $('smA').addEventListener('click',()=>{ reset(); render(); });
    box.querySelectorAll('.smb button').forEach(b=>b.addEventListener('click',()=>{
      const k=+b.dataset.k; on[k]=1; last=k; render();
      if(on.every(x=>x)){ react('ok',T('sm_done')); if(TR)TR.event('course.k01.order'); } else bot&&bot.emote('happy',500);
    }));
  }
  return {render};
})());

/* 3. Какую графу поправить: поломка и четыре графы со значками */
TOOLS.push((function(){
  const box=$('dp'), R=rounds('dp',true);
  function render(){
    R.need();
    if(R.fin())return R.end(box,'03','dp_t','dp_d','dp_res','dp_done',render);
    const c=R.cur();
    box.innerHTML=head('03','dp_t','dp_d')
      +'<p class="qn2">'+esc(T('dp_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="qcard in svq"><span>'+esc(c[0])+'</span></div>'
      +'<div class="pick svp dpp p4">'+['ap-model','ap-msgs','ap-effort','ap-limit'].map((m,k)=>'<button type="button" data-v="'+k+'"><img src="img/'+m+'.webp" alt="">'+esc(D().dp_opt[k])+'</button>').join('')+'</div><div id="dpR"></div>';
    box.querySelectorAll('.svp button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.v,b)));
  }
  function choose(v,b){
    const c=R.cur(), ok=v===c[1];
    box.querySelectorAll('.svp button').forEach(x=>{ x.disabled=true; if(+x.dataset.v===c[1])x.classList.add('ok'); else x.classList.add('dim'); });
    if(!ok)b.classList.add('no'); else R.score++;
    $('dpR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[2])+'</p>';
    nextBtn(box,'dpR',()=>{ R.i++; render(); if(R.fin()){ react('think',T('dp_done')); if(TR)TR.event('course.k01.knobs'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 4. Под колпаком или на виду: по одному случаю с ключом, две кнопки со значками */
TOOLS.push((function(){
  const box=$('nw'), R=rounds('nw',true);
  function render(){
    R.need();
    if(R.fin())return R.end(box,'04','nw_t','nw_d','nw_res','nw_done',render);
    const c=R.cur();
    box.innerHTML=head('04','nw_t','nw_d')
      +'<p class="qn2">'+esc(T('nw_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="qcard in svq"><span>'+esc(c[0])+'</span></div>'
      +'<div class="pick svp"><button type="button" data-v="1"><img src="img/ky-safe.webp" alt="">'+esc(T('nw_yes'))+'</button><button type="button" data-v="0"><img src="img/ky-leak.webp" alt="">'+esc(T('nw_no'))+'</button></div><div id="nwR"></div>';
    box.querySelectorAll('.svp button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.v==='1',b)));
  }
  function choose(v,b){
    const c=R.cur(), ok=v===c[1];
    box.querySelectorAll('.svp button').forEach(x=>{ x.disabled=true; if((x.dataset.v==='1')===c[1])x.classList.add('ok'); else x.classList.add('dim'); });
    if(!ok)b.classList.add('no'); else R.score++;
    $('nwR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[2])+'</p>';
    nextBtn(box,'nwR',()=>{ R.i++; render(); if(R.fin()){ react('think',T('nw_done')); if(TR)TR.event('course.k01.key'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 5. Калькулятор чека: что отправляешь, что получаешь, сколько раз. Цены в долларах за миллион токенов, те же, что в тексте раздела */
TOOLS.push((function(){
  const box=$('bl'), PRICE=[4,20], KEYS=['bl_in','bl_out','bl_n'];
  let sel=[0,0,0], seen=[0,0,0], told=false;
  const money=v=>new Intl.NumberFormat(lang(),{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:v<1?4:2}).format(v);
  const count=v=>new Intl.NumberFormat(lang()).format(v);
  function bill(){
    const d=D(), n=d.bl_n[sel[2]][1], ask=d.bl_in[sel[0]][1]*n*PRICE[0]/1e6, reply=d.bl_out[sel[1]][1]*n*PRICE[1]/1e6;
    [ask,reply,ask+reply].forEach((v,k)=>box.querySelector('[data-r="'+k+'"]').textContent=money(v));
    box.querySelector('.blb i').style.width=(ask/(ask+reply)*100)+'%';
    box.querySelector('.blm').textContent=told?T('bl_done'):'';
    return ask+reply;
  }
  function choose(g,k){
    const was=bill(); sel[g]=k; seen[g]=1;
    box.querySelectorAll('.blg button[data-g="'+g+'"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.o===k));
    const first=!told&&seen.every(Boolean); if(first)told=true;
    const now=bill();
    if(first){ react('ok',false); if(TR)TR.event('course.k01.bill'); }
    else if(bot)bot.emote(now>=100&&now>was?'wow':'happy',700);
  }
  function render(){
    const d=D();
    box.innerHTML=head('05','bl_t','bl_d')
      +KEYS.map((key,g)=>'<div class="blg" role="group" aria-label="'+esc(T('bl_l'+(g+1)))+'"><small>'+esc(T('bl_l'+(g+1)))+'</small><div>'
        +d[key].map((o,k)=>'<button type="button" data-g="'+g+'" data-o="'+k+'" aria-pressed="'+(sel[g]===k)+'">'+esc(o[0])+(g<2?'<em>'+esc(T('bl_tok',{n:count(o[1])}))+'</em>':'')+'</button>').join('')+'</div></div>').join('')
      +'<div class="blr"><p><span>'+esc(T('bl_r1'))+'</span><b data-r="0"></b></p><p><span>'+esc(T('bl_r2'))+'</span><b data-r="1"></b></p><div class="blb" aria-hidden="true"><i></i></div><p class="blt" aria-live="polite"><span>'+esc(T('bl_r3'))+'</span><b data-r="2"></b></p></div><p class="msg ok blm"></p>';
    box.querySelectorAll('.blg button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.g,+b.dataset.o)));
    bill();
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
    if(pass){ award(); botMode='cheer'; modeUntil=botT+2.5; react('ok',T('q_pass')); if(TR)TR.event('course.k01.done'); }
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
  try{ history.pushState({k01Menu:1},''); menuPushed=true; }catch(e){ menuPushed=false; }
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
  document.title=T('title')+' / NODE AI / TWENTY WORDS';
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
if(TR)TR.event('course.k01');
})();
