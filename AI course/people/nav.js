/* Тема 02 "ИИ и люди": переходы между уроками.
   Рисует ленту из пяти уроков в начале страницы (#pnavTop) и над кнопками в конце (#pnavEnd), а в меню блок "Уроки темы" (#drLessons).
   Текущий урок подсвечен, пройденные отмечены (Store('aicourse').t02.deep).
   Урок вызывает PeopleNav.render(lang, deep) из своей texts() и после выдачи наклейки. */
(function(){
'use strict';
const LESSONS=['history','usage','fears','useful','family'];
const TITLES={
  ru:['Семьдесят лет истории','Кто и как пользуется','Чего боятся и что правда','Польза в обычной жизни','ИИ в семье'],
  en:['Seventy years of history','Who uses AI and how','Fears and facts','Useful in everyday life','AI in the family'],
  de:['Siebzig Jahre Geschichte','Wer KI nutzt und wie','Ängste und Fakten','Nützlich im Alltag','KI in der Familie'],
  fr:["Soixante-dix ans d'histoire","Qui utilise l'IA et comment",'Peurs et vérités','Utile au quotidien',"L'IA en famille"],
  es:['Setenta años de historia','Quién usa la IA y cómo','Miedos y verdades','Útil en la vida diaria','La IA en familia'],
  it:["Settant'anni di storia","Chi usa l'IA e come",'Paure e verità','Utile nella vita di tutti i giorni',"L'IA in famiglia"],
  pl:['Siedemdziesiąt lat historii','Kto i jak korzysta z AI','Lęki i fakty','Pożytek na co dzień','AI w rodzinie']
};
const W={
  ru:{head:'Уроки темы 02', pos:'урок {i} из {n}', ok:'пройден', now:'ты здесь', menu:'Уроки темы 02', t1:'Тема 01: знакомство с ИИ'},
  en:{head:'Topic 02 lessons', pos:'lesson {i} of {n}', ok:'done', now:'you are here', menu:'Topic 02 lessons', t1:'Topic 01: meet AI'},
  de:{head:'Lektionen von Thema 02', pos:'Lektion {i} von {n}', ok:'erledigt', now:'du bist hier', menu:'Lektionen von Thema 02', t1:'Thema 01: KI kennenlernen'},
  fr:{head:'Leçons du thème 02', pos:'leçon {i} sur {n}', ok:'terminée', now:'tu es ici', menu:'Leçons du thème 02', t1:"Thème 01 : découvrir l'IA"},
  es:{head:'Lecciones del tema 02', pos:'lección {i} de {n}', ok:'hecha', now:'estás aquí', menu:'Lecciones del tema 02', t1:'Tema 01: conocer la IA'},
  it:{head:'Lezioni del tema 02', pos:'lezione {i} di {n}', ok:'fatta', now:'sei qui', menu:'Lezioni del tema 02', t1:"Tema 01: conoscere l'IA"},
  pl:{head:'Lekcje tematu 02', pos:'lekcja {i} z {n}', ok:'zaliczona', now:'jesteś tutaj', menu:'Lekcje tematu 02', t1:'Temat 01: poznaj AI'}
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num=i=>'0'+(i+1);
const cur=LESSONS.indexOf((location.pathname.match(/people\/([a-z-]+)\/?/)||[])[1]);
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
  const nx=CUR+1<LESSONS.length?CUR+1:-1;
  const card=i=>'<a href="'+href(i)+'" class="'+(i===CUR?'cur':'')+(ok(i)?' ok':'')+(i===nx?' nx':'')+'"'+(i===CUR?' aria-current="page"':'')+'>'
    +'<span class="n">'+num(i)+(i===CUR?'<i>'+esc(w.now)+'</i>':ok(i)?'<i>'+esc(w.ok)+'</i>':'')+'</span><span>'+esc(tt[i])+'</span></a>';
  const head='<div class="ph"><span>'+esc(w.head)+'</span><b>'+esc(w.pos.replace('{i}',CUR+1).replace('{n}',LESSONS.length))+'</b></div>';
  const list='<div class="pl">'+LESSONS.map((x,i)=>card(i)).join('')+'</div>';
  if(top)top.innerHTML=head+list;
  if(end)end.innerHTML=head+list;
  if(drH)drH.textContent=w.menu;
  if(drL)drL.innerHTML=(CUR===0?'<a class="dbtn" href="../../layer_01/"><span class="n">01</span><span>'+esc(w.t1)+'</span></a>':'')
    +LESSONS.map((x,i)=>'<a class="dbtn'+(i===CUR?' cur':'')+'" href="'+href(i)+'"><span class="n">02-'+num(i)+'</span><span>'+esc(tt[i])+'</span>'+(ok(i)?'<span class="ok">'+esc(w.ok)+'</span>':'')+'</a>').join('');
  if(top&&matchMedia('(max-width:760px)').matches){ const c=top.querySelector('a.cur'), pl=top.querySelector('.pl'); if(c&&pl)pl.scrollLeft=Math.max(0,c.offsetLeft-pl.offsetLeft-8); }
  if(drL)drL.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{ const x=document.getElementById('drClose'); if(x)x.click(); }));
}
window.PeopleNav={render};
})();
