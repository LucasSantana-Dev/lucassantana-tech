import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (file: string) => readFileSync(resolve(process.cwd(), "public/clube", file), "utf8");
const page = new DOMParser().parseFromString(source("index.html"), "text/html");
const inline = [...page.head.querySelectorAll("script:not([src]):not([type])")];
const run = (code: string) => new Function(code)();
const root = document.documentElement;
const button = () => document.querySelector<HTMLButtonElement>(".tema")!;
const color = () => document.querySelector<HTMLMetaElement>("meta[name=theme-color]")!.content;
let dark = false;

// Carrega a página como o navegador: primeiro o script do <head>, depois o tema.js.
function open() {
  delete root.dataset.tema;
  document.head.innerHTML = '<meta name="theme-color" content="#0c4a38">';
  document.body.innerHTML = '<button class="tema" hidden></button>';
  run(inline[0].textContent!);
  const before = root.dataset.tema;
  run(source("tema.js"));
  return before;
}

beforeEach(() => {
  localStorage.clear();
  dark = false;
  window.matchMedia = () => ({ matches: dark, addEventListener: () => {} }) as unknown as MediaQueryList;
});

describe("tema do Clube", () => {
  it("o script do <head> roda antes do CSS e do tema.js, e já define data-tema", () => {
    expect(inline).toHaveLength(1);
    expect(inline[0].nextElementSibling?.getAttribute("href")).toBe("./clube.css");
    expect(page.querySelector('script[src="./tema.js"]')!.closest("body")).not.toBeNull();
    expect(open()).toBe("claro");
    dark = true;
    expect(open()).toBe("escuro");
    localStorage.setItem("clube.tema.v1", "claro");
    expect(open()).toBe("claro");
  });

  it("o botão aplica a escolha e ela vale na próxima visita", () => {
    open();
    expect(button().hidden).toBe(false);
    expect(button().textContent).toBe("Modo escuro");
    button().click();
    expect(root.dataset.tema).toBe("escuro");
    expect(button().textContent).toBe("Modo claro");
    expect(color()).toBe("#072b21");
    expect(localStorage.getItem("clube.tema.v1")).toBe("escuro");
    expect(open()).toBe("escuro");
    expect(button().textContent).toBe("Modo claro");
  });
});
