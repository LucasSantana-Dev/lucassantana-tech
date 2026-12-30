// Edita os textos do Clube fora do materiais.js e confere antes de devolver.
//   node scripts/clube-textos.mjs tirar <pasta> <começo-do-id>...   grava antes/ e depois/ em <pasta>
//   node scripts/clube-textos.mjs conferir <pasta>                  compara depois/ com antes/
//   node scripts/clube-textos.mjs aplicar <pasta>                   confere e grava no materiais.js
// Pasta com nome começando em "consulta" (glossário, listas) não exige ação em cada parte.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import vm from 'node:vm';

const target = new URL('../public/clube/materiais.js', import.meta.url);
const source = readFileSync(target, 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const docs = JSON.parse(JSON.stringify(sandbox.window.CLUBE));
const serialize = list => 'window.CLUBE = ' + JSON.stringify(list, null, 2) + ';\n';
if (serialize(docs) !== source) throw new Error('materiais.js mudou de formato: gravar daqui reescreveria o arquivo todo');

const [command, folder, ...prefixes] = process.argv.slice(2);
const shown = html => html.replace(/<details.*?<\/details>/gs, ''); // o que aparece sem abrir nada
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const count = html => text(html).split(' ').filter(Boolean).length;
const all = (html, pattern) => [...html.matchAll(pattern)].map(m => m[1]);
const unescape = value => value.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const tags = new Set('h2 h3 p ul ol li strong em b code pre blockquote br a table thead tbody tr th td div span hr details summary'.split(' '));

// As partes que o site cria, com as regras de split() em clube.js: uma por h2, e a curta sem etapa entra na anterior.
const slug = html => unescape(html.replace(/<[^>]+>|[<>]/g, '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '');
const stepLabel = /<p><strong>Etapa \d[^<]*<\/strong><\/p>\s*$/;
function partsOf({ kind, html }) {
  const [intro, ...chunks] = html.split(/(?=<h2)/), ids = new Set();
  if (kind === 'Curso' || kind === 'Trilha' || chunks.length < 2) return ids;
  let previous = intro;
  for (const chunk of chunks) {
    const step = stepLabel.test(previous);
    previous = chunk;
    if (ids.size && !step && count(chunk.replace(stepLabel, '')) < 40) continue;
    let id = slug(chunk.match(/^<h2[^>]*>(.*?)<\/h2>/s)[1]);
    while (ids.has(id)) id += '-2';
    ids.add(id);
  }
  return ids;
}

// Olha todos os textos, não só os editados: trocar o título de uma parte quebra os links que vêm dos outros.
function brokenLinks() {
  const parts = new Map(docs.map(d => [d.id, partsOf(d)]));
  return docs.flatMap(doc => [...new Set(all(doc.html, /href="#([^"]+)"/g))].filter(link => {
    const [id, part] = link.split('/');
    return !parts.has(id) || (part !== undefined && !parts.get(id).has(part));
  }).map(link => `${doc.id}: link interno quebrado: #${link}`));
}

// Fonte oficial de lei e imposto, o CVV e o instalador do Java podem entrar mesmo sem estar no texto antigo.
const official = /^https:\/\/(?:(?:[\w-]+\.)*(?:gov|jus)\.br|(?:www\.)?cvv\.org\.br|adoptium\.net)(?:\/|$)/;

function check(before, after, lookup) {
  const errors = [], notes = [], stack = [];
  for (const [, close, tag, attrs] of after.matchAll(/<(\/?)([a-z0-9]+)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)) {
    if (!tags.has(tag)) errors.push('tag não aceita: ' + tag);
    if (/\son\w+\s*=|\sstyle\s*=|javascript:/i.test(attrs)) errors.push('atributo não aceito em ' + tag);
    if (tag === 'br' || tag === 'hr') continue;
    if (!close) stack.push(tag);
    else if (stack.pop() !== tag) { errors.push('tag fechada fora de ordem: ' + tag); break; }
  }
  if (stack.length) errors.push('tag aberta: ' + stack.join(', '));
  if (/[\u2013\u2014]/.test(after)) errors.push('tem travessão');

  const linksBefore = new Set(all(before, /href="([^"]+)"/g)), links = new Set(all(after, /href="([^"]+)"/g));
  for (const link of links) {
    if (!link.startsWith('#') && !linksBefore.has(link) && !official.test(link)) errors.push('link de fora que não existia: ' + link);
  }
  for (const link of linksBefore) if (!links.has(link)) notes.push('link que saiu: ' + link);

  const heads = html => all(html, /<h2[^>]*>(.*?)<\/h2>/gs).map(text);
  const was = heads(before), now = heads(after);
  const gone = was.filter(h => !now.includes(h)), added = now.filter(h => !was.includes(h));
  if (gone.length) notes.push('partes que saíram: ' + gone.join(' | '));
  if (added.length) notes.push('partes novas: ' + added.join(' | '));

  const [, ...parts] = after.split(/(?=<h2)/);
  parts.forEach((part, i) => {
    const name = '"' + now[i] + '"', body = part.replace(/^<h2.*?<\/h2>/s, '');
    if (i && count(part) < 40) errors.push('parte com menos de 40 palavras, o site junta com a anterior: ' + name);
    const at = shown(body).search(/<div class="treino"|<blockquote/);
    if (lookup) return;
    if (at < 0) errors.push('parte sem nada pra fazer: ' + name);
    else if (count(shown(body).slice(0, at)) > 70) errors.push('mais de 70 palavras antes da ação: ' + name);
    if (count(shown(body)) > 170) errors.push('parte com ' + count(shown(body)) + ' palavras à mostra: ' + name);
  });

  const drills = [...after.matchAll(/<div class="treino" data-treino="(\w+)"(?: data-codigo)?(?: data-aceita="([^"]*)")?>(.*?)<\/div>/gs)];
  if (drills.length !== [...after.matchAll(/data-treino/g)].length) errors.push('treino fora do formato do modelo');
  const right = [];
  for (const [, kind, accepts, body] of drills) {
    const name = 'treino "' + text(body).slice(0, 50) + '"';
    const list = { escolha: 'ul', ordem: 'ol' }[kind]; // a que clube.js procura
    if (list && all(body, /<(ul|ol)\b/g).join() !== list) errors.push(name + ': precisa de uma lista só, em <' + list + '>');
    if (kind === 'escolha') {
      const options = body.match(/<li.*?<\/li>/gs) || [];
      const correct = options.filter(o => o.startsWith('<li data-certa'));
      if (options.length < 2 || options.length > 4) errors.push(name + ': use de 2 a 4 opções');
      if (correct.length !== 1) errors.push(name + ': precisa de uma certa');
      if (options.some(o => o.split('data-porque').length !== 2)) errors.push(name + ': cada opção precisa de um porquê');
      right.push(options.indexOf(correct[0]) + 1);
    } else if (kind === 'ordem') {
      const steps = body.split('<li').length - 1;
      if (steps < 3 || steps > 5) errors.push(name + ': use de 3 a 5 passos');
      if (!body.includes('<p data-porque>')) errors.push(name + ': falta o porquê');
    } else if (kind === 'digite') {
      const answer = body.match(/<pre data-resposta><code>(.*?)<\/code><\/pre>/s)?.[1];
      if (!accepts || !answer || !body.includes('<pre data-saida>') || !body.includes('<p data-dica>')) errors.push(name + ': falta um pedaço');
      else if (!new RegExp(unescape(accepts)).test(unescape(answer))) errors.push(name + ': não aceita a própria resposta');
    } else errors.push('treino desconhecido: ' + kind);
  }
  if (right.length > 3 && right.every(n => n === right[0])) errors.push('a resposta certa está sempre na posição ' + right[0]);
  return { errors, notes, summary: `${count(before)} -> ${count(after)} palavras (${count(shown(after))} à mostra), ${parts.length} partes, ${drills.map(d => d[1]).join(' ')}` };
}

if (command === 'tirar') {
  for (const side of ['antes', 'depois']) mkdirSync(join(folder, side), { recursive: true });
  for (const prefix of prefixes) {
    const found = docs.filter(d => d.id.startsWith(prefix));
    if (found.length !== 1) throw new Error(prefix + ': ' + found.length + ' textos com esse começo');
    for (const side of ['antes', 'depois']) {
      const file = join(folder, side, found[0].id + '.html');
      // 'wx' só cria: não passa por cima de um texto já em edição.
      try { writeFileSync(file, found[0].html, { flag: 'wx' }); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
    }
  }
} else if (command === 'conferir' || command === 'aplicar') {
  let failed = false;
  for (const file of readdirSync(join(folder, 'depois')).filter(f => f.endsWith('.html')).sort()) {
    const doc = docs.find(d => d.id === file.slice(0, -5));
    const after = readFileSync(join(folder, 'depois', file), 'utf8').trim();
    const before = readFileSync(join(folder, 'antes', file), 'utf8');
    const { errors, notes, summary } = check(before, after, basename(folder).startsWith('consulta'));
    if (doc.html !== before && doc.html !== after) errors.push('o texto no site mudou depois do tirar: tire de novo em outra pasta');
    console.log(`${errors.length ? 'ERRO' : 'ok  '} ${doc.id}: ${summary}`);
    for (const line of errors) console.log('     erro: ' + line);
    for (const line of notes) console.log('     nota: ' + line);
    failed ||= errors.length > 0;
    doc.html = after;
  }
  for (const line of brokenLinks()) {
    console.log('ERRO ' + line);
    failed = true;
  }
  if (failed) process.exitCode = 1;
  else if (command === 'aplicar') writeFileSync(target, serialize(docs));
} else {
  console.error('use: tirar | conferir | aplicar');
  process.exitCode = 2;
}
