import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type Doc = { id: string; title: string; kind: string };
type Win = Window & { CLUBE: Doc[]; CADERNO: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
const win = window as unknown as Win;
const source = (file: string) => readFileSync(resolve(process.cwd(), "public/clube", file), "utf8");
const load = (file: string) => new Function(source(file))();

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
