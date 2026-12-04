---
paths:
  - "css/**"
---
# CSS

- Si falta un valor, añade un token nuevo en `css/tokens.css` con un comentario de uso.
- `--c-disco` solo dentro del agujero negro. El selector de color cambia el acento con `<html data-tema>`:
  usa siempre `--c-lila*` y el cambio llega solo.
- Lo reutilizable va a `componentes.css`; lo de una página, a `css/<pagina>.css`.
- Móvil primero: sin consulta, estilos de móvil; las consultas solo añaden. `@container` para componentes,
  `@media (min-width)` solo para la página entera.
- Medidas intrínsecas (`clamp()`, `min()`, `minmax()`, `repeat(auto-fill, ...)`), no anchos fijos.
- Altura con `svh` (o `dvh` si debe seguir a la barra del navegador). Nunca `100vh`.
- Márgenes laterales con `env(safe-area-inset-*)`, nunca menos de 16 px. Sin scroll horizontal.
- Foco visible siempre (`--anillo-foco`), objetivos táctiles de 44 px, contraste AA.
- Anima solo `transform`, `opacity` y `filter`, con tokens `--m-*` y `--ease-*`, y con versión
  reducida bajo `[data-movimiento="off"]`.
