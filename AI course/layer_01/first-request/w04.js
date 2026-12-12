/* LAYER_01 / тема 04 "Как спросить, чтобы тебя поняли": подробная страница.
   Устроена как темы 01-03: разделы въезжают при прокрутке (.rv -> .in), фон меняется по текущему разделу, робот NODE (../../bot.js) комментирует.
   Пособия: fg разгони туман, fx почини запрос, ex по образцу, rf уточни за два хода, sh перепиши без крика, qz три вопроса.
   За проверку даётся наклейка темы, хранится в Store('aicourse').l01.deep. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const AU=window.AceonUniverse||{id:2,capMs:16,dprCap:1.5};
const TIER=AU.id||2;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR=window.Trace||null;
const TOPIC='first-request';
if(RM)document.documentElement.classList.add('nomo');

/* ---------- язык ---------- */
const LL=window.W04_LANG||{};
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
  seqBase:{'seq-cheer':'../img/','seq-facepalm':'../img/','seq-blush':'../img/','seq-think':'../img/','seq-ask':'img/'}}):null;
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
/* кадры поверх собранного робота: cheer, facepalm, blush, think (сидя), ask (стоя, прислушивается и понимает) */
let sq=null, sqN=0;
function playSeq(name,dur){ if(!bot||RM||TIER<2)return false; const im=bot.seqImg(name); if(!im.complete||!im.naturalWidth)return false; sq={name,t:0,dur:dur||1.7}; return true; }
function react(kind,line){
  if(!bot)return;
  sqN++;
  if(kind==='ok'&&sqN%2===0)playSeq('seq-cheer',1.6);
  else if(kind==='bad'&&sqN%2===1)playSeq('seq-facepalm',1.9);
  else if(kind==='think')playSeq('seq-think',2.2);
  else if(kind==='ask')playSeq('seq-ask',2.6);
  else if(kind==='blush')playSeq('seq-blush',2);
  if(kind==='ok'){ botMode='cheer'; bot.emote('happy',1400); }
  else if(kind==='bad'){ botMode='no'; bot.emote('wow',1200); }
  else if(kind==='think'||kind==='ask'){ botMode='think'; bot.emote('think',1500); }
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
if(bot){ requestAnimationFrame(frame); hit.addEventListener('click',()=>{ const r=Math.random(); if(r<.34)react('blush'); else if(r<.67)react('ask'); else { bot.jump(); react('ok'); } }); setTimeout(()=>['seq-cheer','seq-facepalm','seq-think','seq-blush','seq-ask'].forEach(n=>bot.seqImg(n)),1200); }
else { bc.style.display='none'; hit.style.display='none'; }

/* ---------- фон и текущий раздел ---------- */
const BG=['../../img/bg-novice','img/w04-clear','img/w04-pillars','img/w04-example','img/w04-dialog','img/w04-tone','../../img/bg-choose'];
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
  if(best){ const i=+best.dataset.sec; if(i!==curSec){ curSec=i; setBg(i); botFace=i===5?'neutral':'happy'; talk(T('say'+i)); if(i===1||i===4)setTimeout(()=>{ if(curSec===i)react('ask',false); },900); markMenu(); } }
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

/* 1. Разгони туман: каждая деталь убирает лишние варианты ответа */
TOOLS.push((function(){
  const box=$('fg'), IDS=['ency','poem','train','tale','news','names']; let ln=null, used=new Set();
  function gone(){ const F=D().fog, g=new Set(); used.forEach(k=>F.det[k][1].forEach(id=>g.add(id))); return g; }
  function render(){
    if(ln!==lang()){ ln=lang(); used=new Set(); }
    const F=D().fog, g=gone(), fin=used.size>=F.det.length;
    box.innerHTML=head('01','fg_t','fg_d')
      +'<div class="fgq" id="fgQ">'+esc(F.q)+[...used].sort().map(k=>'<i>, '+esc(F.det[k][0])+'</i>').join('')+'</div>'
      +'<div class="fgw'+(fin?' fin':'')+'" id="fgW">'+IDS.map(id=>'<div class="fgi'+(g.has(id)?' gone':'')+(fin&&!g.has(id)?' win':'')+'" data-id="'+id+'"><img src="img/fg-'+id+'.webp" alt="" width="160" height="160"><span>'+esc(F.items[id])+'</span></div>').join('')
      +'<div class="fog" id="fgF" style="opacity:'+(1-used.size/F.det.length).toFixed(2)+'"></div></div>'
      +'<p class="lbl2">'+esc(T('fg_add'))+'</p><div class="chips">'+F.det.map((d,k)=>'<button type="button" data-k="'+k+'" class="'+(used.has(k)?'sel':'')+'"'+(used.has(k)?' disabled':'')+'>+ '+esc(d[0])+'</button>').join('')+'</div>'
      +'<p class="msg" id="fgMsg"></p>'
      +'<div id="fgOut"'+(fin?'':' hidden')+'><p class="lbl2">'+esc(T('fg_ans'))+'</p><div class="paperbox fgo" id="fgA">'+(fin?esc(F.ans):'')+'</div><p class="msg ok">'+(fin?esc(T('fg_done')):'')+'</p>'
      +'<div class="row"><button class="btn ghost" type="button" id="fgAgain">'+esc(T('again'))+'</button></div></div>';
    box.querySelectorAll('.chips button').forEach(b=>b.addEventListener('click',()=>add(+b.dataset.k)));
    $('fgAgain').addEventListener('click',()=>{ used=new Set(); render(); });
  }
  function add(k){
    const F=D().fog; if(used.has(k))return; used.add(k);
    const fin=used.size>=F.det.length;
    if(!fin){
      const g=gone();
      box.querySelectorAll('.fgi').forEach(el=>el.classList.toggle('gone',g.has(el.dataset.id)));
      $('fgF').style.opacity=(1-used.size/F.det.length).toFixed(2);
      $('fgQ').insertAdjacentHTML('beforeend','<i>, '+esc(F.det[k][0])+'</i>');
      const b=box.querySelector('.chips button[data-k="'+k+'"]'); b.classList.add('sel'); b.disabled=true;
      $('fgMsg').textContent=F.det[k][2];
      botMode='think'; modeUntil=botT+1; bot&&bot.emote('think',1200);
      return;
    }
    render();
    const A=$('fgA'); A.textContent=''; A.classList.add('new');
    typeIn(A,F.ans);
    react('ok',T('fg_say')); if(TR)TR.event('course.w04.fog');
  }
  return {render};
})());

/* 2. Почини запрос: чего не хватает, цели, контекста или формата */
TOOLS.push((function(){
  const box=$('fx'), P=['goal','ctx','fmt']; let order=null, i=0, score=0, ans=null, ln=null;
  function start(){ order=shuffle([...Array(D().fix.length).keys()]); i=0; score=0; ans=null; ln=lang(); }
  function render(){
    if(!order||ln!==lang())start();
    const X=D().fix, fin=i>=order.length;
    if(fin){
      box.innerHTML=head('02','fx_t','fx_d')+'<div class="qcard">'+esc(T('fx_res',{s:score,t:order.length}))+'</div><p class="msg ok">'+esc(T('fx_done'))+'</p><div class="row"><button class="btn ghost" type="button" id="fxAgain">'+esc(T('again'))+'</button></div>';
      $('fxAgain').addEventListener('click',()=>{ start(); render(); });
      return;
    }
    const x=X[order[i]];
    box.innerHTML=head('02','fx_t','fx_d')
      +'<p class="qn2">'+esc(T('fx_n',{i:i+1,t:order.length}))+'</p><div class="qcard in" id="fxQ">"'+esc(x[0])+'"</div>'
      +'<p class="lbl2">'+esc(T('fx_miss'))+'</p><div class="fxb">'+P.map(p=>'<button type="button" data-p="'+p+'"><img src="../img/pz-'+p+'.webp" alt="">'+esc(T('k_'+p))+'</button>').join('')+'</div>'
      +'<div id="fxR"></div>';
    box.querySelectorAll('.fxb button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.p)));
  }
  function choose(p){
    const x=D().fix[order[i]], ok=p===x[1];
    box.querySelectorAll('.fxb button').forEach(b=>{ b.disabled=true; if(b.dataset.p===x[1])b.classList.add('ok'); else if(b.dataset.p===p)b.classList.add('no'); });
    if(ok)score++;
    $('fxR').innerHTML='<p class="msg '+(ok?'ok':'bad')+'">'+esc((ok?T('fx_ok'):T('fx_bad'))+' '+T('fx_why_'+x[1]))+'</p><div class="fixd"><p class="lbl2">'+esc(T('fx_fixed'))+'</p><div class="paperbox">'+esc(x[2])+'</div></div>'
      +'<div class="row" style="margin-top:12px"><button class="btn" type="button" id="fxNext">'+esc(T('next'))+'</button></div>';
    $('fxNext').addEventListener('click',()=>{ i++; render(); if(i>=order.length){ react(score>=order.length-2?'ok':'think',T('fx_done')); if(TR)TR.event('course.w04.fix'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 3. По образцу: тот же запрос, разные образцы, разный ответ */
TOOLS.push((function(){
  const box=$('ex'), IMG=['card','note','chat']; let si=-1, ln=null; const seen=new Set();
  function render(){
    if(ln!==lang()){ ln=lang(); si=-1; seen.clear(); }
    const E=D().ex;
    box.innerHTML=head('03','ex_t','ex_d')
      +'<p class="lbl2">'+esc(T('ex_task'))+'</p><div class="qcard">"'+esc(E.task)+'"</div>'
      +'<p class="lbl2">'+esc(T('ex_pick'))+'</p><div class="exs">'+E.s.map((s,k)=>'<button type="button" data-k="'+k+'" class="'+(k===si?'sel ':'')+(seen.has(k)?'seen':'')+'"><img src="img/ex-'+IMG[k]+'.webp" alt="" width="256" height="256">'+esc(s[0])+'</button>').join('')+'</div>'
      +'<div id="exO"></div><p class="msg ok" id="exMsg">'+(seen.size>=E.s.length?esc(T('ex_done')):'')+'</p>';
    box.querySelectorAll('.exs button').forEach(b=>b.addEventListener('click',()=>show(+b.dataset.k)));
    if(si>=0)out(false);
  }
  function out(anim){
    const s=D().ex.s[si];
    $('exO').innerHTML='<p class="lbl2">'+esc(T('ex_smp'))+'</p><div class="exSmp">'+esc(s[1])+'</div><p class="lbl2">'+esc(T('ex_ans'))+'</p><div class="paperbox" id="exA"></div><div class="took"><b>'+esc(T('ex_took'))+'</b>'+esc(s[3])+'</div>';
    const A=$('exA'); if(anim)typeIn(A,s[2]); else A.textContent=s[2];
  }
  function show(k){
    si=k; const first=!seen.has(k); seen.add(k);
    box.querySelectorAll('.exs button').forEach(b=>{ const j=+b.dataset.k; b.classList.toggle('sel',j===k); b.classList.toggle('seen',seen.has(j)); });
    out(true);
    if(seen.size>=D().ex.s.length&&first){ $('exMsg').textContent=T('ex_done'); react('ok',T('ex_done')); if(TR)TR.event('course.w04.example'); }
    else react('ask',false);
  }
  return {render};
})());

/* 4. Уточни за два хода: конкретное, размытое и уводящее в сторону уточнение */
TOOLS.push((function(){
  const box=$('rf'), KC={good:'ok',vague:'meh',off:'no'}; let order=null, i=0, score=0, ln=null, opts=null;
  function start(){ order=shuffle([...Array(D().refine.length).keys()]); i=0; score=0; opts=null; ln=lang(); }
  function render(){
    if(!order||ln!==lang())start();
    const R=D().refine;
    if(i>=order.length){
      box.innerHTML=head('04','rf_t','rf_d')+'<div class="qcard">'+esc(T('rf_res',{s:score,t:order.length}))+'</div><p class="msg ok">'+esc(T('rf_done'))+'</p><div class="row"><button class="btn ghost" type="button" id="rfAgain">'+esc(T('again'))+'</button></div>';
      $('rfAgain').addEventListener('click',()=>{ start(); render(); });
      return;
    }
    const r=R[order[i]]; opts=shuffle([0,1,2]);
    box.innerHTML=head('04','rf_t','rf_d')
      +'<p class="qn2">'+esc(T('rf_n',{i:i+1,t:order.length}))+'</p><div class="qcard in">"'+esc(r[0])+'"</div>'
      +'<div class="rfw"><img src="img/fx-card-bad.webp" alt="" width="256" height="256"><div><p class="lbl2">'+esc(T('rf_a1'))+'</p><div class="paperbox rfa">'+esc(r[1])+'</div></div></div>'
      +'<p class="lbl2">'+esc(T('rf_pick'))+'</p><div class="rfo">'+opts.map(k=>'<button type="button" data-k="'+k+'"><img src="img/fx-wrench.webp" alt="">'+esc(r[2][k][0])+'</button>').join('')+'</div>'
      +'<div id="rfR"></div>';
    box.querySelectorAll('.rfo button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.k)));
  }
  function choose(k){
    const r=D().refine[order[i]], o=r[2][k], kind=o[1];
    box.querySelectorAll('.rfo button').forEach(b=>{ b.disabled=true; const j=+b.dataset.k; if(j===k)b.classList.add(KC[kind]); });
    if(kind==='good')score++;
    $('rfR').innerHTML='<div class="rfw rf2"><img src="img/'+(kind==='good'?'fx-card-good':'fx-card-bad')+'.webp" alt="" width="256" height="256"><div><p class="lbl2">'+esc(T('rf_a2'))+'</p><div class="paperbox rfa" id="rfA"></div><p class="msg '+(kind==='good'?'ok':'bad')+'">'+esc(T('rf_'+kind))+'</p></div></div>'
      +'<div class="row"><button class="btn" type="button" id="rfNext">'+esc(T('next'))+'</button></div>';
    typeIn($('rfA'),o[2]);
    $('rfNext').addEventListener('click',()=>{ i++; render(); if(i>=order.length){ react(score>=order.length-1?'ok':'think',T('rf_done')); if(TR)TR.event('course.w04.refine'); } });
    if(kind==='good')react('ask',false); else react('bad',false);
  }
  return {render};
})());

/* 5. Перепиши без крика: [[крик|деталь]] */
TOOLS.push((function(){
  const box=$('sh'); let ti=0, ln=null, calm=new Set();
  const parts=t=>{ const out=[]; let re=/\[\[([^|\]]+)\|([^\]]+)\]\]/g, last=0, m, k=0; while((m=re.exec(t))){ if(m.index>last)out.push([0,t.slice(last,m.index)]); out.push([1,m[1],m[2],k++]); last=re.lastIndex; } if(last<t.length)out.push([0,t.slice(last)]); return out; };
  function render(){
    if(ln!==lang()){ ln=lang(); ti=0; calm=new Set(); }
    const X=D().shout, P=parts(X[ti]), total=P.filter(p=>p[0]).length, fin=calm.size>=total;
    box.innerHTML=head('05','sh_t','sh_d')
      +'<div class="shw"><div class="shi'+(fin?' ok':'')+'" id="shI"><img class="s" src="img/rp-shout.webp" alt="" width="256" height="256"><img class="c" src="img/rp-calm.webp" alt="" width="256" height="256"></div>'
      +'<div><p class="qn2" id="shLeft">'+esc(T('sh_left',{n:total-calm.size}))+'</p>'
      +'<div class="paperbox sht">'+P.map(p=>p[0]?'<span class="sz'+(calm.has(p[3])?' calm':'')+'" data-k="'+p[3]+'">'+esc(calm.has(p[3])?p[2]:p[1])+'</span>':esc(p[1])).join('')+'</div>'
      +'<p class="msg ok" id="shMsg">'+(fin?esc(T('sh_done')):'')+'</p>'
      +(X.length>1?'<div class="row"><button class="btn ghost" type="button" id="shNext">'+esc(T('sh_next'))+'</button></div>':'')+'</div></div>';
    box.querySelectorAll('.sz').forEach(s=>s.addEventListener('click',()=>fix(s,P,total)));
    if($('shNext'))$('shNext').addEventListener('click',()=>{ ti=(ti+1)%X.length; calm=new Set(); render(); });
  }
  function fix(s,P,total){
    const k=+s.dataset.k; if(calm.has(k))return; calm.add(k);
    const it=P.find(p=>p[0]&&p[3]===k); s.classList.add('calm'); s.textContent=it[2];
    $('shLeft').textContent=T('sh_left',{n:total-calm.size});
    if(calm.size>=total){ $('shI').classList.add('ok'); $('shMsg').textContent=T('sh_done'); react('ok',T('sh_done')); if(TR)TR.event('course.w04.tone'); }
    else { botMode='cheer'; modeUntil=botT+.8; bot&&bot.emote('happy',900); }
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
    if(pass){ award(); botMode='cheer'; modeUntil=botT+2.5; react('ok',T('q_pass')); if(TR)TR.event('course.w04.done'); }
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
  try{ history.pushState({w04Menu:1},''); menuPushed=true; }catch(e){ menuPushed=false; }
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
if(TR)TR.event('course.w04');
})();
