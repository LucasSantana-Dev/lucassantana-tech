'use strict';
const $ = s => document.querySelector(s);
const docs = window.CLUBE;
const stages = docs.slice(0,4);
const exercises = [
  ['Escreve sua apresentação', 'Em três linhas, conta em que área você quer trabalhar e que problema resolveu num projeto seu.', 'Quero trabalhar com… No meu projeto…', 'Disse em que área quero trabalhar', 'Incluí um exemplo do meu trabalho'],
  ['Conta a história de um projeto', 'Pensa num projeto que você mostraria numa entrevista. O que precisava funcionar? Que decisão você tomou e como testou?', 'O desafio era… Escolhi… Verifiquei…', 'Contei uma decisão que tomei', 'Expliquei como testei'],
  ['Compara duas vagas', 'Pra cada vaga, anota o que você já sabe e o que precisa aprender. Que pergunta faria na entrevista? Em qual tentaria primeiro?', 'Vaga A… Vaga B… Vou tentar primeiro…', 'Comparei os requisitos com o que já sei', 'Expliquei por que escolhi essa vaga'],
  ['Planeja uma mudança no projeto', 'Escolhe uma melhoria pequena. Como você vai saber se deu certo? Anota os passos e marca quando quer pedir uma revisão.', 'Objetivo… Passos… Vou pedir revisão quando…', 'Sei como ver se deu certo', 'Decidi quando pedir uma revisão']
];
const key = 'clube.jornada.v1';
let persistent = true;
let notes = [];
let pending = {}; // por etapa, o que mudou nesta aba e ainda não foi gravado
function load(){
  let state = {notes}; // se não der pra ler, fica o que já está nesta aba
  try { state = JSON.parse(localStorage.getItem(key)) || {}; }
  catch { persistent = false; }
  notes = stages.map((_,i) => {
    const saved = state.notes?.[i], mine = pending[i];
    return { draft: mine?.draft ?? (typeof saved?.draft === 'string' ? saved.draft : ''), checks: [0,1].map(j=>mine?.[j] ?? saved?.checks?.[j] === true) };
  });
  return state.current;
}
const last = load();
let current = stages[last] && Number.isInteger(last) ? last : 0;
const done = note => note.checks.every(Boolean);
const num = i => String(i+1);
function save(edit){
  pending[current] = {...pending[current],...edit};
  load(); // outra aba pode ter escrito algo
  try { localStorage.setItem(key, JSON.stringify({current,notes})); persistent=true; pending={}; }
  catch { persistent=false; }
  notice();
}
function notice(){
  const info = persistent ? 'Seu rascunho e seu progresso ficam só neste navegador.' : 'Não deu pra salvar aqui. Copia seu texto antes de sair.';
  if($('#local').textContent!==info) $('#local').textContent=info;
}
function progress(){
  const count = notes.filter(done).length;
  $('progress').value = count;
  $('#counter').textContent = count + ' de 4 etapas concluídas';
  $('#resume').textContent = count === 4 ? 'Rever a jornada' : current || notes.some(n=>n.draft || n.checks.some(Boolean)) ? 'Continuar de onde parei' : 'Começar a jornada';
  document.querySelectorAll('#steps button').forEach((button,i)=>{
    button.setAttribute('aria-pressed',current === i);
    button.firstChild.textContent = done(notes[i]) ? '✓' : num(i);
    button.lastChild.textContent = done(notes[i]) ? ', concluída' : '';
  });
  const next = $('#next');
  next.hidden = !done(notes[current]);
  next.textContent = count === 4 ? 'Ver a biblioteca' : 'Ir pra etapa '+(findNext()+1);
}
function findNext(){
  for(let i=1;i<=4;i++){
    const j=(current+i)%4;
    if(!done(notes[j])) return j;
  }
  return -1;
}
const discordBase = 'https://discord.com/channels/1584987384104091691/';
const rooms = {
  duvidas: '1584990583494279178',
  pratica: '1584991483977531413',
  dupla: '1584990619795984445'
};
const people=[
 {key:'dandara',alias:'enedina',name:'Dandara',area:'Back-end',topic:/full-stack-do-zero|back-end|apis-e-como|banco-de-dados|curso-de-(python|java$|c-net)/},
 {key:'tarsila',alias:'nina',name:'Tarsila',area:'Front-end',topic:/full-stack-do-zero|front-end|acessibilidade|ui-ux|curso-de-javascript|formacoes-web/},
 {key:'cecilia',alias:'malu',name:'Cecília',area:'Primeiros passos',topic:/^ia-desde|^se-posicionar|^primeiro-emprego|^decidiu-|^transicao-|^setup-|^faculdade-|^estudar-|^como-balancear|^como-pesquisar|^sindrome-|^qual-area|^posicoes-|^escolhendo-|^matematica|^fundamentos-da|linha-de-comando|git-e-github|bom-commit|glossario|^roadmap-|^do-zero-|curso-de-logica/},
 {key:'jaqueline',alias:'emi',name:'Jaqueline',area:'Testes e QA',topic:/^qa-|em-qa$|debug|code-review/},
 {key:'sonia',alias:'joana',name:'Sônia',area:'Mobile',topic:/mobile|flutter/}
];
let person=null;
const lucky={key:'lucky',name:'Lucky',area:'Clube do Código'};
function owner(doc){if(person?.topic.test(doc.id))return person;return people.find(p=>p.topic.test(doc.id))||lucky}
function portrait(p){
 const image=document.createElement('img');
 image.className='portrait';
 image.src='./rosto-'+p.key+'.webp';
 image.alt='';
 image.width=image.height=176;
 return image;
}
for(const p of people){
 const link=document.createElement('a');
 link.href='#'+p.key;
 const info=document.createElement('span');
 info.innerHTML='<strong></strong><span></span>';
 info.firstChild.textContent=p.name;
 info.lastChild.textContent=p.area;
 link.append(portrait(p),info);
 $('#people').append(link);
}
$('#activeArea button').onclick=()=>{location.hash='todas'};
const actions=[
 ['Dúvida','duvidas','#duvidas',title=>'Tô lendo "'+title+'" e fiquei com uma dúvida. Alguém pode dar uma olhada comigo?'],
 ['Prática','pratica','#pratica',title=>'Tentei fazer o que vi em "'+title+'". Alguém topa testar e me contar como foi?'],
 ['Dupla','dupla','Programando em dupla',title=>'Tô estudando "'+title+'". Alguém a fim de fazer um exemplo junto?']
];
$('.meeting').insertAdjacentHTML('beforeend', `
 <div class="doors">
   <a class="btn" href="${discordBase}${rooms.dupla}" rel="noopener noreferrer" target="_blank">Abrir sala no Discord</a>
   <small>Precisa já estar no clube</small>
   <a class="link entrar" href="https://discord.gg/7STvTGESUf" rel="noopener noreferrer" target="_blank">Entrar no Discord</a>
 </div>`);
// Cada origem (?de=x, ?de=meta) tem um convite próprio, pra contar quantas pessoas entraram por ela.
const convites=new Map([['x','r3AG9GJ5PB'],['meta','trayDERuSV']]);
const convite='https://discord.gg/'+(convites.get(new URLSearchParams(location.search).get('de'))||'7STvTGESUf');
for(const link of document.querySelectorAll('.entrar')) link.href=convite;
const drafts=new Map();
function invitation(block,doc,where){
 const p=owner(doc.guide||doc);
 block.className='participate';
 block.innerHTML=`
 <div class="identity"><div><b></b><small></small></div></div>
 <a class="link entrar" href="${convite}" rel="noopener noreferrer" target="_blank">Entrar no Discord</a>
 <details><summary>Chamar a turma</summary>
 <div class="intents" role="group" aria-label="Como participar"></div>
 <label for="${where}-request">Sua mensagem</label>
 <textarea id="${where}-request" rows="3" spellcheck="true" aria-describedby="${where}-help"></textarea>
 <small id="${where}-help">Dá pra editar antes de copiar. O site não manda nada pro Discord.</small>
 <div class="row options"><button class="btn copy">Copiar mensagem</button>
 <a class="link channel" rel="noopener noreferrer" target="_blank"></a></div>
 <p class="feedback" role="status"></p>
 <small class="members">Pra abrir o canal, você precisa estar no Discord do clube.</small>
 </details>`;
 const find=s=>block.querySelector(s);
 find('.identity').prepend(portrait(p));
 find('b').textContent=p.name;
 find('small').textContent=p.area;
 const message=find('textarea'), note=find('.feedback');
 let key,revision=0;
 function choose(index){
  const [,hash,channel,suggestion]=actions[index];
  key=doc.id+'|'+hash;
  revision++;
  note.textContent='';
  find('.channel').href=discordBase+rooms[hash];
  find('.channel').textContent='Abrir '+channel;
  message.value=drafts.get(key)??suggestion(doc.title);
  find('.copy').disabled=!message.value.trim();
  [...find('.intents').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',i===index));
 }
 actions.forEach(([label],index)=>{
  const btn=document.createElement('button');
  btn.textContent=label;
  btn.onclick=()=>choose(index);
  find('.intents').append(btn);
 });
 choose(0);
 message.oninput=()=>{
  revision++;
  drafts.set(key,message.value);
  find('.copy').disabled=!message.value.trim();
  note.textContent='';
 };
 find('.copy').onclick=async()=>{
  const start=++revision;
  try{
   await navigator.clipboard.writeText(message.value);
   if(start===revision)note.textContent='Mensagem copiada. É só colar no Discord.';
  }catch{
   if(start!==revision)return;
   message.focus();message.select();
   note.textContent='Não deu pra copiar daqui. O texto já está selecionado, é só usar Copiar.';
  }
 };
}

function select(i){
  current=i;
  save();
  renderExercise();
}
stages.forEach((doc,i)=>{
  const button = document.createElement('button');
  const title = document.createElement('span');
  title.textContent = doc.title;
  const status = document.createElement('i');
  status.className = 'so-leitor';
  button.append(document.createElement('b'),' ',title,status);
  button.onclick = ()=>select(i);
  $('#steps').append(button);
});
function renderExercise(){
  invitation($('#stage-invite'),stages[current],'stage');
  const [title,prompt,hint,...checks] = exercises[current];
  const doc = stages[current];
  $('#exercise').innerHTML = `
    <div class="leitura"><p></p><a class="link"></a></div>
    <div class="work"><label for="draft">${title}</label><p id="prompt">${prompt}</p>
      <textarea id="draft" aria-describedby="prompt local" rows="4" placeholder="${hint}"></textarea>
      <small id="local" role="status"></small>
      ${checks.map(label=>'<label><input type="checkbox">'+label+'</label>').join('')}
      <button id="next" class="btn"></button>
    </div>`;
  $('#exercise p').textContent=doc.summary;
  $('#exercise a').href='#'+doc.id;
  $('#exercise a').textContent='Ler "'+doc.title+'"';
  $('#draft').oninput=e=>{save({draft:e.target.value}); progress();};
  document.querySelectorAll('.work input').forEach((box,i)=>{
    box.onchange=()=>{ save({[i]:box.checked}); progress(); };
  });
  $('#next').onclick=()=>{
    const i=findNext();
    if(i===-1) location.hash='biblioteca';
    else { select(i); jump($('#jornada')); }
  };
  fill();
}
function fill(){
  const {draft,checks} = notes[current];
  $('#draft').value=draft;
  document.querySelectorAll('.work input').forEach((box,i)=>{box.checked=checks[i];});
  progress();
  notice();
}
renderExercise();
// Outra aba gravou, ou esta voltou do histórico: mostra o texto atual antes de a pessoa continuar escrevendo.
for(const event of ['storage','pageshow']) window.addEventListener(event,()=>{load(); fill();});

const normalize = text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plain = html=>{const box=document.createElement('template');box.innerHTML=html;return box.content.textContent.trim();};
const words = html=>html.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length;
const slug = text=>normalize(text).replace(/[^a-z0-9]+/g,'-').slice(0,60).replace(/^-|-$/g,'');
const byId = new Map(docs.map(doc=>[doc.id,doc]));
// Cada guia vira partes curtas, uma por h2. Curso e trilha continuam numa tela só.
// O endereço e o progresso usam o título da parte, pra não se perder quando o guia ganha uma parte nova.
function split(doc){
  const [intro,...chunks]=doc.html.split(/(?=<h2)/);
  if(doc.kind==='Curso'||doc.kind==='Trilha'||chunks.length<2) return {intro:doc.html,parts:[]};
  const parts=[], used=new Set();
  let label='';
  const cut=html=>{
    const found=html.match(/<p><strong>(Etapa \d[^<]*)<\/strong><\/p>\s*$/);
    label=found?found[1]:'';
    return found?html.slice(0,found.index):html;
  };
  const opening=cut(intro);
  for(const chunk of chunks){
    const step=label, html=cut(chunk), previous=parts.at(-1);
    if(previous&&!step&&words(html)<40){previous.html+=html;continue;}
    const [,heading,body]=html.match(/^<h2[^>]*>(.*?)<\/h2>(.*)$/s);
    const title=plain(heading);
    let id=slug(title);
    while(used.has(id)) id+='-2';
    used.add(id);
    parts.push({id,title,step,html:body});
  }
  for(const part of parts) part.minutes=Math.max(1,Math.round(words(part.html)/180));
  return {intro:opening,parts};
}
for(const doc of docs) Object.assign(doc,split(doc));
const linked = doc=>[...new Set(Array.from(doc.html.matchAll(/href="#([^"/]+)"/g),m=>byId.get(m[1])))].filter(d=>d&&d!==doc);

const readKey='clube.partes.v1';
let read={done:{},items:{},recent:[]};
let readSaved=true;
let unsaved=[]; // mudanças que ainda não foram gravadas
const plainObject=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
function loadRead(){
  let raw;
  try { raw=localStorage.getItem(readKey); }
  catch { readSaved=false; unsaved.forEach(edit=>edit(read)); return; }
  let saved={};
  try { saved=plainObject(JSON.parse(raw)); } catch { /* texto estragado: começa do zero */ }
  read={done:plainObject(saved.done),items:plainObject(saved.items),recent:Array.isArray(saved.recent)?saved.recent.filter(x=>typeof x==='string'):[]};
  if(raw===null) importRoadmaps();
  unsaved.forEach(edit=>edit(read));
}
// Quem já marcava etapas nos roadmaps não perde nada. A chave antiga fica onde está.
function importRoadmaps(){
  for(const doc of docs.filter(d=>d.kind==='Roadmap')){
    let old=null;
    try { old=JSON.parse(localStorage.getItem('clube.roadmap.v1.'+doc.id)); } catch { /* sem progresso antigo */ }
    if(!Array.isArray(old)||!old.includes(true)) continue;
    const steps=doc.parts.filter(p=>p.step), first=doc.parts.indexOf(steps[0]);
    const all=steps.every((p,i)=>old[i]===true);
    doc.parts.forEach((p,i)=>{if(p.step?old[steps.indexOf(p)]===true:all||i<first) read.done[doc.id+'/'+p.id]=1;});
    read.recent.push(doc.id);
  }
}
function change(edit){
  unsaved.push(edit);
  loadRead(); // outra aba pode ter marcado algo
  try { localStorage.setItem(readKey,JSON.stringify(read)); readSaved=true; unsaved=[]; }
  catch { readSaved=false; }
}
const mark=(set,id,on)=>{if(on) set[id]=1; else delete set[id];};
const isDone=(doc,part)=>read.done[doc.id+'/'+(part?part.id:'')]===1;
function progressOf(doc){
  if(doc.kind==='Trilha'){
    return linked(doc).map(progressOf).reduce((a,b)=>({done:a.done+b.done,total:a.total+b.total}),{done:0,total:0});
  }
  if(!doc.parts.length) return {done:isDone(doc)?1:0,total:1};
  return {done:doc.parts.filter(p=>isDone(doc,p)).length,total:doc.parts.length};
}
const complete=doc=>{const {done,total}=progressOf(doc);return total>0&&done===total;};
// Progresso no formato que o caderno.js escreve.
const linha=(doc,part)=>({title:(part||doc).title,url:doc.id+(part?'/'+part.id:''),step:part?.step,minutes:part?.minutes,done:isDone(doc,part)});
// Algo marcado sem parte terminada: tarefa ou projeto do roadmap, ou exercício da Jornada.
function started(doc){
  if(Object.keys(read.items).some(k=>k.replace(/^escolha\//,'').startsWith(doc.id+'/'))) return true;
  const i=stages.indexOf(doc);
  let note=notes[i];
  // Lê o que está salvo, porque outra aba pode ter mexido.
  if(i>=0&&persistent) try { note=JSON.parse(localStorage.getItem(key))?.notes?.[i]; } catch { /* fica o desta aba */ }
  return !!(note?.draft?.trim?.()||note?.checks?.includes?.(true));
}
function dados(doc){
  const items=doc.kind==='Trilha'?linked(doc).map(d=>({title:d.title,url:d.id,done:complete(d)})):doc.parts.length?doc.parts.map(p=>linha(doc,p)):[linha(doc)];
  return {title:doc.title,kind:doc.kind,url:doc.id,...progressOf(doc),started:started(doc),items};
}
const count=(n,one,many)=>n+' '+(n===1?one:many);
function progressText(doc){
  const {done,total}=progressOf(doc);
  if(doc.kind==='Curso') return done?'✓ Curso concluído':'';
  if(done===total) return '✓ '+count(total,'parte concluída','partes concluídas');
  return done?done+' de '+count(total,'parte','partes'):count(total,'parte','partes');
}
function meter(doc,where){
  const {done,total}=progressOf(doc);
  const box=document.createElement('div');
  box.className='road-meter';
  box.innerHTML='<strong></strong><progress></progress>';
  box.firstChild.textContent=done+' de '+count(total,'parte concluída','partes concluídas')+(readSaved?'':' (só nesta aba)');
  box.lastChild.max=total;
  box.lastChild.value=done;
  box.lastChild.setAttribute('aria-label',where);
  return box;
}
loadRead();

const search = $('input[type=search]');
const searchable = docs.map(doc=>normalize([doc.title,doc.summary,doc.kind].join(' ')));
let filter = 'Todos';
// Procura primeiro no guia, depois no título das partes e por último no texto delas.
let deep;
function find(doc,i,terms){
  if(terms.every(q=>searchable[i].includes(q))) return {doc,rank:0};
  if(terms.some(q=>q.length<3)) return null;
  deep??=docs.map(d=>d.parts.map(p=>({part:p,title:normalize(p.title),text:normalize(p.title+' '+p.html.replace(/<[^>]+>/g,' '))})));
  const hit=(field,rank)=>{
    const found=deep[i].find(p=>terms.every(q=>p[field].includes(q)));
    return found&&{doc,part:found.part,rank};
  };
  return hit('title',1)||hit('text',2)||null;
}
function card(doc,part){
  const link=document.createElement('a');
  link.className='card';
  link.href='#'+doc.id+(part?'/'+part.id:'');
  link.innerHTML='<small></small><h3></h3><p></p><p class="conta"></p>';
  link.lastChild.textContent=[part&&'Na parte "'+part.title+'"',progressText(doc)].filter(Boolean).join(' · ');
  link.children[0].textContent=doc.kind;
  link.children[1].textContent=doc.title;
  link.children[2].textContent=doc.summary;
  return link;
}

const pageSize = 6;
let limit = pageSize;
$('#more').onclick=()=>{
  const firstNew = limit;
  limit += pageSize;
  library();
  $('#cards').children[firstNew]?.focus();
};
function library(){
  const terms=normalize(search.value.trim()).split(/\s+/);
  const matches=docs.map((doc,i)=>(!person||person.topic.test(doc.id))&&(filter==='Todos'||doc.kind===filter)&&find(doc,i,terms)).filter(Boolean).sort((a,b)=>a.rank-b.rank);
  $('#results').textContent=matches.length ? Math.min(limit,matches.length)+' de '+matches.length+(matches.length===1?' material':' materiais') : 'Não achei nada por aqui. Tenta outro assunto ou muda o filtro.';
  $('#cards').replaceChildren(...matches.slice(0,limit).map(m=>card(m.doc,m.part)));
  $('#more').hidden=limit>=matches.length;
  document.querySelectorAll('#filters button').forEach(b=>b.setAttribute('aria-pressed',filter===b.textContent));
}
for(const kind of new Set(['Todos', ...docs.map(d=>d.kind)])){
  const button=document.createElement('button');
  button.textContent=kind;
  button.onclick=()=>{filter=kind; limit=pageSize; library();};
  $('#filters').append(button);
}
search.oninput=()=>{limit=pageSize; library();};
library();
function ongoing(){
  const open=read.recent.map(id=>byId.get(id)).filter(doc=>doc?.parts.length&&!complete(doc)).slice(0,3);
  const total=docs.filter(doc=>doc.parts.length).reduce((sum,doc)=>sum+progressOf(doc).done,0);
  $('#andamento').hidden=!open.length&&!total;
  $('#andamento h2').textContent=open.length?'Continua de onde parou':'Seu progresso';
  $('#andamento p').textContent=(total?'Você já terminou '+count(total,'parte','partes')+'.':'Quando terminar uma parte, ela conta aqui.')
    +(readSaved?' Seu progresso fica só neste navegador.':' Não deu pra salvar neste navegador, então vale só enquanto a aba estiver aberta.');
  $('#andamento>a').hidden=!total;
  $('#andamento div').replaceChildren(...open.map(doc=>{
    const next=doc.parts.find(p=>!isDone(doc,p)), link=card(doc,next);
    link.lastChild.textContent=progressText(doc)+' · Próxima: '+next.title;
    return link;
  }));
}

const reader=$('article');
const homeTitle=document.title;
function jump(el){
  el.focus({preventScroll:true});
  if(el===$('#inicio') || el===reader) window.scrollTo(0,0);
  else el.scrollIntoView();
}

// Listas do roadmap que são pra fazer, não só pra ler.
const todo=/^(O que estudar|Confira o que você construiu)$/;
function element(tag,className,text){
  const node=document.createElement(tag);
  if(className) node.className=className;
  if(text) node.textContent=text;
  return node;
}
// Linha marcável. Com link dentro, o texto não pode ser rótulo: o toque abriria o link.
function choice(item,box){
  const text=document.createElement('span');
  text.append(...item.childNodes);
  const row=document.createElement(text.querySelector('a')?'div':'label');
  if(row.tagName==='DIV') box.setAttribute('aria-label',text.textContent);
  row.append(box,text);
  item.append(row);
}
// Escolhe um projeto só. A escolha fica em items com o prefixo "escolha/"; os vistos antigos continuam guardados.
function pickProject(list,doc,part){
  const prefix=['escolha',doc.id,part.id,''].join('/');
  const items=[...list.children].map(item=>({item,id:slug(item.textContent)}));
  const ticked=id=>read.items[[doc.id,part.id,id].join('/')]===1;
  const saved=items.find(x=>read.items[prefix+x.id]===1)||items.find(x=>ticked(x.id));
  list.className='projetos';
  for(const {item,id} of items){
    const box=document.createElement('input');
    box.type='radio';
    box.name='projeto';
    box.checked=saved?.id===id;
    box.onchange=()=>change(r=>{
      for(const other of items) mark(r.items,prefix+other.id,other.id===id);
    });
    const old=ticked(id);
    choice(item,box);
    if(old) item.firstChild.lastChild.append(element('small','','✓ você já tinha marcado'));
  }
}
function fold(title,nodes){
  const box=element('details','dobra');
  box.append(element('summary','',title),...nodes);
  return box;
}
// Etapa do roadmap vira missão: a mesma informação, na ordem em que se usa.
function mission(body){
  const lead=[], blocks=new Map();
  let nodes=lead;
  for(const node of [...body.children]){
    if(node.tagName==='H3') blocks.set(node.textContent.trim(),{head:node,nodes:nodes=[]});
    else nodes.push(node);
  }
  if(!blocks.has('O que estudar')) return;
  const take=name=>{const block=blocks.get(name);blocks.delete(name);return block;};
  const boxed=(block,className,title)=>{
    if(!block) return [];
    const box=element('div',className);
    block.head.textContent=title;
    box.append(block.head,...block.nodes);
    return [box];
  };
  const delivery=take('Entrega'), projects=take('Projetos'), study=take('O que estudar');
  const resources=take('Recursos'), reading=take('Leituras sugeridas'), ai=take('Prática com IA'), check=take('Como conferir o progresso');
  lead[0]?.classList.add('objetivo');
  const where=[...(resources?.nodes||[]),...(reading?[reading.head,...reading.nodes]:[])];
  if(projects) projects.head.textContent=projects.nodes[0]?.children.length>1?'Escolhe por onde começar':'Seu projeto';
  body.replaceChildren(
    ...lead,
    ...boxed(delivery,'entrega','No fim você tem:'),
    ...(projects?[projects.head,...projects.nodes]:[]),
    study.head,...study.nodes,
    ...[...blocks.values()].flatMap(block=>[block.head,...block.nodes]),
    ...(where.length?[fold('Onde estudar',where)]:[]),
    ...(ai?[fold('Travou? Pede ajuda pra IA',ai.nodes)]:[]),
    ...boxed(check,'passa','Passa de etapa quando')
  );
}
// "1 · Tutor", "2 · Par"… viram níveis que abrem um de cada vez.
function levels(body){
  const heads=[...body.querySelectorAll(':scope > h3')].filter(h=>/^\d+ · /.test(h.textContent));
  heads.forEach((head,i)=>{
    const rest=[];
    for(let node=head.nextElementSibling;node&&node.tagName!=='H3';node=node.nextElementSibling) rest.push(node);
    const box=element('details','dobra'), summary=element('summary'), when=rest.shift();
    box.name='nivel';
    box.open=i===0;
    head.before(box);
    summary.append(element('strong','',head.textContent));
    if(when) summary.append(' ',element('small','',when.textContent));
    head.remove();
    when?.remove();
    box.append(summary,...rest);
  });
}

// Exercícios declarados no conteúdo com data-treino. Sem este código o texto continua legível.
let fields=0;
function feedback(box){
  const note=element('div','retorno');
  note.setAttribute('role','status');
  box.append(note);
  return (state,...content)=>{
    note.dataset.estado=state;
    note.replaceChildren(...content);
  };
}
function action(text,run,className='btn'){
  const button=element('button',className,text);
  button.type='button';
  button.onclick=run;
  return button;
}
const trainers={
  // <ul><li [data-certa]>opção <span data-porque>motivo</span></li></ul>
  escolha(box){
    const list=box.querySelector('ul'), options=[];
    for(const item of list.children){
      const why=item.querySelector('[data-porque]');
      why.remove();
      const button=action('',()=>{
        for(const other of options){
          other.setAttribute('aria-pressed',other===button);
          delete other.dataset.estado;
        }
        button.dataset.estado=item.hasAttribute('data-certa')?'certo':'errado';
        say(button.dataset.estado,...why.cloneNode(true).childNodes);
      },'opcao');
      button.append(...item.childNodes);
      button.setAttribute('aria-pressed','false');
      item.append(button);
      options.push(button);
    }
    const say=feedback(box);
  },
  // <ol> escrita na ordem certa, mais <p data-porque>
  ordem(box){
    const list=box.querySelector('ol'), why=box.querySelector('[data-porque]');
    why.remove();
    const right=[...list.children];
    const mixed=[...right];
    while(mixed.length>1&&mixed.every((item,i)=>item===right[i])) mixed.sort(()=>Math.random()-.5);
    for(const item of right){
      const text=element('span');
      text.append(...item.childNodes);
      const move=(step,button)=>{
        const items=[...list.children], from=items.indexOf(item), to=from+step;
        if(to<0||to>=items.length) return;
        // Move o vizinho, não o item: o foco continua no botão.
        if(step<0) item.after(items[to]); else item.before(items[to]);
        limits();
        say('',text.firstChild.textContent+' agora é o '+(to+1)+'º.');
      };
      const arrows=element('span','setas');
      for(const [step,sign,label] of [[-1,'↑','Subir'],[1,'↓','Descer']]){
        const button=action(sign,()=>move(step,button),'seta');
        button.setAttribute('aria-label',label+': '+text.textContent);
        arrows.append(button);
      }
      item.append(text,arrows);
    }
    list.append(...mixed);
    const limits=()=>[...list.children].forEach((item,i,all)=>{
      const [up,down]=item.querySelectorAll('.seta');
      up.setAttribute('aria-disabled',i===0);
      down.setAttribute('aria-disabled',i===all.length-1);
    });
    limits();
    box.append(action('Conferir',()=>{
      const wrong=[...list.children].findIndex((item,i)=>item!==right[i]);
      if(wrong<0) say('certo','✓ Isso. ',...why.cloneNode(true).childNodes);
      else say('errado','✗ Ainda não. O '+(wrong+1)+'º passo tá fora do lugar.');
    }));
    const say=feedback(box);
  },
  // data-codigo troca o terminal por uma linha de código. data-aceita é uma expressão regular. <pre data-resposta>, <pre data-saida> ($texto = o que foi capturado) e <p data-dica>.
  digite(box){
    const part=name=>{const node=box.querySelector('[data-'+name+']');node.remove();return node.textContent.trim();};
    const answer=part('resposta'), output=part('saida'), tip=part('dica');
    const accepted=new RegExp(box.dataset.aceita), code='codigo' in box.dataset;
    const form=element('form','terminal'), label=element('label','',(code?'Editor':'Terminal')+' de treino: nada roda de verdade'), input=element('input');
    input.id='treino-'+(++fields);
    label.htmlFor=input.id;
    input.autocomplete='off';
    input.spellcheck=false;
    input.setAttribute('autocapitalize','off');
    input.setAttribute('autocorrect','off');
    const screen=element('pre');
    screen.hidden=true;
    const line=element('div','linha'), sign=element('span','',code?'>':'$');
    sign.setAttribute('aria-hidden','true');
    const run=element('button','roda','Enter');
    line.append(sign,input,run);
    form.append(label,line,screen);
    box.append(form);
    const reveal=action('Ver resposta',()=>say('','Uma resposta que vale: ',element('code','',answer)),'link');
    reveal.hidden=true;
    const say=feedback(box);
    box.append(reveal);
    form.onsubmit=event=>{
      event.preventDefault();
      // Teclado de celular troca aspas retas por curvas.
      const typed=input.value.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim().replace(/^\$\s*/,'');
      screen.hidden=true;
      if(!typed) return say('',code?'Digita a linha antes.':'Digita o comando antes.');
      const match=typed.match(accepted);
      screen.hidden=!match;
      if(match){
        const captured=match.slice(1).find(Boolean)||'';
        screen.textContent=output.replace('$texto',()=>captured);
        // A saída já está na tela; o texto escondido serve pro leitor de tela.
        say('certo','✓ Isso.',element('span','so-leitor',' Saída de exemplo: '+screen.textContent));
      }else{
        reveal.hidden=false;
        say('errado','✗ Ainda não. '+tip);
      }
    };
  }
};

function interactive(body,doc,part){
  for(const box of body.querySelectorAll('[data-treino]')) trainers[box.dataset.treino]?.(box);
  if(part&&doc.kind==='Roadmap') for(const heading of body.querySelectorAll('h3')){
    const list=heading.nextElementSibling;
    if(!todo.test(heading.textContent.trim())||list?.tagName!=='UL') continue;
    list.className='tarefas';
    for(const item of list.children){
      const id=[doc.id,part.id,slug(item.textContent)].join('/');
      const box=document.createElement('input');
      box.type='checkbox';
      box.checked=read.items[id]===1;
      box.onchange=()=>{
        const on=box.checked;
        change(r=>mark(r.items,id,on));
        $('.road-meter').replaceWith(meter(doc,'Progresso neste guia'));
      };
      choice(item,box);
    }
  }
  if(part&&doc.kind==='Roadmap'){
    for(const heading of body.querySelectorAll('h3')){
      const list=heading.nextElementSibling;
      if(heading.textContent.trim()==='Projetos'&&list?.tagName==='UL') pickProject(list,doc,part);
    }
    mission(body);
    levels(body);
  }
  // Citação com um parágrafo só, sem rótulo (DICA, NOTA), é pedido pronto pra colar na IA.
  for(const quote of body.querySelectorAll('blockquote')){
    const text=quote.firstElementChild;
    if(quote.childElementCount!==1||text.tagName!=='P'||text.querySelector('strong,b')) continue;
    const button=document.createElement('button'), note=document.createElement('span'), row=document.createElement('div');
    button.className='link';
    button.textContent='Copiar pedido';
    note.setAttribute('role','status');
    button.onclick=async()=>{
      try {
        await navigator.clipboard.writeText(text.textContent.trim());
        note.textContent=text.textContent.includes('[')?'Copiado. Troca o que está entre colchetes.':'Copiado.';
      } catch {
        getSelection().selectAllChildren(text);
        note.textContent='O texto está selecionado, é só copiar.';
      }
    };
    row.className='row';
    row.append(button,note);
    quote.append(row);
  }
  body.querySelectorAll('table').forEach(table=>{
    const box=document.createElement('div');
    box.className='scroll';
    box.tabIndex=0;
    table.replaceWith(box);
    box.append(table);
  });
}
function goTo(href,text){
  const link=document.createElement('a');
  link.className='btn';
  link.href='#'+href;
  link.textContent=text;
  return link;
}
function cover(doc){
  const stage=stages.includes(doc);
  reader.innerHTML=`
    <a class="link" href="#biblioteca">← Biblioteca</a>
    <div class="over"></div><h1></h1>
    <div class="body"></div><div id="track"></div>
    <div id="reader-invite"></div>
    <aside><h2>Pra ler depois</h2><div></div></aside>`;
  const minutes=doc.parts.reduce((sum,p)=>sum+p.minutes,0);
  $('article .over').textContent=doc.kind+(minutes?' · '+count(doc.parts.length,'parte','partes')+' · '+minutes+' min de leitura':'');
  $('article h1').textContent=doc.title;
  const body=$('article .body'), track=$('#track');
  // materiais.js contém apenas fragmentos sanitizados na geração do catálogo.
  body.innerHTML=doc.intro;
  body.hidden=!doc.intro.trim();
  interactive(body,doc);
  if(doc.parts.length){
    const next=doc.parts.find(p=>!isDone(doc,p));
    const list=document.createElement('ol');
    list.className='partes';
    doc.parts.forEach((part,i)=>{
      const item=document.createElement('li'), ok=isDone(doc,part);
      item.innerHTML='<a><b aria-hidden="true"></b><span><strong></strong><small></small></span></a>';
      const link=item.firstChild;
      link.href='#'+doc.id+'/'+part.id;
      link.classList.toggle('feita',ok);
      link.firstChild.textContent=ok?'✓':num(i);
      item.querySelector('strong').textContent=part.title;
      item.querySelector('small').textContent=[part.step,part.minutes+' min',ok&&'concluída'].filter(Boolean).join(' · ');
      list.append(item);
    });
    track.append(meter(doc,'Progresso neste guia'),
      next?goTo(doc.id+'/'+next.id,(progressOf(doc).done?'Continuar na parte ':'Começar pela parte ')+(doc.parts.indexOf(next)+1))
        :stage?goTo('jornada','Fazer o exercício'):goTo(doc.id+'/'+doc.parts[0].id,'Reler desde o começo'),
      list);
    if(stage&&next){
      const exercise=goTo('jornada','Ir direto pro exercício');
      exercise.className='link';
      list.before(exercise);
    }
  }else if(doc.kind==='Trilha'){
    body.before(meter(doc,'Progresso na trilha'));
    for(const link of body.querySelectorAll('ol a[href^="#"]')){
      const target=byId.get(link.hash.slice(1));
      if(!target) continue;
      const info=document.createElement('small');
      info.textContent=progressText(target);
      link.after(info);
    }
    const next=linked(doc).find(d=>!complete(d));
    if(next) track.append(goTo(next.id,progressOf(doc).done?'Continuar a trilha':'Começar a trilha'));
  }else{
    const label=document.createElement('label');
    label.className='mark';
    label.innerHTML='<input type="checkbox"><span></span>';
    const caption=()=>{label.lastChild.textContent='Terminei este curso'+(readSaved?'':' (só nesta aba)');};
    caption();
    label.firstChild.checked=isDone(doc);
    label.firstChild.onchange=e=>{
      const on=e.target.checked;
      change(r=>mark(r.done,doc.id+'/',on));
      caption();
    };
    track.append(label);
  }
  $('#track').after(CADERNO.bloco(()=>{loadRead();return dados(doc);}));
  invitation($('#reader-invite'),doc,'reader');
  const similar=docs.filter(d=>d.kind===doc.kind);
  const related=[...new Set([...linked(doc),...similar.slice(similar.indexOf(doc)+1),...similar,...docs])].filter(d=>d!==doc);
  $('aside div').append(...related.slice(0,2).map(d=>card(d)));
}
function page(doc,part){
  const i=doc.parts.indexOf(part), last=i===doc.parts.length-1;
  change(r=>{r.recent=[doc.id,...r.recent.filter(id=>id!==doc.id)].slice(0,12);});
  const ok=isDone(doc,part);
  reader.innerHTML=`
    <a class="link" href="#${doc.id}"></a>
    <div class="over"></div><h1 class="parte"></h1>
    <div class="body"></div>
    <div class="passo"><button class="btn"></button><button class="link" id="undo">Marcar como não terminada</button></div>
    <nav class="passo" aria-label="Partes do guia"></nav>
    <div id="reader-invite"></div>`;
  reader.firstElementChild.textContent='← '+doc.title;
  $('article .over').textContent=['Parte '+(i+1)+' de '+doc.parts.length,part.step,part.minutes+' min'].filter(Boolean).join(' · ');
  $('article h1').textContent=part.title;
  $('article .over').before(meter(doc,'Progresso neste guia'));
  $('article .body').innerHTML=part.html;
  interactive($('article .body'),doc,part);
  // Sem h2 na parte, o h3 vem logo depois do h1: o leitor de tela anuncia como nível 2.
  if(!$('article .body h2')) for(const h of $('article .body').querySelectorAll('h3')) h.setAttribute('aria-level','2');
  const button=$('.passo .btn');
  button.textContent=last?(ok?'Voltar pro guia':'Terminei esta parte'):(ok?'Ir':'Terminei, ir')+' pra parte '+(i+2);
  button.onclick=()=>{
    change(r=>mark(r.done,doc.id+'/'+part.id,true));
    location.hash=last?doc.id:doc.id+'/'+doc.parts[i+1].id;
  };
  $('#undo').hidden=!ok;
  $('#undo').onclick=()=>{change(r=>mark(r.done,doc.id+'/'+part.id,false));page(doc,part);jump(reader);};
  const step=(target,text)=>{
    const link=goTo(doc.id+(target?'/'+target.id:''),text);
    link.className='link';
    $('nav.passo').append(link);
  };
  if(i) step(doc.parts[i-1],'← Parte '+i);
  step(null,'Ver todas as partes');
  if(!last&&!ok) step(doc.parts[i+1],'Pular pra parte '+(i+2));
  invitation($('#reader-invite'),{id:doc.id+'/'+part.id,title:doc.title+': '+part.title,guide:doc},'reader');
}
let opened=false;
function route(){
  const id=location.hash.slice(1);
  const match=people.find(p=>p.key===id||p.alias===id);
  if(match){
    person=match; filter='Todos'; limit=pageSize; search.value='';
  }else if(!id||id==='inicio'||id==='todas'){
    person=null;
  }
  $('#activeArea').hidden=!person;
  $('#activeArea strong').textContent=person ? person.area+' · '+person.name : '';
  for(const link of document.querySelectorAll('#people a')) link.setAttribute('aria-current',String(link.hash==='#'+person?.key));
  loadRead();
  library();
  ongoing();
  const [docId,partId]=id.split('/');
  const doc=byId.get(docId);
  $('#home').hidden=!!doc;
  reader.hidden=!doc;
  if(!doc){
    document.title=homeTitle;
    const section=['biblioteca','jornada','caderno','ferramentas','principal'].includes(id) ? $('#'+id) : $('#inicio');
    // Na abertura sem âncora, o foco fica no topo pra o Tab passar pelo menu.
    if(id||opened) jump(match||id==='todas'?$('#biblioteca'):section);
    return;
  }
  const part=doc.parts.find(p=>p.id===partId);
  document.title=(part?part.title+' · ':'')+doc.title+' | Clube do Código';
  const stage=stages.indexOf(doc);
  if(stage>=0) select(stage);
  if(part) page(doc,part); else cover(doc);
  jump(reader);
}
CADERNO.ligar($('#caderno'),()=>{loadRead();return docs.map(dados);});
window.addEventListener('hashchange',route);
route();
opened=true;
