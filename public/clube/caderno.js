'use strict';
// Leva o progresso pro Notion ou pro Obsidian. Nada sai do aparelho: daqui só sai texto, arquivo ou link.
(()=>{
const site='https://lucassantana.tech/clube/#';
// Só o que quebraria o rótulo de um link ou a linha da lista.
const md=text=>text.replace(/\s+/g,' ').replace(/[\\`*_[\]<>]/g,'\\$&');
const linha=item=>['- ['+(item.done?'x':' ')+'] ['+md(item.title)+']('+site+item.url+')',item.step&&md(item.step),item.minutes&&item.minutes+' min'].filter(Boolean).join(' · ');
function listaDoGuia(guide){
  return ['# '+md(guide.title),'','[Abrir no Clube do Código]('+site+guide.url+')','',...guide.items.map(linha),'','## Minhas anotações',''].join('\n');
}
// Nome que Windows, macOS e Obsidian aceitam.
function nomeDeArquivo(title){
  const name=title.replace(/\s+/g,' ').replace(/[\\/:*?"<>|#^[\]\p{Cc}]/gu,'').replace(/ {2,}/g,' ').replace(/^[. ]+|[. ]+$/g,'');
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)?name+'_':name||'material';
}
// Sem overwrite, append nem prepend: nota que a pessoa já escreveu fica como está.
const linkDoObsidian=name=>'obsidian://new?file='+encodeURIComponent(name)+'&clipboard=true';
const status=({done,total,started})=>done&&done===total?'concluído':done||started?'estudando':'não comecei';
// Data do aparelho: toISOString daria o dia em UTC.
const dia=date=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
// Texto entre aspas no formato do JSON também é YAML válido.
const frontmatter=fields=>['---',...Object.entries(fields).map(([key,value])=>key+': '+JSON.stringify(value)),'---',''].join('\n');
function notaDoGuia(guide,now=new Date()){
  return frontmatter({tipo:guide.kind,status:status(guide),partes_feitas:guide.done,partes_total:guide.total,link:site+guide.url,atualizado:dia(now)})+'\n'+listaDoGuia(guide);
}
const quanto=({done,total})=>done+' de '+total+(total===1?' parte':' partes');
function notaGeral(all,now=new Date()){
  const groups=new Map([['Em andamento',[]]]);
  for(const guide of all){
    const name=status(guide)==='estudando'?'Em andamento':guide.kind;
    if(!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(linha({title:guide.title,url:guide.url,done:status(guide)==='concluído'})+' · '+quanto(guide));
  }
  const body=[...groups].filter(([,lines])=>lines.length).flatMap(([name,lines])=>['## '+name,'',...lines,'']);
  return frontmatter({link:site.slice(0,-1),atualizado:dia(now)})+'\n'+['# Meu caderno do Clube do Código','',...body,'## Minhas anotações',''].join('\n');
}
const campo=value=>/[",\r\n]/.test(value)?'"'+String(value).replace(/"/g,'""')+'"':value;
const tabela=all=>[['Material','Formato','Status','Partes feitas','Total de partes','Link'],
  ...all.map(g=>[g.title,g.kind,status(g),g.done,g.total,site+g.url])].map(row=>row.map(campo).join(',')+'\r\n').join('');

// Daqui pra baixo são os botões. As funções acima não tocam na página.
function baixar(name,text,type){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type}));
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  const url=link.href;
  // O Safari do iPhone pode esperar a pessoa confirmar o download.
  setTimeout(()=>URL.revokeObjectURL(url),40000);
}
async function agir(action,data,say){
  const all=Array.isArray(data);
  if(action==='csv') return baixar('clube-do-codigo.csv',tabela(data),'text/csv;charset=utf-8');
  const name=nomeDeArquivo(all?'Meu caderno do Clube do Código':data.title);
  const note=all?notaGeral(data):notaDoGuia(data);
  if(action==='md') return baixar(name+'.md',note,'text/markdown;charset=utf-8');
  try{
    await navigator.clipboard.writeText(action==='lista'?listaDoGuia(data):note);
  }catch{
    return say(action==='lista'
      ?'Não deu pra copiar daqui. Usa o Baixar nota (.md).'
      :'Não deu pra copiar a nota, então não abri o Obsidian. Usa o Baixar nota (.md).');
  }
  if(action==='lista') return say('Lista copiada. Cola numa página do Notion ou numa nota do Obsidian.');
  const link=document.createElement('a');
  link.href=linkDoObsidian(name);
  document.body.append(link);
  link.click();
  link.remove();
  say('A nota substituiu o que estava na área de transferência e pedi pro Obsidian abrir. Se nada abriu, usa o Baixar nota (.md).');
}
// get() é chamado no clique, pra pegar o progresso daquele momento.
function ligar(box,get){
  const note=box.querySelector('[role=status]');
  box.hidden=false; // vem escondido no HTML: sem JavaScript os botões não fariam nada
  box.onclick=event=>{
    const action=event.target.closest('[data-caderno]')?.dataset.caderno;
    if(!action) return;
    note.textContent='';
    agir(action,get(),text=>{note.textContent=text;});
  };
}
function bloco(get){
  const box=document.createElement('details');
  box.className='caderno';
  box.innerHTML=`
    <summary>Levar pro Notion ou Obsidian</summary>
    <div class="row"><button type="button" class="btn" data-caderno="lista">Copiar lista</button>
    <button type="button" class="link" data-caderno="obsidian">Abrir no Obsidian</button>
    <button type="button" class="link" data-caderno="md">Baixar nota (.md)</button></div>
    <p class="feedback" role="status"></p>
    <small>Pra abrir direto, precisa do Obsidian 1.7.2 ou mais novo. A nota passa pela área de transferência.</small>`;
  ligar(box,get);
  return box;
}
window.CADERNO={nomeDeArquivo,linkDoObsidian,listaDoGuia,notaDoGuia,notaGeral,tabela,ligar,bloco};
})();
