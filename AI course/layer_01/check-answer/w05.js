/* LAYER_01 / тема 05 "Как проверить ответ": подробная страница.
   Устроена как темы 01-04: разделы въезжают при прокрутке (.rv -> .in), фон меняется по текущему разделу, робот NODE (../../bot.js) комментирует.
   Пособия: ck проверять или нет, src открой ссылку, nm сходится ли расчёт, ag спроси трижды, er найди три ошибки, qz три вопроса.
   За проверку даётся наклейка темы, хранится в Store('aicourse').l01.deep. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const AU=window.AceonUniverse||{id:2,capMs:16,dprCap:1.5};
const TIER=AU.id||2;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR=window.Trace||null;
const TOPIC='check-answer';
if(RM)document.documentElement.classList.add('nomo');

/* ---------- язык ---------- */
const LL=window.W05_LANG||{};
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
  seqBase:{'seq-cheer':'../img/','seq-facepalm':'../img/','seq-blush':'../img/','seq-think':'../img/','seq-ask':'../first-request/img/','seq-check':'img/'}}):null;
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
/* кадры поверх собранного робота: cheer, facepalm, blush, think (сидя), ask (прислушивается), check (ищет с лупой и находит) */
let sq=null, sqN=0;
function playSeq(name,dur){ if(!bot||RM||TIER<2)return false; const im=bot.seqImg(name); if(!im.complete||!im.naturalWidth)return false; sq={name,t:0,dur:dur||1.7}; return true; }
function react(kind,line){
  if(!bot)return;
  sqN++;
  if(kind==='ok'&&sqN%2===0)playSeq('seq-cheer',1.6);
  else if(kind==='bad'&&sqN%2===1)playSeq('seq-facepalm',1.9);
  else if(kind==='think')playSeq('seq-think',2.2);
  else if(kind==='ask')playSeq('seq-ask',2.6);
  else if(kind==='check')playSeq('seq-check',2.6);
  else if(kind==='blush')playSeq('seq-blush',2);
  if(kind==='ok'){ botMode='cheer'; bot.emote('happy',1400); }
  else if(kind==='bad'){ botMode='no'; bot.emote('wow',1200); }
  else if(kind==='think'||kind==='ask'||kind==='check'){ botMode='think'; bot.emote('think',1500); }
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
if(bot){ requestAnimationFrame(frame); hit.addEventListener('click',()=>{ const r=Math.random(); if(r<.34)react('blush'); else if(r<.67)react('check'); else { bot.jump(); react('ok'); } }); setTimeout(()=>['seq-cheer','seq-facepalm','seq-think','seq-blush','seq-ask','seq-check'].forEach(n=>bot.seqImg(n)),1200); }
else { bc.style.display='none'; hit.style.display='none'; }

/* ---------- фон и текущий раздел ---------- */
const BG=['../../img/bg-novice','img/w05-scale','img/w05-source','img/w05-numbers','img/w05-again','img/w05-mirror','../../img/bg-choose'];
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
  if(best){ const i=+best.dataset.sec; if(i!==curSec){ curSec=i; setBg(i); botFace='happy'; talk(T('say'+i)); if(i===2||i===5)setTimeout(()=>{ if(curSec===i)react('check',false); },900); markMenu(); } }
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
function rounds(key){
  const st={order:null,i:0,score:0,ln:null};
  st.start=()=>{ st.order=shuffle([...Array(D()[key].length).keys()]); st.i=0; st.score=0; st.ln=lang(); };
  st.need=()=>{ if(!st.order||st.ln!==lang())st.start(); };
  st.cur=()=>D()[key][st.order[st.i]];
  st.fin=()=>st.i>=st.order.length;
  st.end=(box,n,tk,dk,rk,donek,render)=>{
    box.innerHTML=head(n,tk,dk)+'<div class="qcard">'+esc(T(rk,{s:st.score,t:st.order.length}))+'</div><p class="msg ok">'+esc(T(donek))+'</p><div class="row"><button class="btn ghost" type="button" data-again>'+esc(T('again'))+'</button></div>';
    box.querySelector('[data-again]').addEventListener('click',()=>{ st.start(); render(); });
  };
  return st;
}
function nextBtn(box,id,go){ box.querySelector('#'+id).insertAdjacentHTML('beforeend','<div class="row" style="margin-top:12px"><button class="btn" type="button" data-next>'+esc(T('next'))+'</button></div>'); box.querySelector('#'+id+' [data-next]').addEventListener('click',go); }

/* 1. Проверять или нет: ситуация уходит в одну из двух корзин */
TOOLS.push((function(){
  const box=$('ck'), R=rounds('chk'); let bin=[];
  function render(){
    if(R.ln!==lang())bin=[];
    R.need();
    if(R.fin())return R.end(box,'01','ck_t','ck_d','ck_res','ck_done',render);
    const c=R.cur();
    box.innerHTML=head('01','ck_t','ck_d')
      +'<p class="qn2">'+esc(T('ck_n',{i:R.i+1,t:R.order.length}))+'</p><div class="qcard ckc in"><img src="img/ck-'+c[1]+'.webp" alt="" width="160" height="160"><span>"'+esc(c[0])+'"</span></div>'
      +'<div class="pick"><button type="button" data-k="ok">'+esc(T('ck_ok'))+'</button><button type="button" data-k="chk"><img src="img/er-lens.webp" alt="">'+esc(T('ck_chk'))+'</button></div>'
      +'<div id="ckR"></div><div class="ckbin">'+bin.map(b=>'<img src="img/ck-'+b[0]+'.webp" alt="" class="'+b[1]+'">').join('')+'</div>';
    box.querySelectorAll('.pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    box.querySelectorAll('.pick button').forEach(b=>{ b.disabled=true; if(b.dataset.k===c[2])b.classList.add('ok'); else if(b.dataset.k===k)b.classList.add('no'); });
    if(ok)R.score++;
    bin.push([c[1],c[2]]);
    $('ckR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'ckR',()=>{ R.i++; if(R.fin())bin=[]; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('ck_done')); if(TR)TR.event('course.w05.when'); } });
    if(c[2]==='chk')react(ok?'check':'bad',false); else react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 2. Открой ссылку: подтверждает, не открылась или про другое */
TOOLS.push((function(){
  const box=$('src'), R=rounds('src'), K=['ok','404','off'];
  function render(){
    R.need();
    if(R.fin())return R.end(box,'02','src_t','src_d','src_res','src_done',render);
    const c=R.cur();
    box.innerHTML=head('02','src_t','src_d')
      +'<p class="qn2">'+esc(T('src_n',{i:R.i+1,t:R.order.length}))+'</p><p class="lbl2">'+esc(T('src_claim'))+'</p><div class="paperbox" style="margin-bottom:10px">'+esc(c[0])+'</div>'
      +'<div class="srcl">'+esc(T('src_from'))+': <u>'+esc(c[1])+'</u></div>'
      +'<div id="srcP"><button class="btn" type="button" id="srcOpen">'+esc(T('src_open'))+'</button></div>';
    $('srcOpen').addEventListener('click',open);
  }
  function open(){
    const c=R.cur();
    $('srcP').innerHTML='<p class="lbl2">'+esc(T('src_page'))+'</p><div class="brw'+(c[2]==='404'?' e404':'')+'"><img src="img/src-'+c[2]+'.webp" alt="" width="256" height="256"><p>'+esc(c[3])+'</p></div>'
      +'<div class="pick p3">'+K.map(k=>'<button type="button" data-k="'+k+'">'+esc(T('src_k_'+k))+'</button>').join('')+'</div><div id="srcR"></div>';
    box.querySelectorAll('.pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
    botMode='think'; modeUntil=botT+1; bot&&bot.emote('think',1000);
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    box.querySelectorAll('.pick button').forEach(b=>{ b.disabled=true; if(b.dataset.k===c[2])b.classList.add('ok'); else if(b.dataset.k===k)b.classList.add('no'); });
    if(ok)R.score++;
    $('srcR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[4])+'</p>';
    nextBtn(box,'srcR',()=>{ R.i++; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('src_done')); if(TR)TR.event('course.w05.source'); } });
    react(ok?(c[2]==='ok'?'ok':'check'):'bad',false);
  }
  return {render};
})());

/* 3. Сходится? Сначала пересчитать, потом решить */
TOOLS.push((function(){
  const box=$('nm'), R=rounds('nm');
  function render(){
    R.need();
    if(R.fin())return R.end(box,'03','nm_t','nm_d','nm_res','nm_done',render);
    const c=R.cur();
    box.innerHTML=head('03','nm_t','nm_d')
      +'<p class="qn2">'+esc(T('nm_n',{i:R.i+1,t:R.order.length}))+'</p><p class="lbl2">'+esc(T('nm_ans'))+'</p><div class="qcard in">"'+esc(c[0])+'"</div>'
      +'<div class="nmw"><img src="img/nm-calc.webp" alt="'+esc(T('nm_calc'))+'" title="'+esc(T('nm_calc'))+'" id="nmC" width="256" height="256"><div><p class="lbl2">'+esc(T('nm_got'))+'</p><div class="tape" id="nmT"></div></div></div>'
      +'<div class="row" id="nmGoW"><button class="btn" type="button" id="nmGo">'+esc(T('nm_calc'))+'</button></div>'
      +'<div id="nmR"></div>';
    $('nmGo').addEventListener('click',calc); $('nmC').addEventListener('click',calc);
  }
  function calc(){
    const c=R.cur(), C=$('nmC'); if(C.classList.contains('used'))return; C.classList.add('used');
    $('nmGoW').remove();
    botMode='think'; modeUntil=botT+1.2; bot&&bot.emote('think',1200);
    typeIn($('nmT'),c[1],()=>{
      $('nmR').innerHTML='<div class="pick res"><button type="button" data-k="ok">'+esc(T('nm_k_ok'))+'</button><button type="button" data-k="no">'+esc(T('nm_k_no'))+'</button></div><div id="nmX"></div>';
      box.querySelectorAll('#nmR .pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
    });
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    box.querySelectorAll('#nmR .pick button').forEach(b=>{ b.disabled=true; if(b.dataset.k===c[2])b.classList.add('ok'); else if(b.dataset.k===k)b.classList.add('no'); });
    if(ok)R.score++;
    $('nmX').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'nmX',()=>{ R.i++; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('nm_done')); if(TR)TR.event('course.w05.numbers'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 4. Спроси трижды: ответ держится или плывёт */
TOOLS.push((function(){
  const box=$('ag'), R=rounds('ag'); let n=1;
  function render(){
    R.need();
    if(R.fin())return R.end(box,'04','ag_t','ag_d','ag_res','ag_done',render);
    const c=R.cur();
    box.innerHTML=head('04','ag_t','ag_d')
      +'<p class="qn2">'+esc(T('ag_n',{i:R.i+1,t:R.order.length}))+'</p><div class="qcard in">"'+esc(c[0])+'"</div>'
      +'<div class="agl" id="agL"></div><div id="agB"></div><div id="agR"></div>';
    n=0; more();
  }
  function more(){
    const c=R.cur();
    $('agL').insertAdjacentHTML('beforeend','<div class="aga"><b>'+esc(T('ag_try',{i:n+1}))+'</b><span>'+esc(c[1][n])+'</span></div>');
    n++;
    if(n<3){ $('agB').innerHTML='<button class="btn ghost" type="button" id="agMore">'+esc(T('ag_ask'))+'</button>'; $('agMore').addEventListener('click',()=>{ more(); react('think',false); }); return; }
    $('agB').innerHTML='<div class="pick">'+['steady','drift'].map(k=>'<button type="button" data-k="'+k+'"><img src="img/ag-'+k+'.webp" alt="">'+esc(T('ag_k_'+k))+'</button>').join('')+'</div>';
    box.querySelectorAll('#agB .pick button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.k)));
  }
  function choose(k){
    const c=R.cur(), ok=k===c[2];
    box.querySelectorAll('#agB .pick button').forEach(b=>{ b.disabled=true; if(b.dataset.k===c[2])b.classList.add('ok'); else if(b.dataset.k===k)b.classList.add('no'); });
    if(ok)R.score++;
    $('agR').innerHTML='<div class="agr res"><img src="img/ag-'+c[2]+'.webp" alt="" width="256" height="256"><p class="msg '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p></div>';
    nextBtn(box,'agR',()=>{ R.i++; render(); if(R.fin()){ react(R.score>=R.order.length-1?'ok':'think',T('ag_done')); if(TR)TR.event('course.w05.again'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 5. Найди три ошибки: куски ответа [текст, ok|src|num|again, пояснение] */
TOOLS.push((function(){
  const box=$('er'); let ti=0, ln=null, found=new Set(), fine=new Set(), selfUsed=false;
  const errs=()=>D().er[ti].map((p,k)=>[p,k]).filter(x=>Array.isArray(x[0])&&x[0][1]!=='ok').map(x=>x[1]);
  function render(){
    if(ln!==lang()){ ln=lang(); ti=0; found=new Set(); fine=new Set(); selfUsed=false; }
    const P=D().er[ti], E=errs(), fin=found.size>=E.length;
    box.innerHTML=head('05','er_t','er_d')
      +'<div class="erw"><div><p class="qn2" id="erLeft">'+esc(T('er_left',{n:E.length-found.size}))+'</p>'
      +'<div class="paperbox ert">'+P.map((p,k)=>Array.isArray(p)?'<span class="ef'+(found.has(k)?' bug':fine.has(k)?' fine':'')+'" data-k="'+k+'">'+esc(p[0])+'</span>':esc(p)).join('')+'</div>'
      +'<div id="erN"></div><p class="msg ok" id="erMsg">'+(fin?esc(T('er_done')):'')+'</p>'
      +'<div class="row"><button class="btn ghost" type="button" id="erSelf"'+(selfUsed||fin?' disabled':'')+'>'+esc(T('er_self'))+'</button><button class="btn ghost" type="button" id="erNext">'+esc(T('er_next'))+'</button></div></div>'
      +'<img src="img/er-lens.webp" alt="" width="256" height="256" id="erL"></div>';
    box.querySelectorAll('.ef').forEach(s=>s.addEventListener('click',()=>tap(+s.dataset.k)));
    $('erSelf').addEventListener('click',self);
    $('erNext').addEventListener('click',()=>{ ti=(ti+1)%D().er.length; found=new Set(); fine=new Set(); selfUsed=false; render(); });
  }
  function note(p,isErr){ $('erN').innerHTML='<div class="ern'+(isErr?'':' okn')+'">'+(isErr?'<b>'+esc(T('er_by'))+' '+esc(T('er_m_'+p[1]))+'</b>':'<b style="color:var(--green)">'+esc(T('er_fine'))+'</b>')+esc(p[2])+'</div>'; }
  function tap(k){
    const p=D().er[ti][k], el=box.querySelector('.ef[data-k="'+k+'"]');
    if(found.has(k)||fine.has(k))return note(p,p[1]!=='ok');
    if(p[1]==='ok'){ fine.add(k); el.classList.remove('hint'); el.classList.add('fine'); note(p,false); botMode='idle'; bot&&bot.emote('wink',900); return; }
    found.add(k); el.classList.remove('hint'); el.classList.add('bug'); note(p,true);
    const E=errs(); $('erLeft').textContent=T('er_left',{n:E.length-found.size});
    if(found.size>=E.length){ $('erMsg').textContent=T('er_done'); $('erSelf').disabled=true; react('ok',T('er_done')); if(TR)TR.event('course.w05.errors'); }
    else react('check',false);
  }
  function self(){
    if(selfUsed)return; selfUsed=true; $('erSelf').disabled=true;
    const L=$('erL'); L.classList.remove('hunt'); void L.offsetWidth; L.classList.add('hunt');
    react('check',T('er_self_say'));
    errs().filter(k=>!found.has(k)&&D().er[ti][k][1]!=='src').forEach(k=>box.querySelector('.ef[data-k="'+k+'"]').classList.add('hint'));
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
    if(pass){ award(); botMode='cheer'; modeUntil=botT+2.5; react('ok',T('q_pass')); if(TR)TR.event('course.w05.done'); }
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
  try{ history.pushState({w05Menu:1},''); menuPushed=true; }catch(e){ menuPushed=false; }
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
if(TR)TR.event('course.w05');
})();
