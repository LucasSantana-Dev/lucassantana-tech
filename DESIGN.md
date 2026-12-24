# Design System: Lucas Santana Portfolio 2026
**Project IDs:** `projects/11940467736549131072` (v1), `projects/15115657045286706662` (v2 motion refresh)

## 1. Visual Theme & Atmosphere
A cinematic neo-dark interface with product-grade precision. The mood is technical and polished:
high contrast surfaces, luminous cyan signal accents, and amber highlights for hierarchy and
achievement cues. Motion should feel intentional and directional, never playful or decorative-only.

Reference lineage:
- Stitch baseline: `projects/14150866373996469001` (Siza production style)
- Stitch generated portfolio screens:
  - `3d97ea6efb304698b666535e564613f7` (desktop hero)
  - `c744ecafefa84e979b23a35cdf53dab3` (desktop metrics/projects)
  - `d9488a2fc4154812a9d76e86e7152c6e` (desktop experience/contact)
  - `4a68d616923c46299d027c2fb23dc696` (mobile hero)
  - `ceb8a39945924c56a3731286850ba12f` (mobile metrics/projects)
  - `20b243dfb78b4a1090884aa53d2dab8b` (mobile experience/contact)
- Stitch v2 motion-refresh screens:
  - `6122fb3e2a8d4bc9ad85f2739d3b4ea8` (desktop landing refresh)
  - `cf763c27f0194b919ed49e56485360a1` (mobile landing refresh)

## 2. Color Palette & Roles
- **Graphite Deep Base (`#05070B`)**: Primary canvas for dark cinematic depth.
- **Midnight Surface (`#0B1018`)**: Main card and section backdrop.
- **Slate Tech Layer (`#101928`)**: Secondary layer for contrast separation.
- **Forge Purple (`#8B5CF6`)**: Primary interaction and motion accent.
- **Forge Purple Light (`#A78BFA`)**: Secondary highlight and gradient support.
- **Forge Purple Dark (`#6D28D9`)**: Pressed/active depth and contrast anchor.
- **Readable Primary (`#ECF3FF`)**: Headline and core text.
- **Readable Secondary (`#9FB6CD`)**: Supporting copy and contextual text.

## 3. Typography Rules
- **Display Headline:** Sora, heavy weights (700-800), tight leading.
- **Body/UI:** DM Sans, medium legibility for dense engineering narrative.
- **Technical Labels:** IBM Plex Mono for tags, sources, and metadata rails.
- Strong hierarchy through size and weight first; color is secondary support.

## 4. Component Stylings
- **Buttons/Links:** Underline-on-hover text links with cyan/amber emphasis.
- **Cards/Containers:** Rounded `16px`-`20px`, thin cool-toned borders, translucent dark fill.
- **Inputs/Forms:** Not primary in this site version; if introduced, use high-contrast dark fields.
- **Depth:** Soft long shadows (`0 24px 72px rgba(0,0,0,0.5)`), no hard drop shadows.
- **Badges/Pills:** Full rounded with mono labels and muted border tint.
- **Motion Surfaces:** Scroll-progress rail, moving signal strip, and pinned narrative cards.

## 5. Layout Principles
- Desktop max content width near `1100px` with generous vertical rhythm.
- Hero uses asymmetric two-column composition (copy dominant, portrait secondary).
- Hero introduces vertical parallax on media plate with responsive glow.
- Deep-dive section uses a pinned explanatory panel and scrolling case cards.
- Section rhythm alternates directional entrances to avoid repetitive motion patterns.
- Mobile collapses to single-column without reducing visual density of key sections.
- Section order: Hero → Impact → Featured → Deep Dives → Experience → Skills → Contact.

## Clube do Código (`public/clube`)

Tem identidade própria (lousa); o resto deste arquivo é do portfólio e não vale lá.

- Logo: Lucky segurando a bandeira coral com o nome em duas linhas, em Dela Gothic One. Arquivo `logo.webp`.
- A arte nasce de imagem oficial do Clube. Personagem não se desenha em código, e o nome não sai de gerador de imagem.
- Altura mínima no cabeçalho: 96 px. Abaixo disso o nome não se lê.
- Favicon: só a cabeça do Lucky (`favicon.png`). Compartilhamento: `clube-capa.jpg`, 1200x630.
- Descartado: símbolo geométrico ao lado do nome em fonte comum. Serve pra qualquer app e não diz nada sobre a turma.
- Modo escuro: a mesma lousa de luz apagada. Cada seção guarda o seu matiz em tom fundo e chapado; nada de cinza genérico, gradiente ou brilho.
- As cores vivas viram acento no escuro: tiras do título, botões, etapa ativa, marcado e etiqueta "Treino".
- CSS usa token de papel (`--superficie`, `--texto`, `--jornada`...), não a cor direta. O escuro sobrescreve uma vez em `:root[data-tema=escuro]`, só em tela.
- Segue o sistema até a pessoa escolher no botão do cabeçalho; a escolha fica em `clube.tema.v1`. Sem JavaScript, a página fica clara.
