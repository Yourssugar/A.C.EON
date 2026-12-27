/* Тема 07 "Агенты": переходы между уроками, как tools/nav.js у темы 06.
   Рисует ленту из шести уроков в начале страницы (#pnavTop) и над кнопками в конце (#pnavEnd), а в меню блок "Уроки темы" (#drLessons).
   Текущий урок подсвечен, пройденные отмечены (Store('aicourse').t07.deep). Уроки не из READY ещё не готовы: без ссылки, с пометкой "скоро".
   Урок вызывает TopicNav.render(lang, deep) из своей texts() и после выдачи наклейки. */
(function(){
'use strict';
const LESSONS=['autonomy','loop','memory','safety','checks','builder'];
const READY=['autonomy','loop','memory','safety','checks','builder'];
const TITLES={
  ru:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  en:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  de:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  fr:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  es:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  it:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов'],
  pl:['Автономия это ползунок','Цикл агента: подумал, сделал, посмотрел','Память и несколько агентов','Где ломается: чужие приказы, права, журнал','Как проверять агента','Конструктор агентов']
};
const W={
  ru:{head:'Уроки темы 07', pos:'урок {i} из {n}', ok:'пройден', now:'ты здесь', soon:'скоро', menu:'Уроки темы 07', t1:'Тема 06: Свои инструменты'},
  en:{head:'Topic 07 lessons', pos:'lesson {i} of {n}', ok:'done', now:'you are here', soon:'soon', menu:'Topic 07 lessons', t1:'Topic 06: Your own tools'},
  de:{head:'Lektionen von Thema 07', pos:'Lektion {i} von {n}', ok:'erledigt', now:'du bist hier', soon:'bald', menu:'Lektionen von Thema 07', t1:'Thema 06: Eigene Werkzeuge'},
  fr:{head:'Leçons du thème 07', pos:'leçon {i} sur {n}', ok:'terminée', now:'tu es ici', soon:'bientôt', menu:'Leçons du thème 07', t1:'Thème 06 : Tes propres outils'},
  es:{head:'Lecciones del tema 07', pos:'lección {i} de {n}', ok:'hecha', now:'estás aquí', soon:'pronto', menu:'Lecciones del tema 07', t1:'Tema 06: Tus propias herramientas'},
  it:{head:'Lezioni del tema 07', pos:'lezione {i} di {n}', ok:'fatta', now:'sei qui', soon:'presto', menu:'Lezioni del tema 07', t1:'Tema 06: I tuoi strumenti'},
  pl:{head:'Lekcje tematu 07', pos:'lekcja {i} z {n}', ok:'zaliczona', now:'jesteś tutaj', soon:'wkrótce', menu:'Lekcje tematu 07', t1:'Temat 06: Własne narzędzia'}
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num=i=>'0'+(i+1);
const cur=LESSONS.indexOf((location.pathname.match(/agents\/([a-z-]+)\/?/)||[])[1]);
const CUR=cur<0?0:cur;
const href=i=>i===CUR?'#top0':'../'+LESSONS[i]+'/';

const css=`
.pnav{margin:0 0 22px;max-width:720px}
.pnav .ph{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px;font:600 10px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.pnav .ph b{color:var(--green);font-weight:600}
.pnav .pl{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.pnav a{position:relative;display:flex;flex-direction:column;gap:3px;min-width:0;padding:9px 10px 10px;border:1px solid var(--line);background:var(--panel2);
  border-radius:var(--r,10px);font-size:12px;line-height:1.3;color:var(--muted);transition:border-color .2s,background .2s,color .2s,transform .2s}
.pnav a .n{font:600 11px var(--mono);color:var(--green);display:flex;align-items:center;gap:6px}
.pnav a .n i{font-style:normal;font-size:9px;letter-spacing:.1em;text-transform:uppercase;padding:1px 5px;border-radius:4px;background:rgba(24,226,140,.14);color:var(--green)}
.pnav a:hover{border-color:var(--line-hi);color:var(--text);transform:translateY(-2px)}
.pnav a.ok{border-color:rgba(24,226,140,.32)}
.pnav a.cur{border-color:var(--green);background:linear-gradient(140deg,rgba(24,226,140,.2),rgba(69,170,255,.1));color:#eefcf5;box-shadow:0 0 22px rgba(24,226,140,.22)}
.pnav a.cur .n i{background:var(--green);color:#04121a}
.pnav a.so{opacity:.45;border-style:dashed;cursor:default}
.pnav a.so:hover{transform:none;border-color:var(--line);color:var(--muted)}
.pnav a.so .n i{background:rgba(255,255,255,.08);color:var(--muted)}
#drLessons .dbtn.so{opacity:.45;pointer-events:none}
.pnav a.nx{border-color:rgba(69,170,255,.55)}
.pnav a.nx::after{content:'>';position:absolute;right:8px;top:8px;font:700 12px var(--mono);color:var(--blue)}
#pnavEnd{margin:22px 0 14px}
@media (max-width:760px){
  .pnav .pl{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
  .pnav .pl::-webkit-scrollbar{display:none}
  .pnav .pl a{flex:0 0 46%;scroll-snap-align:start}
}
#drLessons .dbtn .ok{margin-left:auto;font:600 9px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--green)}
#drLessons .dbtn.cur{background:rgba(24,226,140,.08)}
html.nomo .pnav a{transition:none}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* места под ленту: в начале героя и над кнопками в конце урока; в меню блок уроков первым */
const hero=document.querySelector('.hero .col');
let top=document.getElementById('pnavTop');
if(!top&&hero){ top=document.createElement('nav'); top.id='pnavTop'; top.className='pnav rv'; hero.insertBefore(top,hero.firstChild); }
const finRow=document.querySelector('#fin .row');
let end=document.getElementById('pnavEnd');
if(!end&&finRow){ end=document.createElement('nav'); end.id='pnavEnd'; end.className='pnav rv'; finRow.parentNode.insertBefore(end,finRow); }
const drb=document.querySelector('#drawer .drb');
let drH=null, drL=document.getElementById('drLessons');
if(!drL&&drb){ drH=document.createElement('div'); drH.className='drs'; drL=document.createElement('div'); drL.id='drLessons'; drb.insertBefore(drL,drb.firstChild); drb.insertBefore(drH,drL); }
else if(drL)drH=drL.previousElementSibling;

function render(lang,deep){
  const w=W[lang]||W.en, tt=TITLES[lang]||TITLES.en, d=Array.isArray(deep)?deep:[];
  const ok=i=>d.indexOf(LESSONS[i])>=0;
  const rd=i=>READY.indexOf(LESSONS[i])>=0;
  const nx=CUR+1<LESSONS.length&&rd(CUR+1)?CUR+1:-1;
  const lnk=i=>rd(i)?'href="'+href(i)+'"':'aria-disabled="true"';
  const card=i=>'<a '+lnk(i)+' class="'+(i===CUR?'cur':'')+(ok(i)?' ok':'')+(i===nx?' nx':'')+(rd(i)?'':' so')+'"'+(i===CUR?' aria-current="page"':'')+'>'
    +'<span class="n">'+num(i)+(i===CUR?'<i>'+esc(w.now)+'</i>':ok(i)?'<i>'+esc(w.ok)+'</i>':!rd(i)?'<i>'+esc(w.soon)+'</i>':'')+'</span><span>'+esc(tt[i])+'</span></a>';
  const head='<div class="ph"><span>'+esc(w.head)+'</span><b>'+esc(w.pos.replace('{i}',CUR+1).replace('{n}',LESSONS.length))+'</b></div>';
  const list='<div class="pl">'+LESSONS.map((x,i)=>card(i)).join('')+'</div>';
  if(top)top.innerHTML=head+list;
  if(end)end.innerHTML=head+list;
  if(drH)drH.textContent=w.menu;
  if(drL)drL.innerHTML=(CUR===0?'<a class="dbtn" href="../../tools/auto/"><span class="n">06</span><span>'+esc(w.t1)+'</span></a>':'')
    +LESSONS.map((x,i)=>'<a class="dbtn'+(i===CUR?' cur':'')+(rd(i)?'':' so')+'" '+lnk(i)+'><span class="n">07-'+num(i)+'</span><span>'+esc(tt[i])+'</span>'+(ok(i)?'<span class="ok">'+esc(w.ok)+'</span>':!rd(i)?'<span class="ok">'+esc(w.soon)+'</span>':'')+'</a>').join('');
  if(top&&matchMedia('(max-width:760px)').matches){ const c=top.querySelector('a.cur'), pl=top.querySelector('.pl'); if(c&&pl)pl.scrollLeft=Math.max(0,c.offsetLeft-pl.offsetLeft-8); }
  if(drL)drL.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{ const x=document.getElementById('drClose'); if(x)x.click(); }));
}
window.TopicNav={render};
})();
