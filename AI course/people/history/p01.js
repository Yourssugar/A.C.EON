/* Тема 02 "ИИ и люди", урок 01 "Семьдесят лет истории": подробная страница.
   Движок как у уроков темы 01: разделы въезжают при прокрутке (.rv -> .in), фон меняется по текущему разделу, робот NODE (../../bot.js) комментирует.
   Пособия: im игра в подражание, el угадай ответ ELIZA, pr обещали и вышло, rc рецепт прорыва, tl собери шкалу, qz три вопроса.
   За проверку даётся наклейка урока, хранится в Store('aicourse').t02.deep. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const AU=window.AceonUniverse||{id:2,capMs:16,dprCap:1.5};
const TIER=AU.id||2;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR=window.Trace||null;
const TOPIC='history';
if(RM)document.documentElement.classList.add('nomo');

/* ---------- язык ---------- */
const LL=window.P01_LANG||{};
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
/* тема 02 хранит пройденные уроки в Store('aicourse').t02.deep, хаб по ним ставит отметку */
let mem={level:null,t02:{deep:[]}};
if(window.Store){ try{ Store.define('aicourse',{version:1,defaults:{level:null,l01:{st:[],deep:[]},t02:{deep:[]}}}); mem=Store.get('aicourse'); }catch(e){} }
else { try{ const o=JSON.parse(localStorage.getItem('aceon:aicourse')||'null'); if(o)mem=o; }catch(e){} }
if(!mem.t02)mem.t02={deep:[]};
if(!Array.isArray(mem.t02.deep))mem.t02.deep=[];
function save(){ if(window.Store){ try{ Store.save('aicourse'); return; }catch(e){} } try{ localStorage.setItem('aceon:aicourse',JSON.stringify(mem)); }catch(e){} }
const done=()=>mem.t02.deep.indexOf(TOPIC)>=0;
function award(){
  if(done())return;
  mem.t02.deep.push(TOPIC); save(); if(TR)TR.event('course.sticker');
  const t=$('toast'); t.querySelector('span').textContent=T('st_got',{n:T('st')});
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2800);
  const b=$('stk'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  stickerUI();
}
function stickerUI(){
  if(window.PeopleNav)PeopleNav.render(lang(),mem.t02.deep);
  const g=done();
  $('stk').classList.toggle('got',g); $('stk').querySelector('span').textContent=(g?1:0)+'/1';
  $('finBig').classList.toggle('got',g);
}

/* ---------- робот ---------- */
const bot=window.NodeBot?NodeBot.create({base:'../../img/',reduce:RM,
  seqBase:{'seq-cheer':'../../layer_01/img/','seq-facepalm':'../../layer_01/img/','seq-blush':'../../layer_01/img/','seq-think':'../../layer_01/img/','seq-time':'img/'}}):null;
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
/* кадры поверх собранного робота: cheer, facepalm, blush, think (сидя), time (карманные часы, взгляд вдаль, кивок) */
let sq=null, sqN=0;
function playSeq(name,dur){ if(!bot||RM||TIER<2)return false; const im=bot.seqImg(name); if(!im.complete||!im.naturalWidth)return false; sq={name,t:0,dur:dur||1.7}; return true; }
function react(kind,line){
  if(!bot)return;
  sqN++;
  if(kind==='ok'&&sqN%2===0)playSeq('seq-cheer',1.6);
  else if(kind==='bad'&&sqN%2===1)playSeq('seq-facepalm',1.9);
  else if(kind==='think')playSeq('seq-think',2.2);
  else if(kind==='time')playSeq('seq-time',2.8);
  else if(kind==='blush')playSeq('seq-blush',2);
  if(kind==='ok'){ botMode='cheer'; bot.emote('happy',1400); }
  else if(kind==='bad'){ botMode='no'; bot.emote('wow',1200); }
  else if(kind==='think'||kind==='time'){ botMode='think'; bot.emote('think',1500); }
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
if(bot){ requestAnimationFrame(frame); hit.addEventListener('click',()=>{ const r=Math.random(); if(r<.34)react('blush'); else if(r<.67)react('time'); else { bot.jump(); react('ok'); } }); setTimeout(()=>['seq-cheer','seq-facepalm','seq-think','seq-blush','seq-time'].forEach(n=>bot.seqImg(n)),1200); }
else { bc.style.display='none'; hit.style.display='none'; }

/* ---------- фон и текущий раздел ---------- */
const BG=['img/p01-now','img/p01-turing','img/p01-first','img/p01-winter','img/p01-spring','img/p01-now','../../img/bg-choose'];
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
  if(best){ const i=+best.dataset.sec; if(i!==curSec){ curSec=i; setBg(i); botFace='happy'; talk(T('say'+i)); if(i===0||i===5)setTimeout(()=>{ if(curSec===i)react('time',false); },900); markMenu(); } }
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

/* 1. Игра в подражание: два ответа, угадать машину. Сторона машины выпадает случайно */
TOOLS.push((function(){
  const box=$('im'), R=rounds('im',true); let side=0;
  function bars(){
    return '<p class="lbl2" style="margin-top:14px">'+esc(T('im_bars'))+'</p><div class="bars">'+D().im_stat.map(b=>'<div class="bar"><span>'+esc(b[0])+'</span><i><em data-w="'+b[1]+'"></em></i><b>'+b[1]+'%</b></div>').join('')+'</div><p class="note">'+esc(T('im_src'))+'</p>';
  }
  function grow(){ requestAnimationFrame(()=>requestAnimationFrame(()=>box.querySelectorAll('.bar em').forEach(e=>e.style.width=e.dataset.w+'%'))); }
  function render(){
    const was=R.order&&R.ln===lang(); R.need(); if(!was)side=Math.random()<.5?0:1;
    if(R.fin()){ R.end(box,'01','im_t','im_d','im_res','im_done',()=>{ side=Math.random()<.5?0:1; render(); },bars()); grow(); return; }
    const c=R.cur(), ans=side?[c[2],c[1]]:[c[1],c[2]];
    box.innerHTML=head('01','im_t','im_d')
      +'<p class="qn2">'+esc(T('im_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="qcard in imq"><img src="img/im-lens.webp" alt="" width="160" height="160"><span><small>'+esc(T('im_judge'))+'</small>'+esc(c[0])+'</span></div>'
      +'<div class="imab">'+ans.map((a,k)=>'<button type="button" class="ima" data-k="'+k+'"><b>'+'AB'[k]+'</b><span>'+esc(a)+'</span><span class="who">'+esc(T('im_pick'))+'</span></button>').join('')+'</div><div id="imR"></div>';
    box.querySelectorAll('.ima').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.k)));
  }
  function choose(k){
    const c=R.cur(), ok=k===side;
    box.querySelectorAll('.ima').forEach(b=>{
      const m=+b.dataset.k===side; b.disabled=true;
      b.querySelector('.who').innerHTML=m?'<img src="img/im-screen.webp" alt="">'+esc(T('im_mach')):esc(T('im_hum'));
      if(m)b.classList.add('mach',ok?'ok':'x'); else if(!ok)b.classList.add('no');
    });
    if(ok)R.score++;
    $('imR').innerHTML='<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'imR',()=>{ R.i++; side=Math.random()<.5?0:1; render(); if(R.fin()){ react('think',T('im_done')); if(TR)TR.event('course.p01.imitation'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 2. Угадай, что ответит ELIZA: три ответа, один её. После выбора правило */
TOOLS.push((function(){
  const box=$('el'), R=rounds('el',true); let mix=null;
  function render(){
    const was=R.order&&R.ln===lang(); R.need(); if(!was)mix=null;
    if(R.fin()){ mix=null; return R.end(box,'02','el_t','el_d','el_res','el_done',render); }
    const c=R.cur(); if(!mix)mix=shuffle([0,1,2]);
    const opts=[c[1],c[2][0],c[2][1]];
    box.innerHTML=head('02','el_t','el_d')
      +'<p class="qn2">'+esc(T('el_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="term"><div class="th2"><img src="img/el-terminal.webp" alt="" width="160" height="160">ELIZA / 1966</div><p class="u">'+esc(c[0])+'</p><p class="e" id="elA"><span class="cur"></span></p></div>'
      +'<div class="elo">'+mix.map(i=>'<button type="button" data-i="'+i+'">'+esc(opts[i])+'</button>').join('')+'</div><div id="elR"></div>';
    box.querySelectorAll('.elo button').forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.i,b)));
  }
  function choose(i,b){
    const c=R.cur(), ok=i===0;
    box.querySelectorAll('.elo button').forEach(x=>{ x.disabled=true; if(+x.dataset.i===0)x.classList.add('ok'); });
    if(!ok)b.classList.add('no'); else R.score++;
    typeIn($('elA'),c[1]);
    $('elR').innerHTML='<div class="rule"><b>'+esc(T('el_rule'))+'</b>'+esc(c[3])+'</div>';
    nextBtn(box,'elR',()=>{ R.i++; mix=null; render(); if(R.fin()){ react('think',T('el_done')); if(TR)TR.event('course.p01.eliza'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 3. Обещали и вышло: ползунок по годам или "ещё не сбылось" */
TOOLS.push((function(){
  const box=$('pr'), R=rounds('pr',true), Y0=1950, Y1=2030; let g=1990, never=false, shown=false;
  const pos=y=>((y-Y0)/(Y1-Y0)*100).toFixed(1)+'%';
  function render(){
    const was=R.order&&R.ln===lang(); R.need(); if(!was){ g=1990; never=false; shown=false; }
    if(R.fin())return R.end(box,'03','pr_t','pr_d','pr_res','pr_done',()=>{ g=1990; never=false; shown=false; render(); });
    const c=R.cur();
    box.innerHTML=head('03','pr_t','pr_d')
      +'<p class="qn2">'+esc(T('pr_n',{i:R.i+1,t:R.order.length}))+'</p>'
      +'<div class="qcard in prq"><img src="img/pr-ball.webp" alt="" width="160" height="160"><span><small>'+esc(T('pr_said',{y:c[0]}))+'</small>'+esc(c[1])+'</span></div>'
      +'<p class="lbl2">'+esc(T('pr_q'))+'</p>'
      +'<div class="prs"><input type="range" id="prIn" min="'+Y0+'" max="'+Y1+'" step="1" value="'+g+'" aria-label="'+esc(T('pr_q'))+'"><span class="prv" id="prV"></span><div class="prt"><span>'+Y0+'</span><span>1990</span><span>'+Y1+'</span></div></div>'
      +'<div class="row"><button type="button" class="prn" id="prNv"><img src="img/pr-snow.webp" alt="">'+esc(T('pr_never'))+'</button><button class="btn" type="button" id="prGo">'+esc(T('pr_set'))+'</button></div><div id="prR"></div>';
    const inp=$('prIn');
    const show=()=>{ $('prV').textContent=never?T('pr_never'):g; $('prV').classList.toggle('never',never); $('prNv').classList.toggle('sel',never); };
    inp.addEventListener('input',()=>{ g=+inp.value; never=false; show(); });
    $('prNv').addEventListener('click',()=>{ never=!never; show(); });
    $('prGo').addEventListener('click',check);
    show();
  }
  function check(){
    const c=R.cur(), real=c[2];
    const ok=real===null?never:(!never&&Math.abs(g-real)<=5);
    $('prIn').disabled=true; $('prNv').disabled=true; $('prGo').disabled=true;
    if(ok)R.score++;
    let line='<div class="prline"><i class="s" style="left:'+pos(c[0])+'"></i>';
    if(!never)line+='<i class="g" style="left:'+pos(g)+'"></i>';
    if(real!==null)line+='<i class="r" style="left:'+pos(real)+'"></i>';
    line+='</div><div class="prlg"><span><i class="s"></i>'+esc(T('pr_l_s'))+' '+c[0]+'</span>'+(never?'':'<span><i class="g"></i>'+esc(T('pr_l_g'))+' '+g+'</span>')+(real!==null?'<span><i class="r"></i>'+esc(T('pr_l_r'))+' '+real+'</span>':'')+'</div>';
    const head2=real===null?T('pr_not'):T('pr_hit',{y:real});
    const sub=real===null?'':(never?T('pr_you_never'):T('pr_diff',{g:g,d:Math.abs(g-real)}));
    $('prR').innerHTML='<div class="prres stamp"><img src="img/'+(real===null?'pr-snow':'pr-done')+'.webp" alt=""><div><b>'+esc(head2)+'</b><span>'+esc(sub)+'</span></div></div>'+line
      +'<p class="msg res '+(ok?'ok':'bad')+'">'+esc((ok?T('ok_w'):T('bad_w'))+' '+c[3])+'</p>';
    nextBtn(box,'prR',()=>{ R.i++; g=1990; never=false; render(); if(R.fin()){ react('think',T('pr_done')); if(TR)TR.event('course.p01.promise'); } });
    react(ok?'ok':'bad',false);
  }
  return {render};
})());

/* 4. Рецепт прорыва: выбрать три настоящих ингредиента из шести */
TOOLS.push((function(){
  const box=$('rc'); let sel=new Set(), checked=false, mix=null, ln=null;
  function render(){
    if(ln!==lang()){ ln=lang(); sel=new Set(); checked=false; mix=null; }
    if(!mix)mix=shuffle([...Array(D().rc.length).keys()]);
    const L=D().rc;
    box.innerHTML=head('04','rc_t','rc_d')
      +'<p class="qn2" id="rcN">'+esc(checked?'':T('rc_need',{n:sel.size}))+'</p>'
      +'<div class="rcg">'+mix.map(i=>{ const c=L[i]; let cl='rcc'; if(checked)cl+=c[2]?(sel.has(i)?' ok':' miss'):(sel.has(i)?' no':''); else if(sel.has(i))cl+=' sel';
        return '<button type="button" class="'+cl+'" data-i="'+i+'"'+(checked?' disabled':'')+'><img src="img/rc-'+c[1]+'.webp" alt="" width="160" height="160"><span>'+esc(c[0])+'</span>'+(checked?'<small>'+esc(c[3])+'</small>':'')+'</button>'; }).join('')+'</div>'
      +'<div id="rcR">'+(checked?res():'')+'</div><div class="row" style="margin-top:12px">'+(checked?'<button class="btn ghost" type="button" id="rcA">'+esc(T('again'))+'</button>':'<button class="btn" type="button" id="rcGo"'+(sel.size===3?'':' disabled')+'>'+esc(T('rc_check'))+'</button>')+'</div>';
    box.querySelectorAll('.rcc:not(:disabled)').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.i; if(sel.has(i))sel.delete(i); else if(sel.size<3)sel.add(i); else return; render(); }));
    if(checked)$('rcA').addEventListener('click',()=>{ sel=new Set(); checked=false; mix=null; render(); });
    else $('rcGo').addEventListener('click',check);
  }
  const score=()=>[...sel].filter(i=>D().rc[i][2]).length;
  const res=()=>'<p class="msg res '+(score()===3?'ok':'bad')+'">'+esc(score()===3?T('rc_ok'):T('rc_bad',{s:score()}))+'</p>';
  function check(){
    checked=true; render();
    const ok=score()===3;
    react(ok?'ok':'bad',ok?T('rc_ok'):false);
    if(ok&&TR)TR.event('course.p01.recipe');
  }
  return {render};
})());

/* 5. Собери шкалу: нажимать события от раннего к позднему */
TOOLS.push((function(){
  const box=$('tl'); let got=0, mix=null, ln=null, miss=0;
  function render(){
    if(ln!==lang()){ ln=lang(); got=0; mix=null; miss=0; }
    const L=D().tl; if(!mix)mix=shuffle([...Array(L.length).keys()]);
    const fin=got>=L.length;
    box.innerHTML=head('05','tl_t','tl_d')
      +'<p class="qn2">'+esc(fin?T('tl_res',{m:miss}):T('tl_n',{n:L.length-got}))+'</p>'
      +(fin?'':'<div class="tlb">'+mix.filter(i=>i>=got).map(i=>'<button type="button" data-i="'+i+'">'+esc(L[i][1])+'</button>').join('')+'</div><p class="tlh" id="tlH"></p>')
      +'<div class="tll">'+L.slice(0,got).map(c=>'<div class="tli"><img src="img/t-'+c[0]+'.webp" alt="" width="220" height="220"><b>'+c[0]+'</b><span>'+esc(c[1])+'</span></div>').join('')+'</div>'
      +(fin?'<p class="msg ok">'+esc(T('tl_done'))+'</p><div class="row" style="margin-top:12px"><button class="btn ghost" type="button" id="tlA">'+esc(T('again'))+'</button></div>':'');
    if(fin){ $('tlA').addEventListener('click',()=>{ got=0; mix=null; miss=0; render(); }); return; }
    box.querySelectorAll('.tlb button').forEach(b=>b.addEventListener('click',()=>tap(+b.dataset.i,b)));
  }
  function tap(i,b){
    if(i!==got){ miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); $('tlH').textContent=T(i<got?'tl_early':'tl_late'); react('bad',false); return; }
    got++; render();
    if(got>=D().tl.length){ react('ok',T('tl_done')); setTimeout(()=>react('time',false),1800); if(TR)TR.event('course.p01.timeline'); }
    else bot&&bot.emote('happy',500);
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
    if(pass){ award(); botMode='cheer'; modeUntil=botT+2.5; react('ok',T('q_pass')); if(TR)TR.event('course.p01.done'); }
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
  try{ history.pushState({p01Menu:1},''); menuPushed=true; }catch(e){ menuPushed=false; }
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
if(TR)TR.event('course.p01');
})();
