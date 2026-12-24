'use strict';
// O script no <head> já escolheu o tema. Aqui ficam o botão e a sincronia.
(()=>{
  const key='clube.tema.v1', root=document.documentElement;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const button=document.querySelector('.tema'), meta=document.querySelector('meta[name=theme-color]');
  const valid=value=>value==='claro'||value==='escuro';
  const fromSystem=()=>system.matches?'escuro':'claro';
  let chosen=false; // vale nesta aba mesmo se não der pra salvar
  try { chosen=valid(localStorage.getItem(key)); } catch { /* sem armazenamento */ }
  function show(theme){
    root.dataset.tema=theme;
    button.textContent=theme==='escuro'?'Modo claro':'Modo escuro';
    meta.content=theme==='escuro'?'#072b21':'#0c4a38';
  }
  button.onclick=()=>{
    const theme=root.dataset.tema==='escuro'?'claro':'escuro';
    chosen=true;
    show(theme);
    try { localStorage.setItem(key,theme); } catch { /* segue só nesta aba */ }
  };
  system.addEventListener('change',()=>{ if(!chosen) show(fromSystem()); });
  addEventListener('storage',event=>{
    if(event.key!==key&&event.key!==null) return;
    chosen=valid(event.newValue);
    show(chosen?event.newValue:fromSystem());
  });
  show(valid(root.dataset.tema)?root.dataset.tema:fromSystem());
  button.hidden=false;
})();
