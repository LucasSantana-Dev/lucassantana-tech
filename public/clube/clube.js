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
let state = {};
try { state = JSON.parse(localStorage.getItem(key)) || {}; }
catch { persistent = false; }
let current = stages[state.current] && Number.isInteger(state.current) ? state.current : 0;
const notes = stages.map((_,i) => {
  const saved = state.notes?.[i];
  return { draft: typeof saved?.draft === 'string' ? saved.draft : '', checks: [0,1].map(j=>saved?.checks?.[j] === true) };
});
const done = note => note.checks.every(Boolean);
const num = i => String(i+1);
function save(){
  try { localStorage.setItem(key, JSON.stringify({current,notes})); persistent=true; }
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
 const p=owner(doc);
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
  renderExercise();
  save();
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
  const note = notes[current];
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
  $('#draft').value=note.draft;
  $('#draft').oninput=e=>{note.draft=e.target.value; save(); progress();};
  document.querySelectorAll('.work input').forEach((box,i)=>{
    box.checked=note.checks[i];
    box.onchange=()=>{ note.checks[i]=box.checked; save(); progress(); };
  });
  $('#next').onclick=()=>{
    const i=findNext();
    if(i===-1) location.hash='biblioteca';
    else { select(i); jump($('#jornada')); }
  };
  progress();
  notice();
}
renderExercise();

const normalize = text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const search = $('input[type=search]');
const searchable = docs.map(doc=>normalize([doc.title,doc.summary,doc.kind].join(' ')));
let filter = 'Todos';
function card(doc){
  const link=document.createElement('a');
  link.className='card';
  link.href='#'+doc.id;
  link.innerHTML='<small></small><h3></h3><p></p>';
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
  const matches=docs.filter((doc,i)=>(!person||person.topic.test(doc.id))&&(filter==='Todos'||doc.kind===filter) && terms.every(q=>searchable[i].includes(q)));
  $('#results').textContent=matches.length ? Math.min(limit,matches.length)+' de '+matches.length+(matches.length===1?' material':' materiais') : 'Não achei nada por aqui. Tenta outro assunto ou muda o filtro.';
  $('#cards').replaceChildren(...matches.slice(0,limit).map(card));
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

const reader=$('article');
const homeTitle=document.title;
function jump(el){
  el.focus({preventScroll:true});
  if(el===$('#inicio') || el===reader) window.scrollTo(0,0);
  else el.scrollIntoView();
}

const roadmapCache = new Map();
const pendingRoadmaps = new Set();
function roadmap(doc){
  const headings=Array.from(reader.querySelectorAll('.body p > strong'))
    .filter(el=>/^Etapa \d+/i.test(el.textContent.trim()))
    .map(el=>el.parentElement.nextElementSibling)
    .filter(el=>el?.tagName==='H2');
  if(!headings.length) return;
  const storageKey='clube.roadmap.v1.'+doc.id;
  let saved=roadmapCache.get(doc.id);
  let available=!pendingRoadmaps.has(doc.id);
  try { if(available) saved=JSON.parse(localStorage.getItem(storageKey)) || saved; }
  catch { available=false; }
  const values=headings.map((_,i)=>saved?.[i]===true);
  roadmapCache.set(doc.id,values);
  const meter=document.createElement('div');
  meter.className='road-meter';
  meter.innerHTML='<strong role="status"></strong><progress aria-label="Progresso do roadmap"></progress>';
  $('.body').before(meter);
  const bar=meter.querySelector('progress');
  bar.max=headings.length;
  function refresh(){
    bar.value=values.filter(Boolean).length;
    meter.firstChild.textContent=bar.value+' de '+bar.max+' etapas concluídas'+(available?' neste navegador':' (apenas nesta aba)');
  }
  headings.forEach((heading,i)=>{
    const label=document.createElement('label');
    label.className='mark';
    label.innerHTML='<input type="checkbox"> Etapa concluída';
    const box=label.firstChild;
    box.checked=values[i];
    box.setAttribute('aria-label','Etapa concluída: '+heading.textContent);
    box.onchange=()=>{
      values[i]=box.checked;
      try { localStorage.setItem(storageKey,JSON.stringify(values)); pendingRoadmaps.delete(doc.id); available=true; }
      catch { pendingRoadmaps.add(doc.id); available=false; }
      refresh();
    };
    heading.after(label);
  });
  refresh();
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
  library();
  const doc=docs.find(d=>d.id===id);
  $('#home').hidden=!!doc;
  reader.hidden=!doc;
  if(!doc){
    document.title=homeTitle;
    const section=['biblioteca','jornada','ferramentas','principal'].includes(id) ? $('#'+id) : $('#inicio');
    // Na abertura sem âncora, o foco fica no topo pra o Tab passar pelo menu.
    if(id||opened) jump(match||id==='todas'?$('#biblioteca'):section);
    return;
  }
  document.title=doc.title+' | Clube do Código';
  const stage=stages.indexOf(doc);
  if(stage>=0) select(stage);
  reader.innerHTML=`
    <a class="link" href="#biblioteca">← Biblioteca</a>
    <div class="over"></div><h1></h1>
    <div id="reader-invite"></div><div class="body"></div>
    <a class="btn" href="#jornada">${stage>=0?'Fazer exercício':'Ir pra jornada'}</a>
    <aside><h2>Pra ler depois</h2><div></div></aside>`;
  $('article .over').textContent=doc.kind;
  $('article h1').textContent=doc.title;
  invitation($('#reader-invite'),doc,'reader');
  // data.js contém apenas fragmentos sanitizados na geração do catálogo.
  $('.body').innerHTML=doc.html;
  if(doc.kind==='Roadmap') roadmap(doc);
  reader.querySelectorAll('table').forEach(table=>{
    const box=document.createElement('div');
    box.className='scroll';
    box.tabIndex=0;
    table.replaceWith(box);
    box.append(table);
  });
  const refs=Array.from(reader.querySelectorAll('.body a[href^="#"]'),a=>docs.find(d=>d.id===a.hash.slice(1)));
  const similar=docs.filter(d=>d.kind===doc.kind);
  const idx=similar.indexOf(doc);
  const related=[...new Set([...refs,...similar.slice(idx+1),...similar,...docs])].filter(d=>d && d!==doc);
  $('aside div').append(...related.slice(0,2).map(card));
  jump(reader);
}
window.addEventListener('hashchange',route);
route();
opened=true;
