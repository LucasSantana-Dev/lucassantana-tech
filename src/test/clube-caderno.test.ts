import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { marked } from "marked";

type Doc = { id: string; title: string; kind: string };
type Win = Window & { CLUBE: Doc[]; CADERNO: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
const win = window as unknown as Win;
const source = (file: string) => readFileSync(resolve(process.cwd(), "public/clube", file), "utf8");
const load = (file: string, result = "") => new Function(source(file) + result)();
let app: any; // eslint-disable-line @typescript-eslint/no-explicit-any

// Leitor estrito do frontmatter: só aceita texto entre aspas, número e data, que são YAML válido.
function frontmatter(note: string) {
  const block = note.match(/^---\n([\s\S]*?)\n---\n/);
  expect(block, note.slice(0, 80)).not.toBeNull();
  return Object.fromEntries(
    block![1].split("\n").map((line) => {
      const match = line.match(/^([a-z_]+): ("(?:[^"\\]|\\.)*"|\d+|\d{4}-\d{2}-\d{2})$/);
      expect(match, line).not.toBeNull();
      const [, key, value] = match!;
      return [key, value.startsWith('"') ? JSON.parse(value) : /^\d+$/.test(value) ? Number(value) : value];
    }),
  );
}

beforeAll(() => {
  // Fuso com deslocamento negativo: às 23h59 o dia em UTC já é o seguinte.
  process.env.TZ = "America/Sao_Paulo";
  load("materiais.js");
  load("caderno.js");
  document.body.innerHTML = source("index.html").match(/<body>([\s\S]*)<\/body>/)![1];
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  app = load("clube.js", '\n;return {docs, change, mark, dados: typeof dados === "function" ? dados : null};');
});

describe("nomeDeArquivo", () => {
  it("dá um nome válido e único pros 99 materiais", () => {
    const names = win.CLUBE.map((doc) => win.CADERNO.nomeDeArquivo(doc.title) as string);
    expect(names).toHaveLength(99);
    for (const name of names) {
      expect(name).not.toBe("");
      expect(name).not.toMatch(/[\\/:*?"<>|#^[\]\p{Cc}]/u);
      expect(name).not.toMatch(/^[.\s]|[.\s]$|\s{2}/);
    }
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(99);
  });

  it("limpa controle, espaço sobrando, ponto no fim e nome reservado do Windows", () => {
    expect(win.CADERNO.nomeDeArquivo(" a\u0007b:  c?. . ")).toBe("ab c");
    expect(win.CADERNO.nomeDeArquivo("CON")).toBe("CON_");
  });
});

describe("linkDoObsidian", () => {
  it("codifica o nome, usa a área de transferência e nunca mexe em nota que já existe", () => {
    for (const title of [...win.CLUBE.map((d) => d.title), "a&b=c+d %20 e&overwrite=true"]) {
      const name = win.CADERNO.nomeDeArquivo(title) as string;
      const link = win.CADERNO.linkDoObsidian(name) as string;
      const match = link.match(/^obsidian:\/\/new\?file=([^&]*)&clipboard=true$/);
      expect(match, link).not.toBeNull();
      expect(decodeURIComponent(match![1])).toBe(name);
      expect(link).not.toContain("+");
      expect(link).not.toMatch(/[?&](overwrite|append|prepend)/);
    }
  });
});

const BASE = "https://lucassantana.tech/clube/#";
const guia = (extra: object = {}) => ({
  title: "Git [do] *zero*",
  kind: "Roadmap",
  url: "git",
  done: 1,
  total: 2,
  items: [
    { title: "Um ] colchete", url: "git/um", step: "Etapa 1 · base", minutes: 3, done: true },
    { title: "Dois * asteriscos", url: "git/dois", step: "", minutes: 5, done: false },
  ],
  ...extra,
});

describe("listaDoGuia", () => {
  it("monta título, link de volta, uma linha por parte e espaço pra anotar", () => {
    expect(win.CADERNO.listaDoGuia(guia())).toBe(
      [
        "# Git \\[do\\] \\*zero\\*",
        "",
        `[Abrir no Clube do Código](${BASE}git)`,
        "",
        `- [x] [Um \\] colchete](${BASE}git/um) · Etapa 1 · base · 3 min`,
        `- [ ] [Dois \\* asteriscos](${BASE}git/dois) · 5 min`,
        "",
        "## Minhas anotações",
        "",
      ].join("\n"),
    );
  });
});

describe("notaDoGuia", () => {
  it("põe frontmatter válido em cima da lista, com a data local", () => {
    const night = new Date(2026, 11, 24, 23, 59);
    expect(night.toISOString().slice(0, 10)).toBe("2026-12-25");
    const note = win.CADERNO.notaDoGuia(guia(), night) as string;
    expect(frontmatter(note)).toEqual({
      tipo: "Roadmap",
      status: "estudando",
      partes_feitas: 1,
      partes_total: 2,
      link: `${BASE}git`,
      atualizado: "2026-12-24",
    });
    expect(note.endsWith(win.CADERNO.listaDoGuia(guia()) as string)).toBe(true);
  });

  it("diz o status de quem não começou e de quem terminou", () => {
    const status = (done: number) => frontmatter(win.CADERNO.notaDoGuia(guia({ done })) as string).status;
    expect(status(0)).toBe("não comecei");
    expect(status(2)).toBe("concluído");
  });
});

const varios = () => [
  guia({ title: "Parado", url: "a", done: 0, total: 8 }),
  guia({ title: "Terminado", url: "b", done: 2, total: 2 }),
  guia({ title: "No meio", url: "c", done: 3, total: 8, kind: "Guia" }),
  guia({ title: "Curso X", url: "d", done: 0, total: 1, kind: "Curso" }),
];

describe("notaGeral", () => {
  it("lista o que está em andamento primeiro e o resto por formato, sem repetir", () => {
    const note = win.CADERNO.notaGeral(varios(), new Date(2026, 11, 24, 12)) as string;
    expect(frontmatter(note)).toEqual({ link: BASE.slice(0, -1), atualizado: "2026-12-24" });
    expect(note.slice(note.indexOf("# "))).toBe(
      [
        "# Meu caderno do Clube do Código",
        "",
        "## Em andamento",
        "",
        `- [ ] [No meio](${BASE}c) · 3 de 8 partes`,
        "",
        "## Roadmap",
        "",
        `- [ ] [Parado](${BASE}a) · 0 de 8 partes`,
        `- [x] [Terminado](${BASE}b) · 2 de 2 partes`,
        "",
        "## Curso",
        "",
        `- [ ] [Curso X](${BASE}d) · 0 de 1 parte`,
        "",
        "## Minhas anotações",
        "",
      ].join("\n"),
    );
  });
});

// Leitor de CSV pela RFC 4180: falha em aspas soltas em vez de adivinhar.
function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  for (const match of text.matchAll(/("(?:[^"]|"")*"|[^",\r\n]*)(,|\r\n|$)/gy)) {
    const [whole, field, end] = match;
    if (!whole) break;
    row.push(field.startsWith('"') ? field.slice(1, -1).replace(/""/g, '"') : field);
    if (end !== ",") {
      rows.push(row);
      row = [];
    }
  }
  const size = rows.reduce((sum, r) => sum + r.join("").length, 0);
  expect(size, "o CSV tem trecho que não foi lido").toBeGreaterThan(0);
  return rows;
}

describe("tabela", () => {
  it("sai em CSV com vírgula e aspas no título, CRLF e sem BOM", () => {
    const csv = win.CADERNO.tabela([guia({ title: 'Um, "dois"\ntrês' }), guia({ title: "Só", done: 0 })]) as string;
    expect(csv.charCodeAt(0)).not.toBe(0xfeff);
    expect(csv.replace(/\r\n/g, "")).not.toContain("\r");
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(parseCsv(csv)).toEqual([
      ["Material", "Formato", "Status", "Partes feitas", "Total de partes", "Link"],
      ['Um, "dois"\ntrês', "Roadmap", "estudando", "1", "2", `${BASE}git`],
      ["Só", "Roadmap", "não comecei", "0", "2", `${BASE}git`],
    ]);
  });
});

// Marca "quantas" partes de cada material: nada, a primeira ou tudo.
function progresso(quantas: "nada" | "uma" | "tudo") {
  localStorage.clear();
  app.change((read: { done: Record<string, number> }) => {
    read.done = {};
    if (quantas === "nada") return;
    for (const doc of app.docs) {
      const keys = doc.parts.length ? doc.parts.map((p: { id: string }) => p.id) : [""];
      for (const id of quantas === "uma" ? keys.slice(0, 1) : keys) app.mark(read.done, `${doc.id}/${id}`, true);
    }
  });
  return app.docs.map(app.dados);
}

function links(markdown: string) {
  const box = document.createElement("div");
  box.innerHTML = marked.parse(markdown.replace(/^---\n[\s\S]*?\n---\n/, "")) as string;
  return {
    boxes: [...box.querySelectorAll<HTMLInputElement>("li input[type=checkbox]")],
    anchors: [...box.querySelectorAll<HTMLAnchorElement>("li a")],
  };
}

describe("com o catálogo de verdade", () => {
  it.each(["nada", "uma", "tudo"] as const)("os 99 materiais saem em todos os formatos (%s feito)", (quantas) => {
    const all = progresso(quantas);
    expect(all).toHaveLength(99);
    for (const [i, data] of all.entries()) {
      const doc = app.docs[i];
      const note = win.CADERNO.notaDoGuia(data) as string;
      expect(frontmatter(note).partes_total).toBe(data.total);
      const { boxes, anchors } = links(note);
      expect(boxes).toHaveLength(data.items.length);
      expect(anchors.map((a) => a.textContent)).toEqual(data.items.map((item: Doc) => item.title));
      for (const a of anchors) expect(a.getAttribute("href")!.startsWith(BASE)).toBe(true);
      if (doc.kind === "Curso") expect(data.items).toHaveLength(1);
      else if (doc.kind === "Trilha") expect(data.items.length).toBeGreaterThan(1);
      else expect(data.items).toHaveLength(Math.max(1, doc.parts.length));
      if (quantas === "nada") expect(boxes.some((b) => b.checked)).toBe(false);
      if (quantas === "tudo") expect(boxes.every((b) => b.checked)).toBe(true);
    }
    const [header, ...rows] = parseCsv(win.CADERNO.tabela(all));
    expect(header).toHaveLength(6);
    expect(rows).toHaveLength(99);
    expect(rows.every((row) => row.length === 6 && !/[,%]/.test(row[2]))).toBe(true);
    expect(rows.map((row) => row[0])).toEqual(app.docs.map((d: Doc) => d.title));
    expect(links(win.CADERNO.notaGeral(all)).anchors).toHaveLength(99);
    const finished = { nada: "não comecei", tudo: "concluído", uma: null }[quantas];
    if (finished) expect(rows.every((row) => row[2] === finished)).toBe(true);
  });

  it("todo link exportado aponta pra material e parte que existem", () => {
    const all = progresso("uma");
    const exported = [win.CADERNO.tabela(all), win.CADERNO.notaGeral(all), ...all.map((data: object) => win.CADERNO.notaDoGuia(data))].join("\n");
    const targets = [...exported.matchAll(/https:\/\/lucassantana\.tech\/clube\/#([^\s)",]*)/g)].map((m) => m[1]);
    expect(targets.length).toBeGreaterThan(500);
    const real = new Set(app.docs.flatMap((d: Doc & { parts: { id: string }[] }) => [d.id, ...d.parts.map((p) => `${d.id}/${p.id}`)]));
    expect(targets.filter((target) => !real.has(target))).toEqual([]);
  });

  it("guia pela metade sai desmarcado dentro da trilha", () => {
    const all = progresso("uma");
    const trilha = all[app.docs.findIndex((d: Doc) => d.kind === "Trilha")];
    const metade = app.docs.filter((d: { id: string; parts: unknown[] }) => d.parts.length > 1 && trilha.items.some((i: { url: string }) => i.url === d.id));
    expect(metade.length).toBeGreaterThan(0);
    for (const doc of metade) expect(win.CADERNO.listaDoGuia(trilha)).toContain(`- [ ] [${doc.title}](${BASE}${doc.id})`);
  });

  it("mostra a etapa do roadmap e leva pro endereço de cada parte", () => {
    const all = progresso("uma");
    const roadmap = app.docs.findIndex((d: { parts: { step: string }[]; kind: string }) => d.kind === "Roadmap" && d.parts.some((p) => p.step));
    const note = win.CADERNO.listaDoGuia(all[roadmap]) as string;
    expect(note).toMatch(/ · Etapa 1.* min$/m);
    expect(note).toContain(`(${BASE}${app.docs[roadmap].id}/${app.docs[roadmap].parts[0].id})`);
    expect(note.match(/^- \[x\]/gm)).toHaveLength(1);
  });
});

describe("na tela", () => {
  let downloads: { name: string; blob: Blob }[] = [];
  let opened: string[] = [];
  let blob: Blob;
  const catchLinks = (event: Event) => {
    const a = (event.target as Element).closest("a[download], a[href^='obsidian:']") as HTMLAnchorElement | null;
    if (!a) return;
    event.preventDefault();
    if (a.hasAttribute("download")) downloads.push({ name: a.download, blob });
    else opened.push(a.href);
  };
  const clipboard = (writeText: ((text: string) => Promise<void>) | undefined) =>
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText && { writeText } });
  const read = (file: Blob) =>
    new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result as string);
      reader.readAsText(file);
    });
  const go = (hash: string) => {
    history.replaceState(null, "", "#" + hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  const click = async (scope: string, name: string) => {
    const button = [...document.querySelectorAll<HTMLButtonElement>(`${scope} button`)].find((b) => b.textContent === name);
    expect(button, `${scope} sem o botão ${name}`).toBeDefined();
    button!.click();
    await new Promise((r) => setTimeout(r));
  };
  const said = (scope: string) => document.querySelector(`${scope} [role=status]`)!.textContent;
  const revoke = vi.fn();

  beforeAll(() => {
    document.addEventListener("click", catchLinks, true);
    URL.createObjectURL = (value: Blob | MediaSource) => {
      blob = value as Blob;
      return "blob:teste";
    };
    URL.revokeObjectURL = revoke;
  });
  afterAll(() => document.removeEventListener("click", catchLinks, true));
  beforeEach(() => {
    downloads = [];
    opened = [];
    progresso("nada");
    clipboard(async () => {});
    go("inicio");
  });

  it("baixa a tabela e a nota geral na home, mesmo sem progresso", async () => {
    await click("#caderno", "Baixar tabela pro Notion");
    await click("#caderno", "Baixar nota (.md)");
    expect(downloads.map((d) => d.name)).toEqual(["clube-do-codigo.csv", "Meu caderno do Clube do Código.md"]);
    expect(parseCsv(await read(downloads[0].blob))).toHaveLength(100);
    expect(await read(downloads[1].blob)).toContain("# Meu caderno do Clube do Código");
  });

  it("só revoga o arquivo depois de 40 segundos, porque o iPhone pede confirmação", () => {
    vi.useFakeTimers();
    try {
      revoke.mockClear();
      document.querySelector<HTMLButtonElement>("#caderno [data-caderno=md]")!.click();
      vi.advanceTimersByTime(39_999);
      expect(revoke).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(revoke).toHaveBeenCalledWith("blob:teste");
    } finally {
      vi.useRealTimers();
    }
  });

  it("a seção vem escondida no HTML e só aparece quando os botões funcionam", () => {
    const html = new DOMParser().parseFromString(source("index.html"), "text/html");
    expect(html.querySelector<HTMLElement>("#caderno")!.hidden).toBe(true);
    expect(document.querySelector<HTMLElement>("#caderno")!.hidden).toBe(false);
  });

  it("lê o progresso na hora do clique, inclusive o marcado em outra aba", async () => {
    const doc = app.docs[0];
    localStorage.setItem("clube.partes.v1", JSON.stringify({ done: { [`${doc.id}/${doc.parts[0].id}`]: 1 } }));
    await click("#caderno", "Baixar tabela pro Notion");
    expect(parseCsv(await read(downloads[0].blob))[1][3]).toBe("1");
  });

  it("copia a nota antes de abrir o Obsidian e mostra a saída", async () => {
    let copied = "";
    clipboard(async (text) => {
      expect(opened).toEqual([]);
      copied = text;
    });
    await click("#caderno", "Abrir no Obsidian");
    expect(copied).toContain("# Meu caderno do Clube do Código");
    expect(opened).toEqual(["obsidian://new?file=Meu%20caderno%20do%20Clube%20do%20C%C3%B3digo&clipboard=true"]);
    expect(said("#caderno")).toMatch(/substituiu.*Se nada abriu.*Baixar nota/);
  });

  it.each([
    ["negada", () => Promise.reject(new Error("negado"))],
    ["ausente", undefined],
  ])("não abre o Obsidian com a área de transferência %s", async (_, writeText) => {
    clipboard(writeText);
    await click("#caderno", "Abrir no Obsidian");
    expect(opened).toEqual([]);
    expect(said("#caderno")).toMatch(/não abri o Obsidian.*Baixar nota/);
  });

  it("põe o bloco na capa do guia, abaixo do progresso e antes do convite, e não na parte", async () => {
    const doc = app.docs.find((d: Doc) => d.title === "Git e GitHub do zero");
    go(doc.id);
    const box = document.querySelector("article .caderno")!;
    expect(box.querySelector("summary")!.textContent).toBe("Levar pro Notion ou Obsidian");
    expect(box.previousElementSibling!.id).toBe("track");
    expect(box.nextElementSibling!.id).toBe("reader-invite");
    let copied = "";
    clipboard(async (text) => void (copied = text));
    await click("article .caderno", "Copiar lista");
    expect(copied.startsWith("# Git e GitHub do zero\n")).toBe(true);
    expect(said("article .caderno")).toContain("Cola");
    await click("article .caderno", "Baixar nota (.md)");
    expect(downloads[0].name).toBe("Git e GitHub do zero.md");
    await click("article .caderno", "Abrir no Obsidian");
    expect(opened).toEqual(["obsidian://new?file=Git%20e%20GitHub%20do%20zero&clipboard=true"]);
    clipboard(undefined);
    await click("article .caderno", "Copiar lista");
    expect(said("article .caderno")).toContain("Não deu pra copiar");
    go(`${doc.id}/${doc.parts[0].id}`);
    expect(document.querySelector("article .caderno")).toBeNull();
  });

  it("relê a Jornada na hora do clique, inclusive mudada em outra aba", async () => {
    const stage = app.docs[2];
    const row = async () => {
      await click("#caderno", "Baixar tabela pro Notion");
      return parseCsv(await read(downloads.at(-1)!.blob)).find((r) => r[0] === stage.title)![2];
    };
    expect(await row()).toBe("não comecei");
    localStorage.setItem("clube.jornada.v1", JSON.stringify({ notes: [{}, {}, { checks: [true, false] }] }));
    expect(await row()).toBe("estudando");
    localStorage.removeItem("clube.jornada.v1");
    expect(await row()).toBe("não comecei");
  });

  it("a exportação na página do guia relê o progresso na hora do clique", async () => {
    const doc = app.docs.find((d: Doc) => d.title === "Git e GitHub do zero");
    go(doc.id);
    localStorage.setItem("clube.partes.v1", JSON.stringify({ done: { [`${doc.id}/${doc.parts[0].id}`]: 1 } }));
    await click("article .caderno", "Baixar nota (.md)");
    expect(frontmatter(await read(downloads[0].blob)).partes_feitas).toBe(1);
  });

  it("chega na seção pelo endereço e só mostra o atalho pra quem tem progresso", () => {
    const shortcut = () => document.querySelector<HTMLAnchorElement>("#andamento a[href='#caderno']")!;
    expect(shortcut().hidden).toBe(true);
    progresso("uma");
    go("inicio");
    expect(shortcut().hidden).toBe(false);
    go("caderno");
    expect(document.activeElement!.id).toBe("caderno");
  });
});

describe("o que já foi marcado sem terminar parte", () => {
  const de = (id: string) => app.dados(app.docs.find((d: Doc) => d.id === id));
  const status = (id: string) => frontmatter(win.CADERNO.notaDoGuia(de(id)) as string).status;
  const roadmap = () => app.docs.find((d: Doc) => d.kind === "Roadmap") as Doc & { parts: { id: string }[] };
  const marca = (key: string) => app.change((read: { items: Record<string, number> }) => app.mark(read.items, key, true));
  const jornada = (i: number, note: object) =>
    localStorage.setItem("clube.jornada.v1", JSON.stringify({ current: 0, notes: Object.assign([{}, {}, {}, {}], { [i]: note }) }));

  beforeEach(() => {
    progresso("nada");
    app.change((read: { items: object }) => void (read.items = {}));
  });

  it.each([
    ["tarefa marcada", (doc: string, part: string) => `${doc}/${part}/uma-tarefa`],
    ["projeto escolhido", (doc: string, part: string) => `escolha/${doc}/${part}/um-projeto`],
  ])("põe o roadmap em estudando com %s, sem contar parte", (_, key) => {
    const doc = roadmap();
    expect(status(doc.id)).toBe("não comecei");
    marca(key(doc.id, doc.parts[0].id));
    expect(status(doc.id)).toBe("estudando");
    expect(de(doc.id).done).toBe(0);
  });

  it.each([
    ["um exercício marcado", { checks: [false, true], draft: "" }],
    ["um rascunho escrito", { checks: [false, false], draft: "Quero trabalhar com dados" }],
  ])("põe a Etapa em estudando com %s na Jornada", (_, note) => {
    for (const [i, stage] of app.docs.slice(0, 4).entries()) {
      localStorage.removeItem("clube.jornada.v1");
      expect(status(stage.id)).toBe("não comecei");
      jornada(i, note);
      expect(status(stage.id)).toBe("estudando");
      expect(app.docs.slice(0, 4).filter((d: Doc) => status(d.id) === "estudando")).toHaveLength(1);
      expect(de(stage.id).done).toBe(0);
    }
  });

  it("não conta rascunho em branco", () => {
    jornada(0, { checks: [false, false], draft: "   \n" });
    expect(status(app.docs[0].id)).toBe("não comecei");
  });

  it("aparece na tabela e na nota geral", () => {
    jornada(1, { checks: [true, false] });
    const all = app.docs.map(app.dados);
    expect(parseCsv(win.CADERNO.tabela(all))[2].slice(2, 4)).toEqual(["estudando", "0"]);
    expect(win.CADERNO.notaGeral(all)).toContain(`## Em andamento\n\n- [ ] [${app.docs[1].title}]`);
  });
});
