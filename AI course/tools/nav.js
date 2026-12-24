/* Тема 06 "Свои инструменты": переходы между уроками, как inside/nav.js у темы 05.
   Рисует ленту из пяти уроков в начале страницы (#pnavTop) и над кнопками в конце (#pnavEnd), а в меню блок "Уроки темы" (#drLessons).
   Текущий урок подсвечен, пройденные отмечены (Store('aicourse').t06.deep). Уроки не из READY ещё не готовы: без ссылки, с пометкой "скоро".
   Урок вызывает TopicNav.render(lang, deep) из своей texts() и после выдачи наклейки. */
(function(){
'use strict';
const LESSONS=['api','rag','mcp','local','auto'];
const READY=['api','rag','mcp','local','auto'];
const TITLES={
  ru:['Первый запрос через API','RAG: модель читает твои файлы','Инструменты и MCP','Локальные модели','Автоматизация: триггер, проверка, действие'],
  en:['The first request through the API','RAG: the model reads your files','Tools and MCP','Local models','Automation: trigger, check, action'],
  de:['Die erste Anfrage über die API','RAG: Das Modell liest deine Dateien','Werkzeuge und MCP','Lokale Modelle','Automatisierung: Auslöser, Prüfung, Aktion'],
  fr:["La première requête par l'API",'RAG : le modèle lit tes fichiers','Outils et MCP','Modèles locaux','Automatisation : déclencheur, contrôle, action'],
  es:['La primera petición por la API','RAG: el modelo lee tus archivos','Herramientas y MCP','Modelos locales','Automatización: disparador, comprobación, acción'],
  it:['La prima richiesta tramite API','RAG: il modello legge i tuoi file','Strumenti e MCP','Modelli locali','Automazione: innesco, controllo, azione'],
  pl:['Pierwsze zapytanie przez API','RAG: model czyta twoje pliki','Narzędzia i MCP','Modele lokalne','Automatyzacja: wyzwalacz, sprawdzenie, działanie']
};
const W={
  ru:{head:'Уроки темы 06', pos:'урок {i} из {n}', ok:'пройден', now:'ты здесь', soon:'скоро', menu:'Уроки темы 06', t1:'Тема 05: Под капотом'},
  en:{head:'Topic 06 lessons', pos:'lesson {i} of {n}', ok:'done', now:'you are here', soon:'soon', menu:'Topic 06 lessons', t1:'Topic 05: Under the hood'},
  de:{head:'Lektionen von Thema 06', pos:'Lektion {i} von {n}', ok:'erledigt', now:'du bist hier', soon:'bald', menu:'Lektionen von Thema 06', t1:'Thema 05: Unter der Haube'},
  fr:{head:'Leçons du thème 06', pos:'leçon {i} sur {n}', ok:'terminée', now:'tu es ici', soon:'bientôt', menu:'Leçons du thème 06', t1:'Thème 05 : Sous le capot'},
  es:{head:'Lecciones del tema 06', pos:'lección {i} de {n}', ok:'hecha', now:'estás aquí', soon:'pronto', menu:'Lecciones del tema 06', t1:'Tema 05: Bajo el capó'},
  it:{head:'Lezioni del tema 06', pos:'lezione {i} di {n}', ok:'fatta', now:'sei qui', soon:'presto', menu:'Lezioni del tema 06', t1:'Tema 05: Sotto il cofano'},
  pl:{head:'Lekcje tematu 06', pos:'lekcja {i} z {n}', ok:'zaliczona', now:'jesteś tutaj', soon:'wkrótce', menu:'Lekcje tematu 06', t1:'Temat 05: Pod maską'}
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num=i=>'0'+(i+1);
const cur=LESSONS.indexOf((location.pathname.match(/tools\/([a-z-]+)\/?/)||[])[1]);
const CUR=cur<0?0:cur;
const href=i=>i===CUR?'#top0':'../'+LESSONS[i]+'/';

const css=`
.pnav{margin:0 0 22px;max-width:720px}
.pnav .ph{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px;font:600 10px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.pnav .ph b{color:var(--green);font-weight:600}
.pnav .pl{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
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
  if(drL)drL.innerHTML=(CUR===0?'<a class="dbtn" href="../../inside/map/"><span class="n">05</span><span>'+esc(w.t1)+'</span></a>':'')
    +LESSONS.map((x,i)=>'<a class="dbtn'+(i===CUR?' cur':'')+(rd(i)?'':' so')+'" '+lnk(i)+'><span class="n">06-'+num(i)+'</span><span>'+esc(tt[i])+'</span>'+(ok(i)?'<span class="ok">'+esc(w.ok)+'</span>':!rd(i)?'<span class="ok">'+esc(w.soon)+'</span>':'')+'</a>').join('');
  if(top&&matchMedia('(max-width:760px)').matches){ const c=top.querySelector('a.cur'), pl=top.querySelector('.pl'); if(c&&pl)pl.scrollLeft=Math.max(0,c.offsetLeft-pl.offsetLeft-8); }
  if(drL)drL.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{ const x=document.getElementById('drClose'); if(x)x.click(); }));
}
window.TopicNav={render};
})();
