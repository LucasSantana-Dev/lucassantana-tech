import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (file: string) => readFileSync(resolve(process.cwd(), "public/clube", file), "utf8");
const body = source("index.html").match(/<body>([\s\S]*)<\/body>/)![1];
const key = "clube.jornada.v1";
const saved = () => JSON.parse(localStorage.getItem(key)!);

// Cada aba tem a própria página e o próprio endereço. Só o localStorage é o mesmo.
// O aviso do navegador (evento storage) só chega quando o teste chama avisa().
function aba() {
  const page = document.implementation.createHTMLDocument();
  page.body.innerHTML = body;
  const events = Object.assign(new EventTarget(), { CLUBE: (window as unknown as { CLUBE: object[] }).CLUBE, scrollTo() {} });
  const location = { hash: "", search: "" };
  new Function("window", "document", "location", source("clube.js"))(events, page, location);
  const draft = () => page.querySelector<HTMLTextAreaElement>("#draft")!;
  const boxes = () => [...page.querySelectorAll<HTMLInputElement>(".work input")];
  return {
    draft,
    marcados: () => boxes().map((box) => box.checked),
    aviso: () => page.querySelector("#local")!.textContent,
    escreve(text: string) {
      draft().value = text;
      draft().dispatchEvent(new Event("input"));
    },
    marca: (i: number) => boxes()[i].click(),
    etapa: (i: number) => page.querySelectorAll<HTMLButtonElement>("#steps button")[i].click(),
    abre(hash: string) {
      location.hash = "#" + hash;
      events.dispatchEvent(new Event("hashchange"));
    },
    avisa: (type = "storage") => events.dispatchEvent(new Event(type)),
  };
}

beforeAll(() => {
  for (const file of ["materiais.js", "caderno.js"]) new Function(source(file))();
  Element.prototype.scrollIntoView = () => {};
});
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("Jornada aberta em duas abas", () => {
  it("abrir o guia da Etapa na aba velha não apaga o rascunho da aba nova", () => {
    const velha = aba();
    const nova = aba();
    nova.escreve("Quero trabalhar com dados");
    velha.abre("se-posicionar");
    expect(saved().notes[0].draft).toBe("Quero trabalhar com dados");
    expect(velha.draft().value).toBe("Quero trabalhar com dados");
  });

  it("cada aba grava só o que a pessoa mudou nela", () => {
    const velha = aba();
    const nova = aba();
    nova.escreve("Rascunho da nova");
    velha.marca(1);
    nova.marca(0);
    velha.etapa(2);
    velha.escreve("Vaga A");
    nova.etapa(3);
    nova.marca(0);
    expect(saved().notes).toEqual([
      { draft: "Rascunho da nova", checks: [true, true] },
      { draft: "", checks: [false, false] },
      { draft: "Vaga A", checks: [false, false] },
      { draft: "", checks: [true, false] },
    ]);
  });

  it("desmarcar e apagar o texto também valem", () => {
    const velha = aba();
    const nova = aba();
    nova.escreve("Rascunho");
    nova.marca(0);
    velha.etapa(0);
    velha.marca(0);
    velha.escreve("");
    nova.etapa(0);
    expect(saved().notes[0]).toEqual({ draft: "", checks: [false, false] });
    expect(nova.marcados()).toEqual([false, false]);
  });

  it.each(["storage", "pageshow"])("com o evento %s, a tela mostra o que a outra aba gravou", (type) => {
    const velha = aba();
    const nova = aba();
    nova.escreve("Texto longo");
    nova.marca(1);
    velha.avisa(type);
    expect(velha.draft().value).toBe("Texto longo");
    expect(velha.marcados()).toEqual([false, true]);
    velha.escreve(velha.draft().value + " e mais um pouco");
    expect(saved().notes[0]).toEqual({ draft: "Texto longo e mais um pouco", checks: [false, true] });
  });

  it("a outra aba mudar de Etapa não tira esta do lugar nem mexe no cursor", () => {
    const velha = aba();
    const nova = aba();
    velha.escreve("Rascunho");
    velha.draft().setSelectionRange(3, 3);
    nova.etapa(2);
    velha.avisa();
    expect(velha.draft().value).toBe("Rascunho");
    expect(velha.draft().selectionStart).toBe(3);
  });
});

describe("Jornada sem poder salvar", () => {
  const naoSalvou = "Não deu pra salvar aqui. Copia seu texto antes de sair.";
  const erro = () => {
    throw new DOMException("bloqueado", "SecurityError");
  };

  it("com o armazenamento bloqueado, guarda o texto enquanto a aba está aberta", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(erro);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(erro);
    const pagina = aba();
    expect(pagina.aviso()).toBe(naoSalvou);
    pagina.escreve("Só nesta aba");
    pagina.marca(0);
    pagina.etapa(1);
    pagina.escreve("Outra etapa");
    pagina.abre("se-posicionar");
    pagina.avisa();
    expect(pagina.draft().value).toBe("Só nesta aba");
    expect(pagina.marcados()).toEqual([true, false]);
    pagina.etapa(1);
    expect(pagina.draft().value).toBe("Outra etapa");
    expect(pagina.aviso()).toBe(naoSalvou);
  });

  it("se o armazenamento parar de responder com a aba aberta, o texto continua na tela", () => {
    const pagina = aba();
    pagina.escreve("Já estava salvo");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(erro);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(erro);
    pagina.abre("se-posicionar");
    expect(pagina.draft().value).toBe("Já estava salvo");
    expect(pagina.aviso()).toBe(naoSalvou);
  });

  it("com o armazenamento cheio, guarda a mudança e grava quando der, sem apagar a da outra aba", () => {
    const pagina = aba();
    const cheio = vi.spyOn(Storage.prototype, "setItem").mockImplementation(erro);
    pagina.escreve("Ainda não gravei");
    pagina.marca(0);
    expect(pagina.aviso()).toBe(naoSalvou);
    cheio.mockRestore();
    aba().marca(1);
    pagina.etapa(1);
    expect(saved().notes[0]).toEqual({ draft: "Ainda não gravei", checks: [true, true] });
    expect(pagina.aviso()).toContain("ficam só neste navegador");
  });

  it.each(["{estragado", "null", "7", '"texto"', '{"current":9,"notes":5}', '{"current":"1","notes":[null,{"draft":3,"checks":"sim"}]}'])(
    "com %s salvo, começa em branco e volta a gravar",
    (raw) => {
      localStorage.setItem(key, raw);
      const pagina = aba();
      expect(pagina.draft().value).toBe("");
      expect(pagina.marcados()).toEqual([false, false]);
      pagina.escreve("Recomeço");
      expect(saved().current).toBe(0);
      expect(saved().notes[0]).toEqual({ draft: "Recomeço", checks: [false, false] });
      expect(pagina.aviso()).toContain("ficam só neste navegador");
    },
  );
});
