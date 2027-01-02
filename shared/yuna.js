/* Юна: помощница на сайте. Идея, картинки и образы из Twenty Words Launcher.
   Подключение: shared/yuna-text.js и shared/yuna.js после остальных общих скриптов.
   Работает на главной, в ядре (CORE) и в меню ARCADE, страницу узнаёт сама (PAGES).

   При первом заходе здоровается и предлагает подсказки. Согласились: по одному разу
   показывает подсказки на каждой из трёх страниц. "Пропустить помощь" выключает их везде.
   Дальше сидит в углу: там подсказки ещё раз, три образа, шутки и "спрятать".
   Вернувшемуся человеку раз за визит говорит шутку к случаю (QUIPS).

   Память лежит внутри памяти сайта, 'aceon:trace' -> yuna: {look: a|b|c, help: on|off, offers,
   at:{страница: подсказка}, done:{страница: когда}, tuck: 'y' спрятана, hi: поздоровалась с аккаунтом,
   quips:[последние шутки к случаю], said: визит, в котором уже шутила, mute: 'y' не шутить при входе}.
   Поэтому у вошедшего в аккаунт её без доработок хранит shared/sync.js, а слово FORGET стирает.
   'aceon:yuna' копия этого браузера: новому аккаунту не показывать всё заново.

   Yuna.tour()    показать подсказки этой страницы
   Yuna.forget()  забыть всё (слово FORGET на главной) */
(function(){
'use strict';
if(window.Yuna||!window.YUNA_TEXT)return;

var KEY='aceon:trace', HERE='aceon:yuna', LOOKS=['a','b','c'];
var DIR=new URL('.',document.currentScript.src), VER='?v=2';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
var coarse=window.matchMedia('(pointer: coarse)');

/* ── страницы: calm() можно показываться, tips: что подсветить и с каким лицом ── */
function $(s){ return document.querySelector(s); }
function has(s,c){ var e=$(s); return !!e&&e.classList.contains(c); }
var PAGES={
  home:{
    is:function(){ return !!$('#btn-core'); },
    calm:function(){
      return !document.body.classList.contains('booting')&&!document.body.classList.contains('tx-on')&&has('#routes','on')
        &&!has('#lang-ov','on')&&!has('#uni-ov','on')&&!has('#portal-host','open')&&$('#stage').style.display!=='none';
    },
    wait:3500, quips:true,
    tips:[
      {id:'core',at:'#btn-core',mood:'smile'},
      {id:'acc',at:'#tw-acc',mood:'thinking',text:function(){ return account()?'accIn':'acc'; }},
      {id:'music',at:'#mdock',mood:'laugh'},
      {id:'world',at:'#uni-mark, #lang-mark',mood:'curious'},
      {id:'code',at:'#pwlb, #pwbx',mood:'wink'},
      {id:'launcher',at:'#tw-dl',mood:'proud'}
    ]
  },
  core:{
    is:function(){ return !!window.CORE_NODES&&!!$('#labels'); },
    calm:function(){ return has('#map','on'); },
    wait:2600, quips:true,
    tips:[
      {id:'sector',at:'#labels .nl:nth-child(2) .nl-in',mood:'smile',pad:34,text:function(){ return coarse.matches?'sectorTouch':'sector'; }},
      {id:'map',at:'#map-toggle, #map',one:true,mood:'thinking'},
      {id:'hub',at:'#labels .nl:nth-child(1) .nl-in',mood:'laugh',pad:26}
    ]
  },
  arcade:{
    is:function(){ return document.body.classList.contains('hub'); },
    calm:function(){ return !$('.grid-ov:not(.hidden), .card-ov:not(.hidden)')&&!document.body.classList.contains('leaving'); },
    wait:1800,
    tips:[
      {id:'stage',at:'#track .card.active',mood:'smile'},
      {id:'list',at:'#btn-grid',mood:'sleepy'},
      {id:'album',at:'#btn-album',mood:'proud'}
    ]
  }
};
var page=Object.keys(PAGES).filter(function(k){ return PAGES[k].is(); })[0];
if(!page)return;
var P=PAGES[page];

/* ── память ── */
function read(k){
  try{ var o=JSON.parse(localStorage.getItem(k)||'null'); return o&&typeof o==='object'&&!Array.isArray(o)?o:null; }catch(e){ return null; }
}
function load(){
  var m=(read(KEY)||{}).yuna||read(HERE)||{};
  ['at','done'].forEach(function(k){ if(!m[k]||typeof m[k]!=='object')m[k]={}; });
  if(!Array.isArray(m.quips))m.quips=[];
  if(LOOKS.indexOf(m.look)<0)m.look='a';
  return m;
}
var mem=load();
/* страницу могли открыть в окне главной или в другой вкладке: перед правкой перечитать */
function change(fn){
  mem=load(); fn(mem);
  if(window.TWSync&&TWSync.stale())return;
  try{
    var t=read(KEY)||{v:1}; t.yuna=mem;       // недостающее допишет shared/trace.js
    localStorage.setItem(KEY,JSON.stringify(t));
    var here=Object.assign({},mem); delete here.hi;
    localStorage.setItem(HERE,JSON.stringify(here));
  }catch(e){}
}

/* ── тексты ── */
function words(){ return YUNA_TEXT[document.documentElement.lang]||YUNA_TEXT.en; }
function put(s,vars){ return s.replace(/\{(\w+)\}/g,function(m,k){ return vars&&vars[k]!==undefined?vars[k]:m; }); }
function T(k,vars){ return put(words()[k],vars); }
function any(list,not){ var l=list.filter(function(x){ return x!==not; }); return l[Math.random()*l.length|0]; }
function account(){ return window.TWAccount?TWAccount.hint():null; }

/* ── разметка ── */
function h(tag,cls,o){
  var e=document.createElement(tag);
  if(cls)e.className=cls;
  if(tag==='button')e.type='button';
  o=o||{};
  if(o.text)e.textContent=o.text;
  if(o.label){ e.setAttribute('aria-label',o.label); e.title=o.label; }
  if(o.click)e.addEventListener('click',o.click);
  for(var i=3;i<arguments.length;i++)if(arguments[i])e.appendChild(arguments[i]);
  return e;
}
function src(mood,look){ return new URL('yuna/'+(look||mem.look)+'/'+mood+'.webp'+VER,DIR).href; }
function face(mood,look){ var i=new Image(); i.alt=''; i.draggable=false; i.src=src(mood,look); return i; }
function idle(){ return new Date().getHours()<5?'sleepy':'smile'; }

var root=h('div','yn yn-'+page+' yn-away');
var dock=h('button','yn-dock',{click:function(){ mem.tuck?untuck():card&&card.kind==='panel'?close():panel(); }});
var ring=h('div','yn-ring');
ring.hidden=true;
root.appendChild(ring); root.appendChild(dock);
/* страница под Юной не должна ловить её щелчки и клавиши: там свои горячие клавиши и волны */
['pointerdown','mousedown','touchstart','click','wheel'].forEach(function(n){ root.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
root.addEventListener('keydown',function(e){
  e.stopPropagation();
  if(e.key==='Escape')dismiss();
});
function paintDock(){
  dock.textContent='';
  dock.classList.toggle('tuck',!!mem.tuck);
  dock.classList.toggle('dot',!mem.help);
  var l=T(mem.tuck?'back':'open'); dock.title=l; dock.setAttribute('aria-label',l);
  if(!mem.tuck)dock.appendChild(face(idle()));
}

/* ── карточка: одна на всё. kind: offer | tip | final | panel | note ── */
var card=null, noteTimer=0;
function close(){
  clearTimeout(noteTimer);
  var back=card&&card.contains(document.activeElement);
  if(card){ card.remove(); card=null; }
  ring.hidden=true;
  root.classList.remove('yn-busy');
  if(back)dock.focus({preventScroll:true});
}
function open(kind,mood,body,o){
  close(); o=o||{};
  var pic=h('button','yn-pic',{label:T('poke'),click:o.poke||function(){ hop(pic); }},face(mood));
  var text=h('p','yn-say',{text:body}); text.setAttribute('aria-live','polite');
  var main=h('div','yn-main',null,h('div','yn-head',null,h('b','yn-name',{text:T('name')}),o.step?h('span','yn-step',{text:o.step}):null),text);
  card=h('div','yn-card yn-'+kind,null,h('div','yn-row',null,pic,main));
  card.kind=kind; card.pic=pic; card.text=text; card.redraw=o.redraw;
  card.setAttribute('role','dialog'); card.setAttribute('aria-label',T('name'));
  (o.more||[]).forEach(function(e){ card.appendChild(e); });
  root.appendChild(card);
  root.classList.toggle('yn-busy',kind!=='panel'&&kind!=='note');
  return card;
}
function buttons(){ var r=h('div','yn-btns'); for(var i=0;i<arguments.length;i++)if(arguments[i])r.appendChild(arguments[i]); return r; }
function btn(text,click,cls){ return h('button','yn-btn'+(cls?' '+cls:''),{text:text,click:click}); }
function hop(el){ if(reduce.matches||!el.animate)return; el.animate([{transform:'none'},{transform:'translateY(-7px) rotate(-5deg)'},{transform:'translateY(0) rotate(3deg)'},{transform:'none'}],{duration:420,easing:'ease-out'}); }
function say(mood,text){
  if(!card)return;
  card.pic.textContent=''; card.pic.appendChild(face(mood)); card.text.textContent=text; hop(card.pic);
}
function note(mood,text,o){
  o=o||{}; o.more=[h('button','yn-x',{text:'×',label:T('close'),click:close})];
  open('note',mood,text,o);
  noteTimer=setTimeout(function(){ if(card&&card.kind==='note')close(); },Math.max(7000,text.length*95));
}
/* три образа, те же, что в лаунчере */
function looks(){
  var row=h('div','yn-looks');
  function paint(){
    row.textContent='';
    LOOKS.forEach(function(l,i){
      var b=h('button','yn-look'+(l===mem.look?' on':''),{label:T('lookN',{n:i+1}),click:function(){
        if(l===mem.look)return;
        change(function(m){ m.look=l; });
        paint(); paintDock(); say(any(['proud','wink','laugh']),any(words().changed,card&&card.text.textContent));
        row.children[i].focus({preventScroll:true});
      }},face('smile',l));
      b.setAttribute('aria-pressed',String(l===mem.look));
      row.appendChild(b);
    });
  }
  paint();
  return row;
}

/* ── знакомство ── */
function offer(){
  var a=account();
  change(function(m){ m.offers=(m.offers||0)+1; if(a)m.hi=1; m.said=(read(KEY)||{}).sessStart; });
  paintDock();
  (function draw(){
    open('offer','hello',a?T('offerName',{name:a.nick}):T('offer'),{redraw:draw,more:[buttons(
      btn(T('yes'),function(){ change(function(m){ m.help='on'; }); tour(); },'main'),
      btn(T('no'),skip))]});
  })();
}
function skip(){
  change(function(m){ m.help='off'; m.at={}; });
  steps=null; paintDock();
  note('wink',T('skipped'));
}
function dismiss(){
  if(!card)return;
  if(card.kind==='offer'||card.kind==='tip')skip(); else close();
}

/* ── подсказки ── */
var steps=null, now=0;
function rects(tip){
  var r=[].map.call(document.querySelectorAll(tip.at),function(e){ return e.getBoundingClientRect(); })
    .filter(function(b){ return b.width>0&&b.height>0; });
  return tip.one?r.slice(-1):r;
}
function box(tip){
  var r=rects(tip); if(!r.length)return null;
  var p=tip.pad||7;
  var l=Math.min.apply(null,r.map(function(b){ return b.left; }))-p, t=Math.min.apply(null,r.map(function(b){ return b.top; }))-p;
  var o={l:l,t:t,r:Math.max.apply(null,r.map(function(b){ return b.right; }))+p,b:Math.max.apply(null,r.map(function(b){ return b.bottom; }))+p};
  return o.r<0||o.b<0||o.l>innerWidth||o.t>innerHeight?null:o;      // узел ядра бывает за краем
}
function tour(auto){
  steps=P.tips.filter(function(t){ return rects(t).length; });
  if(!steps.length){ steps=null; return; }
  steps.forEach(function(t){ face(t.mood); }); face('laugh');      // лица заранее, чтобы не мигали
  now=Math.max(0,steps.map(function(t){ return t.id; }).indexOf(mem.at[page]));
  tip(auto!==true);          // сама выскочила: фокус у человека не отбираем
}
function tip(focus){
  var t=steps[now], last=now===steps.length-1;
  var e=document.querySelector(t.at); if(e&&page==='arcade'&&e.scrollIntoView)e.scrollIntoView({block:'nearest'});
  change(function(m){ m.at[page]=t.id; });
  var go=btn(T(last?'last':'next'),next,'main');
  open('tip',t.mood,words()[page][t.text?t.text():t.id],{step:T('step',{n:now+1,total:steps.length}),redraw:function(){ tip(false); },
    more:[buttons(go,last?null:btn(T('skip'),skip,'quiet'))]});
  place();
  if(focus)go.focus({preventScroll:true});
}
function next(){
  if(now<steps.length-1){ now++; tip(true); return; }
  steps=null;
  change(function(m){ delete m.at[page]; m.done[page]=Date.now(); if(!m.help)m.help='on'; });
  (function draw(){
    var ok=btn(T('thanks'),close,'main');
    open('final','laugh',T(page==='home'&&mem.help==='on'&&!mem.done.core?'finalHome':'finalPage'),{redraw:draw,more:[h('p','yn-sub',{text:T('dress')}),looks(),buttons(ok)]});
    ok.focus({preventScroll:true});
  })();
  paintDock();
}
/* рамка вокруг цели, карточка рядом с ней и никогда поверх неё. Узлы ядра плавают:
   рамка плывёт за ними, а карточка стоит, пока цель не уйдёт далеко, иначе её не прочитать */
var placed=null;
function place(){
  if(!card||card.kind!=='tip')return;
  var t=steps[now], b=box(t);
  if(!b){ ring.hidden=true; card.style.cssText=''; placed=null; return; }
  var W=root.clientWidth, H=root.clientHeight, g=12, m=10, w, c;
  ring.hidden=false;
  ring.style.cssText='left:'+b.l+'px;top:'+b.t+'px;width:'+(b.r-b.l)+'px;height:'+(b.b-b.t)+'px';
  var key=[W,H].join();
  if(placed&&placed.card===card&&placed.key===key&&Math.abs(b.l-placed.l)<30&&Math.abs(b.t-placed.t)<30
    &&!(placed.x<b.r&&b.l<placed.x+placed.w&&placed.y<b.b&&b.t<placed.y+placed.c))return;
  card.classList.remove('wide'); card.style.width=''; w=card.offsetWidth; c=card.offsetHeight;
  placed={card:card,key:key,l:b.l,t:b.t};
  function clamp(v,max){ return Math.max(m,Math.min(max,v)); }
  var x=clamp((b.l+b.r-w)/2,W-w-m), y=clamp((b.t+b.b-c)/2,H-c-m);
  if(b.t-g-c>=m)y=b.t-g-c;
  else if(b.b+g+c<=H-m)y=b.b+g;
  else if(b.r+g+w<=W-m)x=b.r+g;
  else if(b.l-g-w>=m)x=b.l-g-w;
  else{                                   // телефон боком: узкая карточка сбоку, где шире
    var left=b.l>W-b.r, room=(left?b.l:W-b.r)-g-m;
    if(room>=230){ card.style.width=room+'px'; c=card.offsetHeight; x=left?m:b.r+g; y=clamp((b.t+b.b-c)/2,H-c-m); }
    else{                                 // цель во всю ширину: карточка низкая и широкая
      if(W>=600){ w=Math.min(700,W-2*m); card.classList.add('wide'); card.style.width=w+'px'; c=card.offsetHeight; x=(W-w)/2; }
      y=b.t-g>H-b.b-g?Math.max(m,b.t-g-c):Math.min(b.b+g,H-c-m);
    }
  }
  card.style.left=x+'px'; card.style.top=y+'px';
  placed.x=x; placed.y=y; placed.w=card.offsetWidth; placed.c=card.offsetHeight;
}

/* ── шутки к случаю: по памяти сайта о визитах (shared/trace.js) и по сохранениям ARCADE ──
   Порядок важен: вернувшемуся человеку Юна говорит первую подходящую, которой давно не было.
   Если по ней щёлкать, берёт любую подходящую. when: false нет повода, иначе числа и имена для текста.
   node: о том же умеет говорить сама главная (home/watch.js), дважды подряд не повторяем. */
var DAY=864e5, HALLS=['home','A.C.EON_Core','info'];
var DOORS=['games','Music archive','CIPHER','astro','forge','chat','fragment02','idolls'];
function hall(id){        // имена разделов общие для всех языков, кроме пары русских
  var n=window.Trace&&id?Trace.name(id):'';
  return n&&(words()===YUNA_TEXT.ru||!/[а-яё]/i.test(n))?{sec:n}:false;
}
function count(o){ return o&&typeof o==='object'?Object.keys(o).length:0; }
function atLeast(n,min){ return n>=min?{n:n}:false; }
var QUIPS=[
  {id:'away_long',mood:'surprised',node:'away_long',when:function(c){ return atLeast(Math.floor(c.D.gap/DAY),21); }},
  {id:'away',mood:'hello',node:'away',when:function(c){ var d=Math.floor(c.D.gap/DAY); return d>=3&&d<21?{n:d}:false; }},
  {id:'second',mood:'hello',when:function(c){ return c.D.sessions===2; }},
  {id:'round',mood:'proud',node:'milestone',when:function(c){ return [10,25,50,100,200,500].indexOf(c.D.sessions)>=0?{n:c.D.sessions}:false; }},
  {id:'holiday',mood:'laugh',when:function(c){ var m=c.now.getMonth(), d=c.now.getDate(); return m===11&&d>=24||m===0&&d<=7; }},
  {id:'nights',mood:'sleepy',node:'night_always',when:function(c){ return c.hour<5&&c.D.hours.slice(0,5).reduce(function(a,b){ return a+b; },0)>=3; }},
  {id:'night',mood:'sleepy',node:'night',when:function(c){ return c.hour<5; }},
  {id:'early',mood:'sleepy',when:function(c){ return c.hour>=5&&c.hour<7; }},
  {id:'again',mood:'wink',node:'today',when:function(c){ return atLeast(c.D.today,3); }},
  {id:'friday',mood:'laugh',when:function(c){ return c.now.getDay()===5&&c.hour>=17; }},
  {id:'monday',mood:'thinking',when:function(c){ return c.now.getDay()===1&&c.hour<12; }},
  {id:'left',mood:'curious',node:'left',when:function(c){
    var l=c.D.last, ago=l?c.now-l.ts:0; return ago>2*36e5&&ago<7*DAY&&hall(l.id); }},
  {id:'fav',mood:'wink',node:'favorite',when:function(c){
    var id=Object.keys(c.D.sec).filter(function(k){ return HALLS.indexOf(k)<0&&c.D.sec[k].t>=600; })
      .sort(function(a,b){ return c.D.sec[b].t-c.D.sec[a].t; })[0];
    return hall(id); }},
  {id:'codes',mood:'proud',node:'codes',when:function(c){ return atLeast(count(c.D.codes),1); }},
  {id:'keys',mood:'laugh',node:'keys',when:function(c){ return !count(c.D.codes)&&atLeast(c.D.ev['pw.fail']||0,5); }},
  {id:'album',mood:'proud',when:function(){ return atLeast(count((read('aceon:achieve')||{}).got),3); }},
  {id:'plays',mood:'wink',when:function(){ var n=0; try{ n=parseInt(localStorage.getItem('aceon_plays'),10)||0; }catch(e){} return atLeast(n,20); }},
  {id:'door',mood:'curious',node:'door',when:function(c){
    return c.D.sessions>=3&&hall(any(DOORS.filter(function(d){ return !Object.keys(c.D.sec).some(function(k){ return k===d||k.indexOf(d+'/')===0; }); }))); }},
  {id:'friends',mood:'smile',node:'month',when:function(c){ return !!c.D.first&&atLeast(Math.floor((c.now-c.D.first)/DAY),30); }},
  {id:'worlds',mood:'surprised',node:'reality',when:function(c){ return atLeast(c.D.ev['uni.change']||0,3); }},
  {id:'tongue',mood:'thinking',node:'tongue',when:function(c){ return (c.D.ev['lang.change']||0)>=3; }},
  {id:'music',mood:'wink',node:'music_off',when:function(c){ return (c.D.ev['music.off']||0)>=2; }},
  {id:'nick',mood:'smile',when:function(){ var a=account(); return !!a&&{name:a.nick}; }},
  {id:'many',mood:'laugh',when:function(c){ return atLeast(c.D.sessions,12); }},
  /* эти только в ответ на щелчок */
  {id:'long',mood:'surprised',poke:true,when:function(c){ return !!c.D.sessStart&&c.now-c.D.sessStart>90*6e4; }},
  {id:'poked',mood:'surprised',poke:true,when:function(){ return pokes>=10&&pokes%10===0?{n:pokes}:false; }}
];
var pokes=0;
function quip(poke){
  var D=Object.assign({sec:{},ev:{},codes:{},seen:{},hours:[],sessions:0,today:0,gap:0},read(KEY)), now=new Date();
  var c={D:D,now:now,hour:now.getHours()}, was=mem.quips||[];
  var fit=QUIPS.map(function(q){
    if(was.indexOf(q.id)>=0&&q.id!=='poked'||q.poke&&!poke)return null;
    if(!poke&&q.node&&now-(D.seen['w.'+q.node]||0)<12e4)return null;
    var v=q.when(c);
    return v?{id:q.id,mood:q.mood,vars:v,text:function(){ return put(words().mem[q.id],v); }}:null;
  }).filter(Boolean);
  var q=poke?fit.filter(function(f){ return f.id==='poked'; })[0]||any(fit):fit[0];
  if(q&&q.id!=='poked')change(function(m){ m.quips=(m.quips||[]).concat(q.id).slice(-8); });
  return q;
}
/* одна шутка на визит, и только вернувшемуся: в первый раз хватает знакомства */
function quipOnce(){
  var D=read(KEY)||{};
  if(!P.quips||mem.mute||!(D.sessions>1)||mem.said===D.sessStart)return;
  var q=quip();
  if(!q)return;
  change(function(m){ m.said=D.sessStart; });
  (function draw(){ note(q.mood,q.text(),{redraw:draw,poke:panel}); })();
}

/* ── угол: подсказки ещё раз, образ, шутки при входе, спрятать ── */
function panel(){
  var joke=null, mood;
  function pick(){
    var q=(pokes%10===0||Math.random()<.6)&&quip(true);
    if(q){ joke=q.text; mood=q.mood; return; }
    var l=words().jokes, was=joke&&joke.i, i=any(l.map(function(x,n){ return n; }),was);
    joke=function(){ return words().jokes[i]; }; joke.i=i;
    mood=any(['laugh','wink','surprised','curious','proud']);
  }
  function poke(){ pokes++; pick(); say(mood,joke()); }
  pick();
  (function draw(){
    var chat=btn('',function(){ change(function(m){ m.mute=m.mute?'':'y'; }); label(); },'quiet');
    function label(){ chat.textContent=words().chat[mem.mute?1:0]; }
    label();
    open('panel',mood||idle(),joke(),{redraw:draw,poke:poke,more:[
      h('p','yn-sub',{text:T('look')}),looks(),
      buttons(btn(T('tips'),function(){ change(function(m){ delete m.at[page]; }); tour(); },'main'),btn(T('hide'),tuck,'quiet'),chat),
      h('button','yn-x',{text:'×',label:T('close'),click:close})]});
  })();
}
function tuck(){ change(function(m){ m.tuck='y'; if(!m.help)m.help='off'; }); paintDock(); note('wink',T('hidden')); }
function untuck(){ change(function(m){ m.tuck=''; }); paintDock(); note('surprised',T('here')); }

/* ── когда показаться ── */
var calmAt=0, asked=false;
function greet(){
  asked=true;
  if(card||mem.tuck)return;
  var a=account();
  if(!mem.help){ if(!mem.offers)offer(); return; }
  if(mem.help==='on'&&!mem.done[page]){ tour(true); return; }
  if(a&&!mem.hi){ change(function(m){ m.hi=1; }); note('proud',T('known',{name:a.nick})); return; }
  quipOnce();
}
function tick(){
  if(document.hidden)return;
  var calm=P.calm()&&!$('dialog[open]');
  root.classList.toggle('yn-away',!calm);
  if(!calm){ calmAt=0; return; }
  calmAt=calmAt||Date.now();
  if(!asked&&Date.now()-calmAt>=P.wait)greet();
  place();
}
function refresh(){
  var was=JSON.stringify(mem);
  mem=load();
  if(JSON.stringify(mem)===was)return;
  paintDock();
  if(card&&card.kind==='offer'&&mem.help)close();
  if(steps&&mem.help==='off'){ steps=null; close(); }
}
function forget(){
  try{ localStorage.removeItem(HERE); }catch(e){}
  change(function(m){ for(var k in m)delete m[k]; });
  steps=null; close(); mem=load(); paintDock(); asked=false; calmAt=0;
}
window.Yuna={tour:tour,forget:forget};

function start(){
  mem=load(); paintDock();
  document.body.appendChild(root);
  setInterval(tick,150);
  window.addEventListener('resize',place);
  window.addEventListener('storage',function(e){ if(e.key===KEY||e.key===null)refresh(); });
  /* вошли в аккаунт или вышли: память Юны сменилась вместе с прогрессом */
  if(window.TWSync)TWSync.onChange(function(){ refresh(); if(account()&&mem.help&&!mem.hi)asked=false; });
  new MutationObserver(function(){ paintDock(); if(card&&card.redraw)card.redraw(); else close(); })
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
var css=document.createElement('link');
css.rel='stylesheet'; css.href=new URL('yuna.css'+VER,DIR).href;
var styled=new Promise(function(ok){ css.onload=ok; });      // без стилей не показываемся
document.head.appendChild(css);
Promise.all([styled,window.TWSync?TWSync.ready:null]).then(start);
})();
