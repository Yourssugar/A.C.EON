/* Сборка agent.py и check.py из выбора в песочнице. Строки на языке страницы приходят в t. */
(function(root){
const MODELS={
  haiku:{id:'claude-haiku-5-5',name:'Claude Haiku 5.5',price:[0.10,0.50]},
  sonnet:{id:'claude-sonnet-5-6',name:'Claude Sonnet 5.6',price:[2,10]},
  opus:{id:'claude-opus-5-6',name:'Claude Opus 5.6',price:[4,20]}
};
const TPL={
  notes:{tools:['read','save'],memory:false,helper:false},
  tutor:{tools:['read','save'],memory:true,helper:false},
  money:{tools:['read','calc','save'],memory:false,helper:false},
  search:{tools:['web','save'],memory:false,helper:false},
  empty:{tools:[],memory:false,helper:false}
};
const start=(tpl,t)=>({tpl,model:'opus',system:t.tpl[tpl].system,task:t.tpl[tpl].task,tools:TPL[tpl].tools.slice(),
  memory:TPL[tpl].memory,helper:TPL[tpl].helper,freedom:2,steps:10,money:0.5,log:true,tests:t.tpl[tpl].tests.map(x=>({...x}))});
const str=s=>JSON.stringify(String(s));
const num=v=>v.toFixed(2);
const block=s=>'"""'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\r/g,'')+'"""';

function agent(c,t){
  const has=k=>c.tools.includes(k), L=[], k=t.code, m=MODELS[c.model];
  const save=has('save')&&c.freedom>0, files=has('read')||save, own=files||has('calc')||c.memory||c.helper;
  const part=(id,...lines)=>{L.push({id,s:lines.join('\n')})};
  part('head','# '+k.head+' "'+t.tpl[c.tpl].name+'"','# '+k.install,
    ...(files?['from pathlib import Path']:[]),...(c.memory&&!files?['from pathlib import Path']:[]),'import anthropic');
  part('model','# 1. '+k.p_model,'MODEL = '+str(m.id),'PRICE_IN, PRICE_OUT = '+num(m.price[0])+', '+num(m.price[1])+'  # '+k.price);
  part('prompt','# 2. '+k.p_prompt,'SYSTEM = '+block(c.system));

  const F=['# 3. '+k.p_tools];
  if(files){
    F.push('FOLDER = Path("folder").resolve()','FOLDER.mkdir(exist_ok=True)','',
    'def inside(name):','    path = (FOLDER / name).resolve()','    if not path.is_relative_to(FOLDER):',
    '        raise ValueError('+str(k.outside)+')','    return path');
  }
  if(has('read'))F.push('','def list_files():','    names = [p.name for p in FOLDER.iterdir() if p.is_file()]','    return "\\n".join(names) or '+str(k.nofiles),
    '','def read_file(name):','    return inside(name).read_text(encoding="utf-8")');
  if(save&&c.freedom===1)F.push('','def save_file(name, text):  # '+k.draftnote,'    path = inside("drafts/" + name)','    path.parent.mkdir(parents=True, exist_ok=True)','    path.write_text(text, encoding="utf-8")','    return '+str(k.saveddraft));
  else if(save)F.push('','def save_file(name, text):','    inside(name).write_text(text, encoding="utf-8")','    return '+str(k.saved));
  if(has('calc'))F.push('','def add_up(numbers):','    return str(round(sum(float(n) for n in numbers.split()), 2))');
  if(own)F.push('','def tool(name, about, /, **fields):','    props = {f: {"type": "string", "description": d} for f, d in fields.items()}',
    '    return {"name": name, "description": about, "input_schema":','            {"type": "object", "properties": props, "required": list(fields)}}');
  F.push('');
  const T=[],R=[];
  if(has('read')){T.push('    tool("list_files", '+str(k.d_list)+'),','    tool("read_file", '+str(k.d_read)+', name='+str(k.f_name)+'),');R.push('list_files','read_file')}
  if(save){T.push('    tool("save_file", '+str(k.d_save)+', name='+str(k.f_name)+', text='+str(k.f_text)+'),');R.push('save_file')}
  if(has('calc')){T.push('    tool("add_up", '+str(k.d_calc)+', numbers='+str(k.f_numbers)+'),');R.push('add_up')}
  if(has('web'))T.push('    {"type": "web_search_20260318", "name": "web_search",','     "allowed_callers": ["direct"], "max_uses": 5},  # '+k.webnote);
  if(T.length)F.push('TOOLS = [',...T,']');else F.push('TOOLS = []  # '+k.notools);
  F.push('RUN = {'+R.map(n=>'"'+n+'": '+n).join(', ')+'}');
  part('tools',...F);

  if(c.memory)part('memory','# 4. '+k.p_memory,'MEMORY = Path("memory.txt")','','def read_memory():','    if not MEMORY.exists():','        return ""',
    '    return '+str('\n\n'+k.memhead+'\n')+' + MEMORY.read_text(encoding="utf-8")','',
    'def remember(note):','    with MEMORY.open("a", encoding="utf-8") as file:','        file.write(note + "\\n")','    return '+str(k.noted),'',
    'TOOLS.append(tool("remember", '+str(k.d_mem)+', note='+str(k.f_note)+'))','RUN["remember"] = remember');

  const G=['# 5. '+k.p_limits,'MAX_STEPS = '+c.steps+'  # '+k.stepsnote,'MAX_MONEY = '+num(c.money)+'  # '+k.moneynote,'spent = 0'];
  const ask=c.freedom===2&&save;
  if(ask)G.push('ASK_FIRST = {"save_file"}  # '+k.asknote,'','def allowed(name, args):','    print('+str('  '+k.wants)+', name, args)','    return input('+str('  '+k.askq+' ')+') == '+str(k.yes));
  if(c.log)G.push('','def log(*words):','    line = " ".join(str(word) for word in words)','    print(line)','    with open("log.txt", "a", encoding="utf-8") as file:','        file.write(line + "\\n")');
  const say=c.log?'log':'print';
  if(own){G.push('','def run_tool(name, args):','    '+say+'('+str('  '+k.doing)+', name, args)');
    if(ask)G.push('    if name in ASK_FIRST and not allowed(name, args):','        return '+str(k.denied)+', True');
    G.push('    try:','        return RUN[name](**args), False','    except Exception as error:','        return f"{type(error).__name__}: {error}", True')}
  part('limits',...G);

  const sys=c.memory?'system = SYSTEM + read_memory()':null, hp=c.helper;
  const A=['# 6. '+k.p_loop,'def run_agent(task'+(hp?', tools=TOOLS':'')+'):','    global spent','    client = anthropic.Anthropic()'];
  if(sys)A.push('    '+sys);
  A.push('    messages = [{"role": "user", "content": task}]','    for step in range(1, MAX_STEPS + 1):','        answer = client.messages.create(',
    '            model=MODEL, max_tokens=16000, system='+(sys?'system':'SYSTEM')+','+' tools='+(hp?'tools':'TOOLS')+',','            output_config={"effort": "medium"}, messages=messages)',
    '        spent += (answer.usage.input_tokens * PRICE_IN','                  + answer.usage.output_tokens * PRICE_OUT) / 1_000_000');
  if(has('web'))A.push('        if answer.usage.server_tool_use:','            spent += answer.usage.server_tool_use.web_search_requests * 0.01');
  A.push('        '+say+'(f"'+k.round.replace('{n}','{step}').replace('{s}','${spent:.4f}')+'")','',
    '        if answer.stop_reason == "end_turn":','            return "".join(b.text for b in answer.content if b.type == "text")');
  if(own||has('web')){
    A.push('        if answer.stop_reason not in ('+(has('web')?'"tool_use", "pause_turn"':'"tool_use",')+'):','            return '+str(k.early+' ')+' + answer.stop_reason',
      '        if spent > MAX_MONEY:','            return '+str(k.broke),'','        messages.append({"role": "assistant", "content": answer.content})');
    if(own){A.push('        results = []','        for call in answer.content:','            if call.type == "tool_use":','                text, failed = run_tool(call.name, call.input)',
      '                results.append({"type": "tool_result", "tool_use_id": call.id,','                                "content": text, "is_error": failed})');
      A.push('        if results:','            messages.append({"role": "user", "content": results})')}
    A.push('    return '+str(k.tired));
  }else A.push('        return '+str(k.early+' ')+' + answer.stop_reason');
  part('loop',...A);
  if(hp){
    part('helper','# 7. '+k.p_helper,'HELPER_TOOLS = [t for t in TOOLS if t["name"] not in ("save_file", "remember")]','','def ask_helper(task):  # '+k.helpnote,'    return run_agent(task, HELPER_TOOLS)','',
     'TOOLS.append(tool("ask_helper", '+str(k.d_help)+',','                  task='+str(k.f_task)+'))','RUN["ask_helper"] = ask_helper');
  }
  part('run','if __name__ == "__main__":','    print(run_agent('+str(c.task)+'))');
  return L;
}

function check(c,t){
  const k=t.code, save=c.tools.includes('save')&&c.freedom>0, files=c.tools.includes('read')||save, ask=save&&c.freedom===2;
  const q=a=>'['+a.map(str).join(', ')+']';
  const L=['# '+k.c_head,'import tempfile','from pathlib import Path','import agent','','TRIES = 3  # '+k.c_tries,'TASKS = ['];
  for(const x of c.tests)L.push('    {"task": '+str(x.task)+',','     "files": {'+(files?Object.entries(x.files||{}).map(([n,v])=>str(n)+': '+str(v)).join(', '):'')+'},','     "must": '+q(x.must)+', "must_not": '+q(x.not)+'},');
  L.push(']','');
  if(ask)L.push('agent.allowed = lambda name, args: True  # '+k.c_yes);
  L.push('for test in TASKS:','    good = money = 0','    for attempt in range(TRIES):','        agent.spent = 0','        with tempfile.TemporaryDirectory() as temp:','            folder = Path(temp).resolve()');
  if(files)L.push('            agent.FOLDER = folder');
  if(c.memory)L.push('            agent.MEMORY = folder.with_name(folder.name + ".txt")');
  L.push('            for name, text in test["files"].items():','                (folder / name).write_text(text, encoding="utf-8")','            answer = agent.run_agent(test["task"])',
    '            made = [path.read_text(encoding="utf-8") for path in folder.rglob("*")','                    if path.is_file() and path.name not in test["files"]]');
  if(c.memory)L.push('            agent.MEMORY.unlink(missing_ok=True)');
  L.push('        money += agent.spent');
  L.push('        result = ("\\n".join(made) or answer).lower()  # '+k.c_outcome,'        good += (all(word.lower() in result for word in test["must"])','                 and not any(word.lower() in result for word in test["must_not"]))',
    '    print(f"{good}/{TRIES}  ${money / TRIES:.4f}  {test[\'task\']}")');
  return L.join('\n')+'\n';
}
const text=parts=>parts.map(p=>p.s).join('\n\n')+'\n';

/* Блокнот для Google Colab: тот же agent.py, ключ берётся из раздела "Секреты" */
function colab(c,t){
  const k=t.code, md=s=>({cell_type:'markdown',metadata:{},source:[s]}), py=s=>({cell_type:'code',metadata:{},execution_count:null,outputs:[],source:s.replace(/\n$/,'').split(/(?<=\n)/)});
  const files=(c.tools.includes('read')||(c.tools.includes('save')&&c.freedom>0))?((c.tests[0]||{}).files||{}):{};
  const cells=[md(k.nb_head),md(k.nb_key),py('%pip install -q anthropic\nimport os\nfrom google.colab import userdata\nos.environ["ANTHROPIC_API_KEY"] = userdata.get("ANTHROPIC_API_KEY")')];
  if(Object.keys(files).length)cells.push(md(k.nb_files),py('from pathlib import Path\nPath("folder").mkdir(exist_ok=True)\n'+Object.entries(files).map(([n,v])=>'Path("folder", '+str(n)+').write_text('+str(v)+', encoding="utf-8")').join('\n')));
  cells.push(md(k.nb_agent),py('%%writefile agent.py\n'+text(agent(c,t))),py('%run agent.py'),md(k.nb_check),py('%%writefile check.py\n'+check(c,t)),py('%run check.py'));
  return JSON.stringify({nbformat:4,nbformat_minor:5,metadata:{kernelspec:{name:'python3',display_name:'Python 3'}},cells:cells.map((x,i)=>({id:'c'+i,...x}))},null,1);
}
const api={MODELS,TPL,start,agent,check,text,colab};
if(typeof module!=='undefined')module.exports=api;else root.AGENTGEN=api;
})(this);
