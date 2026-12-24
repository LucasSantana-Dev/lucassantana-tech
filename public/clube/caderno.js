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
const status=({done,total})=>!done?'não comecei':done<total?'estudando':'concluído';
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
window.CADERNO={nomeDeArquivo,linkDoObsidian,listaDoGuia,notaDoGuia,notaGeral,tabela};
})();
