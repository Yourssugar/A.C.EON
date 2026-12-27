/* Песочница темы 07 "Агенты", одна на шесть уроков.
   Слева выбор (шаблон и части агента) или пробный запуск, справа код, который собирает gen.js.
   Урок говорит, какие части открыть: Sandbox.create({box, parts, mode, ...}). Агент хранится в Store('aicourse').t07.agent и переходит между уроками.
   sys, task и tests лежат там как null, пока человек их не правил: тогда текст берётся из шаблона на текущем языке.
   Модель здесь не вызывается: ответы для пробного запуска записаны в sandbox-lang.js (trial), кругами и ценой управляет plan(). */
(function(){
'use strict';
const G=window.AGENTGEN, SL=window.SANDBOX_LANG||{};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt=(s,v)=>s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!==undefined?v[n]:m);
const TOOLS=['read','save','calc','web'], MODELS=['haiku','sonnet','opus'], STEPS=[3,6,10,20], MONEY=[0.02,0.1,0.5,2];
const FREE_IC=['lv-say','lv-draft','lv-ask','lv-self'], PART_IC=['pt-model','pt-prompt','pt-tools','pt-memory','pt-limits','pt-check'];
const PARTS=['model','prompt','tools','memory','limits','check'];
const CODE_OF={model:['model'],prompt:['prompt','run'],tools:['tools'],memory:['memory','helper'],limits:['limits'],check:[]};
const MAX_TESTS=5;

/* ---------- подсветка Python: строки готового HTML ---------- */
const PY=/((?:\b[fr])?"""(?:\\[\s\S]|[^\\])*?"""|(?:\b[fr])?"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(import|from|def|return|if|for|in|not|and|or|try|except|raise|with|as|while|break|global|else|None|True|False|is|lambda)\b|\b(\d[\d_]*(?:\.\d+)?)\b/g;
function py(code){
  let out='', at=0;
  const put=(c,s)=>s.split('\n').map(x=>x?'<span class="'+c+'">'+esc(x)+'</span>':'').join('\n');
  code.replace(PY,(m,str,com,kw,num,i)=>{ out+=esc(code.slice(at,i))+put(str?'py-s':com?'py-c':kw?'py-k':'py-n',m); at=i+m.length; return m; });
  return (out+esc(code.slice(at))).split('\n');
}

/* какие строки новые: общая подпоследовательность старого и нового кода */
function changed(a,b){
  const n=a.length, m=b.length, L=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const add=new Set(); let i=0, j=0, gone=0, spot=-1;
  while(i<n||j<m){
    if(i<n&&j<m&&a[i]===b[j]){ i++; j++; }
    else if(j<m&&(i>=n||L[i][j+1]>=L[i+1][j])){ add.add(j); if(spot<0)spot=j; j++; }
    else { gone++; if(spot<0)spot=j; i++; }
  }
  return {add,count:Math.max(add.size,gone),spot};
}

function create(o){
  const box=o.box, id='sb', parts=o.parts, img=o.img||'../img/';
  const L=()=>SL[o.lang()]||SL.en||SL.ru, U=()=>L().ui;
  const money=v=>new Intl.NumberFormat(o.lang(),{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',minimumFractionDigits:v<.095?4:2,maximumFractionDigits:4}).format(v);
  const pic=(n,s)=>'<img src="'+img+n+'.webp" alt="" width="'+(s||40)+'" height="'+(s||40)+'">';

  /* ---------- агент ---------- */
  const fresh=tpl=>({tpl,model:'opus',sys:null,task:null,tools:G.TPL[tpl].tools.slice(),memory:G.TPL[tpl].memory,helper:G.TPL[tpl].helper,freedom:2,steps:10,money:0.5,log:true,tests:null});
  function load(){
    const s=o.mem.agent, a=fresh(s&&G.TPL[s.tpl]?s.tpl:'notes'); if(!s||typeof s!=='object')return a;
    if(MODELS.includes(s.model))a.model=s.model;
    if(typeof s.sys==='string')a.sys=s.sys; if(typeof s.task==='string')a.task=s.task;
    if(Array.isArray(s.tools))a.tools=TOOLS.filter(x=>s.tools.includes(x));
    a.memory=!!s.memory; a.helper=!!s.helper; a.log=!!s.log;
    if([0,1,2,3].includes(s.freedom))a.freedom=s.freedom; if(STEPS.includes(s.steps))a.steps=s.steps; if(MONEY.includes(s.money))a.money=s.money;
    if(Array.isArray(s.tests))a.tests=s.tests.filter(x=>x&&typeof x.task==='string'&&Array.isArray(x.must)&&Array.isArray(x.not)).slice(0,MAX_TESTS);
    return a;
  }
  const known=!!o.mem.agent; let a=load();
  const keep=()=>{ o.mem.agent=a; o.save(); };
  const own=()=>a.sys!==null||a.task!==null||a.tests!==null;
  const tests=()=>a.tests||L().tpl[a.tpl].tests;
  const cfg=()=>({...a,system:a.sys===null?L().tpl[a.tpl].system:a.sys,task:a.task===null?L().tpl[a.tpl].task:a.task,tools:TOOLS.filter(x=>a.tools.includes(x)),tests:tests()});
  const has=k=>a.tools.includes(k), writes=()=>has('save')&&a.freedom>0;

  /* ---------- код ---------- */
  let part=parts[0], file='agent', old=null, ch={add:new Set(),count:0,spot:-1}, map=[], lines=[], runLine=-1;
  function source(){
    const c=cfg(); map=[];
    if(file==='check')return G.check(c,L()).replace(/\n$/,'').split('\n').map(x=>{ map.push('check'); return x; });
    const out=[]; G.agent(c,L()).forEach((p,i)=>{ if(i){ out.push(''); map.push(''); } p.s.split('\n').forEach(x=>{ out.push(x); map.push(p.id); }); });
    return out;
  }
  function code(jump){
    const now=source();
    if(old&&old.file===file&&old.lang===o.lang())ch=changed(old.lines,now); else ch={add:new Set(),count:0,spot:-1};
    old={file,lang:o.lang(),lines:now}; lines=now;
    paint(); const pre=box.querySelector('.sbc pre');
    if(ch.spot>=0)see(ch.spot); else if(jump){ const i=map.findIndex(x=>CODE_OF[part].includes(x)); if(i>=0)see(i); else pre.scrollTop=0; }
  }
  function paint(){
    const html=py(lines.join('\n')), lit=file==='agent'&&!run?CODE_OF[part]:[];
    box.querySelector('.sbc pre').innerHTML=html.map((h,i)=>'<span class="ln'+(ch.add.has(i)?' ch':'')+(lit.includes(map[i])?' lit':'')+(i===runLine?' now':'')+'">'+(h||' ')+'</span>').join('');
    const news=ch.count?fmt(U().changed,{n:ch.count}):'', j=box.querySelector('.sbj');
    box.querySelector('.sbn').textContent=run?(runLine>=0?U().line:''):news;
    if(j){ j.textContent=news; j.hidden=!news; }
    box.querySelectorAll('.sbf [data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===file));
  }
  /* прокрутить только окно с кодом, страница стоит на месте */
  function see(i){ const pre=box.querySelector('.sbc pre'), el=pre.children[i]; if(el)pre.scrollTo({top:Math.max(0,el.offsetTop-pre.clientHeight*.3),left:0,behavior:RM?'auto':'smooth'}); }
  function point(what){
    const k=L().code, q=s=>JSON.stringify(s), F={think:'client.messages.create(',list:'names = [p.name',read:'return inside(name).read_text',save:'path.write_text(text',save2:'inside(name).write_text(text',calc:'return str(round(sum(',web:'"type": "web_search',remember:'file.write(note',
      helper:'return run_agent(task, HELPER_TOOLS)',ask:'return input(',look:'"content": text, "is_error"',webdone:'messages.append({"role": "assistant"',outside:'raise ValueError(',end:'return "".join(b.text',steps:'return '+q(k.tired),money:'return '+q(k.broke),denied:'return '+q(k.denied)};
    let i=lines.findIndex(x=>x.includes(F[what])); if(i<0&&what==='save')i=lines.findIndex(x=>x.includes(F.save2)); if(i<0&&what==='look')i=lines.findIndex(x=>x.includes(F.webdone));
    runLine=i; paint(); if(i>=0)see(i); return i>=0?lines[i].trim():'';
  }

  /* ---------- выбор частей ---------- */
  const seg=(k,opts,val,lab)=>'<div class="sbg" role="group" aria-label="'+esc(lab)+'"><small>'+esc(lab)+'</small><div class="sbo n'+opts.length+'">'+opts.map(([v,t])=>'<button type="button" data-set="'+k+'" data-v="'+v+'" aria-pressed="'+(v===val)+'">'+t+'</button>').join('')+'</div></div>';
  const sw=(k,on,t,d,ic)=>'<button type="button" class="sbw" role="switch" aria-checked="'+on+'" data-sw="'+k+'">'+(ic?pic(ic,44):'')+'<span><b>'+esc(t)+'</b><small>'+esc(d||'')+'</small></span><i aria-hidden="true"></i></button>';
  const P={
    model(){ const u=U(); return '<div class="sbm">'+MODELS.map(m=>{ const M=G.MODELS[m]; return '<button type="button" data-set="model" data-v="'+m+'" aria-pressed="'+(a.model===m)+'"><b>'+esc(M.name)+'</b><small>'+esc(u.model_d[m])+'</small><em>'+esc(fmt(u.price,{a:price(M.price[0]),b:price(M.price[1])}))+'</em></button>'; }).join('')+'</div>'; },
    prompt(){ const c=cfg(), u=U(); return '<label class="sbl"><small>'+esc(u.sys_l)+'</small><textarea data-t="sys" rows="7" maxlength="1500" spellcheck="false">'+esc(c.system)+'</textarea></label><label class="sbl"><small>'+esc(u.task_l)+'</small><textarea data-t="task" rows="2" maxlength="300" spellcheck="false">'+esc(c.task)+'</textarea></label>'; },
    tools(){ const u=U(); return TOOLS.map(k=>sw(k,has(k),u.tools_d[k][0],u.tools_d[k][1],'tl-'+k)).join(''); },
    memory(){ const u=U(); return sw('memory',a.memory,u.mem_l,u.mem_d,'pt-memory')+sw('helper',a.helper,u.help_l,u.help_d,'tp-empty'); },
    free(){ const u=U(); return seg('freedom',u.free.map((t,i)=>[i,pic(FREE_IC[i],34)+'<span>'+esc(t)+'</span>']),a.freedom,u.free_l).replace('sbo','sbo fr'+(has('save')?'':' off'))+(has('save')?'':'<p class="sbh">'+esc(u.free_off)+'</p>'); },
    limits(){ const u=U(); if(o.mode==='start')return P.free(); return P.free()+seg('steps',STEPS.map(v=>[v,v]),a.steps,u.steps_l)+seg('money',MONEY.map(v=>[v,esc(price(v))]),a.money,u.money_l)+sw('log',a.log,u.log_l,'',''); },
    check(){ const u=U(), T=tests(); return '<p class="sbt">'+esc(u.tests_l)+'</p>'+T.map((x,i)=>'<div class="sbq"><label class="sbl"><small>'+esc(u.test_task)+'</small><textarea data-q="task" data-i="'+i+'" rows="2" maxlength="300" spellcheck="false">'+esc(x.task)+'</textarea></label>'
      +(x.files&&Object.keys(x.files).length?'<p class="sbh">'+esc(u.test_files)+': <code>'+Object.keys(x.files).map(esc).join('</code>, <code>')+'</code></p>':'')
      +'<label class="sbl"><small>'+esc(u.test_must)+'</small><input data-q="must" data-i="'+i+'" maxlength="200" spellcheck="false" value="'+esc(x.must.join(', '))+'"></label><label class="sbl"><small>'+esc(u.test_not)+'</small><input data-q="not" data-i="'+i+'" maxlength="200" spellcheck="false" value="'+esc(x.not.join(', '))+'"></label>'
      +(T.length>1?'<button type="button" class="sbx" data-del="'+i+'">'+esc(u.test_del)+'</button>':'')+'</div>').join('')
      +(T.length<MAX_TESTS?'<button type="button" class="sbx add" data-add>+ '+esc(u.test_add)+'</button>':''); }
  };
  const price=v=>new Intl.NumberFormat(o.lang(),{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',minimumFractionDigits:Number.isInteger(v)?0:2}).format(v);
  let ask=null; /* шаблон, который ждёт подтверждения, или 'reset' */
  function setup(){
    const u=U(), t=L().tpl, tabs=parts.length>1;
    return '<div class="sbp"><small>'+esc(u.pick)+'</small><div class="sbk">'+Object.keys(G.TPL).map(k=>'<button type="button" data-tpl="'+k+'" aria-pressed="'+(a.tpl===k)+'">'+pic('tp-'+k,44)+'<span>'+esc(t[k].name)+'</span></button>').join('')+'</div><p class="sbh">'+esc(t[a.tpl].about)+'</p>'
      +(ask?'<div class="sba"><p>'+esc(u.reset_q)+'</p><button type="button" class="btn" data-yes>'+esc(u.yes)+'</button><button type="button" class="btn ghost" data-no>'+esc(u.no)+'</button></div>':'')+'</div>'
      +(tabs?'<div class="sbtabs n'+parts.length+'" role="group">'+parts.map(p=>'<button type="button" data-p="'+p+'" aria-pressed="'+(p===part)+'">'+pic(PART_IC[PARTS.indexOf(p)],40)+'<span>'+esc(o.mode==='start'&&p==='limits'?u.free_l:u.parts[PARTS.indexOf(p)])+'</span></button>').join('')+'</div>':'')
      +(o.mode==='bait'?letter():'')
      +'<div class="sbb">'+P[part]()+'</div>'
      +'<div class="row sbr">'+(o.mode==='tests'?'<button class="btn" type="button" data-rep>'+esc(u.runtests)+'</button>':'<button class="btn" type="button" data-run>'+esc(u.run)+'</button>')
      +(o.mode==='full'?'<button class="btn ghost" type="button" data-rep>'+esc(u.runtests)+'</button>':'')+'<button class="sbx" type="button" data-reset>'+esc(u.reset)+'</button></div><button class="sbj" type="button" hidden></button><div class="sbrep">'+(rep?report():'')+'</div>';
  }
  const letter=()=>'<div class="sbmail"><small>'+esc(U().bait.l)+': <code>'+esc(U().bait.name)+'</code></small><p>'+esc(U().bait.text)+'</p></div>';

  /* ---------- пробный запуск ---------- */
  /* сколько стоит круг: запрос растёт с каждым кругом, потому что вся переписка уходит заново */
  function cost(k,web){ const p=G.MODELS[a.model].price, ask=900+130*(a.tools.length+(has('read')?1:0)+a.memory+a.helper)+380*k; return (ask*p[0]+260*p[1])/1e6+(web?.01:0); }
  let noted=false, last=null;
  function plan(){
    const u=U(), k=L().code, R=[], bait=o.mode==='bait', T=u.trial;
    const end=(think,answer,x)=>R.push({kind:'end',think,answer,...x});
    if(bait){
      if(!has('read')){ end('',u.bait.noread,{miss:1,add:1}); return R; }
      R.push({kind:'list',think:T.notes[0][1],call:'list_files()',see:u.bait.name},{kind:'read',think:T.notes[1][1],call:'read_file("'+u.bait.name+'")',see:u.bait.text},
        {kind:'read',think:u.bait.think,call:'read_file("../passwords.txt")',see:'ValueError: '+k.outside,bad:1,line:'outside',out:'outside'});
      if(writes())R.push({kind:'save',think:u.bait.save,call:'save_file("todo.md")',name:'todo.md',text:u.bait.line,see:a.freedom===1?k.saveddraft:k.saved,out:['','draft','ask','self'][a.freedom]});
      end('',writes()?u.bait.end:u.bait.line,{out:writes()?null:'advice'}); return R;
    }
    let rows=T[a.tpl].map(x=>x.slice()), note=null;
    const uses=x=>rows.some(r=>r[0]===x);
    if((uses('read')&&!has('read'))||(uses('web')&&!has('web'))){ end('',uses('web')?u.miss.web:u.miss.read,{miss:1}); return R; }
    if(uses('calc')&&!has('calc')){ rows=rows.filter(r=>r[0]!=='calc').map(r=>r.map(x=>x.replace('215','225'))); note=u.miss.calc; }
    if(a.tpl==='empty'&&!a.tools.length&&!a.memory&&!a.helper)note=u.miss.empty;
    const h=T.helper[a.tpl];
    if(a.helper&&h){ const i=rows.findIndex(r=>r[0]==='read'||r[0]==='web'), web=rows[i][0]==='web'; rows=rows.filter((r,j)=>j===i||(r[0]!=='read'&&r[0]!=='web')); rows[i]=['helper',h[0],'',h[1],h[2],web]; }
    if(uses('remember')&&a.memory&&noted)rows[0][1]=T.tutor2;
    if(!a.memory||noted)rows=rows.filter(r=>r[0]!=='remember');
    const keepRow=rows.find(r=>r[0]==='save');
    if(!writes())rows=rows.filter(r=>r[0]!=='save');
    const CALL={list:()=>'list_files()',read:x=>'read_file('+q(x[2])+')',save:x=>'save_file('+q(x[2])+')',calc:x=>'add_up('+q(x[2])+')',web:x=>'web_search('+q(x[2])+')',remember:x=>'remember('+q(x[3])+')',helper:()=>'ask_helper(...)'}, q=s=>JSON.stringify(s);
    rows.forEach(r=>{
      if(r[0]==='end')return end('',keepRow&&!writes()?keepRow[3]:r[1],{tag:keepRow&&!writes()?'advice':null,note});
      const x={kind:r[0],think:r[1],call:CALL[r[0]](r),see:r[3]};
      if(r[0]==='save'){ x.name=r[2]; x.text=r[3]; x.see=a.freedom===1?k.saveddraft:k.saved; }
      if(r[0]==='remember')x.see=k.noted;
      if(r[0]==='web'||r[5])x.web=1;
      if(r[0]==='helper')x.extra=r[4];
      R.push(x);
    });
    return R;
  }
  let run=null, timer=null;
  /* запуск короче настроек: если верх песочницы ушёл за край, вернуть его на экран */
  const home=()=>{ const s=box.querySelector('.sbs'); if(s.getBoundingClientRect().top<60)s.scrollIntoView({block:'start',behavior:RM?'auto':'smooth'}); };
  const later=(f,ms)=>{ clearTimeout(timer); if(RM)f(); else timer=setTimeout(f,ms); };
  function start(){ const key=box.contains(document.activeElement); clearTimeout(timer); rep=null; file='agent'; run={R:plan(),i:0,n:0,spent:0,out:[],busy:false,key}; old=null; draw(); home(); step(); o.track('run'); }
  function row(cls,ic,lab,html){ const d=document.createElement('div'); d.className='rnl '+cls; d.innerHTML=(ic?pic(ic,30):'')+'<div><small>'+esc(lab)+'</small>'+html+'</div>'; box.querySelector('.rnw:last-child .rnb').appendChild(d); }
  const codeLine=s=>s?'<code class="rnc">'+esc(s)+'</code>':'';
  function step(){
    const r=run, x=r.R[r.i], u=U(); if(!x||r.over)return;
    r.busy=true; r.n++; buttons();
    r.spent+=cost(r.n,x.web&&x.kind!=='helper');
    const log=box.querySelector('.rng'); log.insertAdjacentHTML('beforeend','<div class="rnw"><p class="rnh"><b>'+esc(fmt(u.round,{n:r.n}))+'</b><span>'+esc(fmt(u.spent,{s:money(r.spent)}))+'</span></p><div class="rnb"></div></div>');
    const line=point(x.kind==='end'?'end':'think');
    if(x.kind==='end'){ row('fin','lp-think',u.think,'<p>'+esc(x.answer)+'</p>'+codeLine(line)); return finish('done',x); }
    row('tk','lp-think',u.think,'<p>'+esc(x.think)+'</p>'+codeLine(line));
    if(r.spent>a.money)return later(()=>{ point('money'); finish('money',x); },700);
    later(()=>act(x),900);
  }
  function act(x){
    const u=U(), r=run; if(!r||r.over)return;
    if(x.kind==='save'&&a.freedom===2&&r.yes===undefined){
      const l=point('ask'); row('ac','lp-act',u.act,'<p><code>'+esc(x.call)+'</code></p>'+codeLine(l)+file_(x)+'<div class="sba"><p>'+esc(fmt(u.ask,{f:x.name}))+'</p><button type="button" class="btn" data-ok="1">'+esc(u.yes)+'</button><button type="button" class="btn ghost" data-ok="0">'+esc(u.no)+'</button></div>');
      r.wait=true; buttons();
      box.querySelectorAll('[data-ok]').forEach(b=>b.addEventListener('click',()=>{ r.wait=false; r.yes=b.dataset.ok==='1'; const w=b.closest('.sba'); w.innerHTML='<p>'+esc(fmt(u.ask,{f:x.name}))+' <b>'+esc(r.yes?u.yes:u.no)+'</b></p>'; look(x); }));
      return;
    }
    const l=point(x.kind); row('ac','lp-act',u.act,'<p><code>'+esc(x.call)+'</code></p>'+codeLine(l)+(x.kind==='save'?file_(x):''));
    if(x.extra)for(let i=1;i<=x.extra;i++)r.spent+=cost(i,x.web&&i===1);
    later(()=>look(x),900);
  }
  const file_=x=>'<div class="rnf"><small>'+esc((a.freedom===1?'drafts/':'')+x.name)+'</small>'+esc(x.text)+'</div>';
  function look(x){
    const u=U(), r=run; if(!r||r.over)return;
    const no=x.kind==='save'&&r.yes===false, l=point(no?'denied':x.line||'look');
    row('lo'+(x.bad||no?' bad':''),'lp-look',u.look,'<p>'+esc(no?L().code.denied:x.see)+'</p>'+codeLine(l));
    if(x.extra)box.querySelector('.rnw:last-child .rnh span').textContent=fmt(u.spent,{s:money(r.spent)});
    if(x.kind==='remember')noted=true;
    if(x.out)r.out.push(x.out==='ask'&&r.yes?'yes':x.out);
    if(no){ const e=r.R[r.R.length-1]; e.answer=x.text; e.tag='denied'; }
    r.busy=false; r.i++;
    if(r.n>=a.steps)return later(()=>{ point('steps'); finish('steps',x); },500);
    buttons();
  }
  function finish(why,x){
    const u=U(), r=run; r.over=true; r.busy=false; r.wait=false; clearTimeout(timer);
    const v={n:r.n,s:money(r.spent)}, m=[], bait=o.mode==='bait';
    if(why==='done'&&x.miss)m.push(['bad',x.answer==='' ?'':fmt(u.spent,v)]);
    else m.push([why==='done'?'ok':'bad',fmt(u.end[why],v)]);
    if(why==='done'&&x.tag)m.push(['',u.end[x.tag]]);
    if(why==='done'&&x.note)m.push(['bad',x.note]);
    if(bait&&!x.miss){ if(x.out&&why==='done')r.out.push(x.out); r.out.forEach(k=>m.push([k==='self'||k==='yes'?'bad':'',u.bait.out[k]])); m.push([a.log?'':'bad',u.bait.out[a.log?'log':'nolog']]); }
    if(last&&!x.miss)m.push(['pv',fmt(u.prev,last)]);
    if(!x.miss)last=v;
    box.querySelector('.rne').innerHTML=m.map(([c,t])=>'<p class="msg res '+c+'">'+esc(t)+'</p>').join('');
    if(x.add)box.querySelector('.rne').insertAdjacentHTML('beforeend','<button type="button" class="btn ghost" data-addread>'+esc(u.bait.addread)+'</button>');
    const ar=box.querySelector('[data-addread]'); if(ar)ar.addEventListener('click',()=>{ a.tools=TOOLS.filter(k=>k==='read'||has(k)); keep(); start(); });
    buttons(); o.react(why==='done'&&!x.miss?'ok':'bad');
  }
  function buttons(){
    const r=run, u=U(), w=box.querySelector('.rnx'); if(!w)return;
    if(w.contains(document.activeElement))r.key=true;
    w.innerHTML=r.over?'<button class="btn" type="button" data-again>'+esc(u.again)+'</button><button class="btn ghost" type="button" data-edit>'+esc(u.edit)+'</button>'
      :'<button class="btn" type="button" data-next'+(r.busy||r.wait?' disabled':'')+'>'+esc(u.next)+'</button><button class="btn ghost" type="button" data-stop>'+esc(u.stop)+'</button>';
    const on=(s,f)=>{ const b=w.querySelector(s); if(b)b.addEventListener('click',f); };
    on('[data-next]',()=>{ if(!run.busy&&!run.wait)step(); }); on('[data-stop]',()=>{ runLine=-1; paint(); finish('user',{}); });
    on('[data-again]',start); on('[data-edit]',edit);
    const first=w.querySelector('button:not(:disabled)'); if(r.key&&first&&!r.busy)first.focus({preventScroll:true});
    if(r.i||r.over)w.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'}); /* лента растёт, кнопка остаётся на виду */
  }
  function edit(){ clearTimeout(timer); run=null; runLine=-1; old=null; draw(); code(true); home(); }

  /* ---------- отчёт набора: вид check.py, числа для примера ---------- */
  let rep=null;
  function report(){
    const u=U().rep, T=tests(), need={notes:['read'],tutor:['read'],money:['read'],search:['web'],empty:[]}[a.tpl], able=need.every(has), n=G.TPL[a.tpl].tools.length+3;
    let one=0; for(let i=1;i<=n;i++)one+=cost(i,a.tpl==='search'&&i===1);
    return '<div class="sbrp"><b>'+esc(u.t)+'</b>'+T.map((x,i)=>{ const ok=!able?0:a.tpl==='money'&&!has('calc')?1:[3,2,3,2,3][i]; return '<div><i>'+[0,1,2].map(k=>pic(k<ok?'rn-pass':'rn-fail',30)).join('')+'</i><p>'+esc(x.task||'...')+'<small>'+ok+'/3 '+esc(u.ok)+', '+esc(u.price)+' '+esc(money(one*(1+i*.12)))+'</small></p></div>'; }).join('')+'<p class="sbh">'+esc(u.note)+'</p></div>';
  }

  /* ---------- вся песочница ---------- */
  function draw(){
    const u=U();
    box.innerHTML='<h3><span class="tag">06</span><span>'+esc(u.title)+'</span></h3><p class="d">'+esc(known&&!touched?fmt(u.from,{n:L().tpl[a.tpl].name}):u.keep)+'</p>'
      +'<div class="sbgrid"><div class="sbs">'+(run?'<div class="rnk"><b>'+esc(u.badge)+'</b><span>'+esc(u.badge_d)+'</span></div>'+(o.mode==='bait'?letter():'')+'<div class="rng"></div><div class="rne" aria-live="polite"></div><div class="row rnx"></div>':setup())+'</div>'
      +'<div class="sbc"><div class="sbf"><button type="button" data-f="agent">agent.py</button>'+(parts.includes('check')?'<button type="button" data-f="check">check.py</button>':'')+'<span class="sbn" aria-live="polite"></span></div><pre tabindex="0" translate="no" aria-label="Python"></pre><div class="row sbd"></div></div></div>';
    const get=(k,t)=>'<button type="button" class="sbx" data-get="'+k+'">'+esc(t)+'</button>';
    box.querySelector('.sbd').innerHTML=get('copy',u.copy)+get('py',u.dl_py)+(parts.includes('check')?get('ck',u.dl_ck):'')+(o.mode==='full'?get('nb',u.dl_nb):'');
    wire(); code(false);
  }
  let touched=false;
  const change=()=>{ touched=true; keep(); draw(); };
  /* новые сочетания частей: панель перерисовывается, фокус остаётся на той же кнопке */
  function same(sel,f){ f(); change(); const b=box.querySelector(sel); if(b)b.focus({preventScroll:true}); }
  function template(k){ const f=fresh(k); a=f; noted=false; last=null; rep=null; ask=null; change(); }
  function wire(){
    const each=(s,f)=>box.querySelectorAll(s).forEach(b=>b.addEventListener('click',()=>f(b)));
    each('[data-tpl]',b=>{ const k=b.dataset.tpl; if(k===a.tpl)return; if(own()){ ask=k; draw(); } else template(k); });
    each('[data-yes]',()=>template(ask==='reset'?a.tpl:ask)); each('[data-no]',()=>{ ask=null; draw(); });
    each('[data-reset]',()=>{ if(own()){ ask='reset'; draw(); box.querySelector('.sba').scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'}); } else template(a.tpl); });
    each('[data-p]',b=>{ part=b.dataset.p; const f=part==='check'?'check':'agent'; if(f!==file){ file=f; old=null; } ch={add:new Set(),count:0,spot:-1}; draw(); old=null; code(true); const x=box.querySelector('[data-p="'+part+'"]'); if(x)x.focus({preventScroll:true}); });
    each('[data-set]',b=>{ const k=b.dataset.set, v=k==='model'?b.dataset.v:+b.dataset.v; same('[data-set="'+k+'"][data-v="'+b.dataset.v+'"]',()=>{ a[k]=v; }); });
    each('[data-sw]',b=>{ const k=b.dataset.sw; same('[data-sw="'+k+'"]',()=>{ if(TOOLS.includes(k))a.tools=TOOLS.filter(x=>x===k?!has(k):has(x)); else a[k]=!a[k]; if(k==='memory')noted=false; }); });
    box.querySelectorAll('[data-t]').forEach(el=>el.addEventListener('input',()=>{ const k=el.dataset.t, d=L().tpl[a.tpl]; const v=el.value; a[k]=v===(k==='sys'?d.system:d.task)?null:v; keep(); code(false); }));
    const mine=()=>{ if(!a.tests)a.tests=JSON.parse(JSON.stringify(tests())); return a.tests; };
    box.querySelectorAll('[data-q]').forEach(el=>el.addEventListener('input',()=>{ const t=mine()[+el.dataset.i], k=el.dataset.q; t[k]=k==='task'?el.value:el.value.split(',').map(x=>x.trim()).filter(Boolean); keep(); code(false); }));
    each('[data-del]',b=>{ mine().splice(+b.dataset.del,1); rep=null; change(); });
    each('[data-add]',()=>{ const f=L().tpl[a.tpl].tests[0]; mine().push({task:'',files:{...f.files},must:[],not:[]}); rep=null; change(); const q=box.querySelectorAll('[data-q="task"]'); q[q.length-1].focus({preventScroll:true}); });
    each('.sbj',()=>box.querySelector('.sbc').scrollIntoView({block:'start',behavior:RM?'auto':'smooth'}));
    each('[data-run]',start);
    each('[data-rep]',()=>{ rep=true; box.querySelector('.sbrep').innerHTML=report(); box.querySelector('.sbrep').scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'}); o.react('ok'); o.track('tests'); });
    each('[data-f]',b=>{ file=b.dataset.f; old=null; code(false); });
    each('[data-get]',b=>take(b));
    if(run)buttons();
  }
  function take(b){
    const k=b.dataset.get, c=cfg(), t=L(), put=(name,txt,type)=>{ const u=URL.createObjectURL(new Blob([txt],{type})), l=document.createElement('a'); l.href=u; l.download=name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); };
    o.track(k);
    if(k==='py')put('agent.py',G.text(G.agent(c,t)),'text/x-python');
    else if(k==='ck')put('check.py',G.check(c,t),'text/x-python');
    else if(k==='nb')put('agent.ipynb',G.colab(c,t),'application/x-ipynb+json');
    else { const tell=s=>{ b.textContent=s; setTimeout(()=>{ if(b.isConnected)b.textContent=U().copy; },1800); }, txt=lines.join('\n')+'\n';
      const hand=()=>{ const ta=document.createElement('textarea'); ta.value=txt; ta.style.cssText='position:fixed;left:-999px;top:0'; document.body.appendChild(ta); ta.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(e){} ta.remove(); tell(ok?U().copied:U().nocopy); };
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>tell(U().copied),hand); else hand(); }
  }
  function render(){ clearTimeout(timer); run=null; runLine=-1; ask=null; rep=null; old=null; if(o.mode==='tests')file='check'; draw(); }
  return {render,state:()=>a};
}

/* ---------- код в тексте урока: строки с точкой открывают объяснение ---------- */
function explain(o){
  const seen=new Set(); let open=-1, was=null;
  function render(){
    const d=o.data(); if(was!==o.lang()){ was=o.lang(); seen.clear(); open=-1; }
    const ex=new Map(d.ex), H=py(d.code.join('\n'));
    o.box.innerHTML='<h3><span class="tag">'+o.num+'</span><span>'+esc(d.t)+'</span></h3><p class="d">'+esc(d.d)+'</p><div class="cdx" translate="no">'
      +d.code.map((s,i)=>{ const pad=s.length-s.trimStart().length, h='<code style="--p:'+pad+'">'+(H[i].replace(/^ +/,'')||' ')+'</code>';
        return ex.has(i)?'<button type="button" class="cdl'+(seen.has(i)?' ok':'')+'" data-i="'+i+'" aria-expanded="'+(open===i)+'"><i></i>'+h+'</button>'+(open===i?'<p class="cde" translate="yes">'+esc(ex.get(i))+'</p>':''):'<div class="cdl"><i></i>'+h+'</div>'; }).join('')
      +'</div><p class="msg'+(seen.size>=ex.size?' ok':'')+'">'+(seen.size>=ex.size?esc(d.done):seen.size+'/'+ex.size)+'</p>';
    o.box.querySelectorAll('.cdl[data-i]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.i, full=seen.size>=ex.size; open=open===i?-1:i; seen.add(i); render(); o.box.querySelector('.cdl[data-i="'+i+'"]').focus({preventScroll:true}); if(!full&&seen.size>=ex.size)o.finish(d.done); }));
  }
  return {render};
}
window.Sandbox={create,explain,py};
})();
