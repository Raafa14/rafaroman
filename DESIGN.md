# DESIGN.md · Sistema de diseño de rafaroman.com

Resumen del diseño **tal como está en el código**. Si algo de aquí no coincide con el código,
manda el código: `css/tokens.css` (valores) y `guia/index.html` (cómo se ve). Actualiza este
archivo cuando cambie el diseño.

- Valores exactos: [`css/tokens.css`](css/tokens.css)
- Guía viva (con la maqueta de la portada): [`guia/index.html`](guia/index.html)
- Reglas de trabajo y del código: [`CLAUDE.md`](CLAUDE.md)

## 1. La idea

**Espacio profundo y un agujero negro.** Fondo azul noche casi negro, un único color de acento
(lila) y un agujero negro como pieza central que atrae todo lo que hay alrededor.
La frase de la web lo resume: «Diseño webs que atraen a tus clientes como la gravedad».

- Diseño elegido: «08 · Dos columnas con agujero negro». Nombre a la izquierda, agujero a la derecha.
- Tema oscuro único, a propósito. No hay modo claro.
- Todo lo que se mueve tiene un motivo físico: gravedad, órbitas, ondas, luz que se curva.
- Sobrio en reposo, vivo al tocarlo: los efectos aparecen al pasar el ratón o al pulsar.

## 2. Color

Un solo acento. Fondos y textos son fijos; solo el acento cambia con el selector de color.

| Token | Valor | Uso |
|---|---|---|
| `--c-vacio` | `#07061a` | Lo más oscuro: viñetas, centro de la escena |
| `--c-espacio` | `#0e0c2b` | Fondo base de la página |
| `--c-nebulosa` | `#1d1650` | Superficies elevadas y degradados del fondo |
| `--c-nebulosa-alta` | `#2a2070` | Hover de superficies |
| `--c-borde` | `#3a3180` | Divisores decorativos (no controles) |
| `--c-lila` | `#b49cff` | **Acento**: botón primario, «Rafa Roman», destacados |
| `--c-lila-claro` | `#d9ccff` | Brillos, hover, anillo de foco |
| `--c-lila-oscuro` | `#8d72e8` | Botón relleno en reposo |
| `--c-texto` | `#efeaff` | Texto principal (16:1) |
| `--c-texto-suave` | `#aaa3d6` | Texto secundario (8:1) |
| `--c-sobre-lila` | `#160f3d` | Texto encima del acento (7,8:1) |
| `--c-horizonte` | `#000000` | Solo el horizonte del agujero |
| `--c-disco` | `#ffd9b8` | Núcleo caliente del disco. **Solo dentro del agujero negro** |

**Temas del acento** (`js/tema.js` pone `<html data-tema>`; morado al cargar, se mantiene al
cambiar de página):

| Tema | `--c-lila` | `--c-lila-claro` | `--c-lila-oscuro` | `--c-sobre-lila` |
|---|---|---|---|---|
| Morado (principal) | `#b49cff` | `#d9ccff` | `#8d72e8` | `#160f3d` |
| Rojo coral | `#ff6b86` | `#ffc4cf` | `#e64a67` | `#2b0a13` |
| Naranja suave | `#ffa25e` | `#ffd6b3` | `#e9823a` | `#2b1405` |

Reglas:
- Usa siempre los tokens `--c-lila*`; así el cambio de tema llega solo.
- Las mezclas se hacen con `color-mix(in oklab, ...)` a partir de los tokens, nunca con colores nuevos.
- Contraste mínimo AA: 4,5:1 en texto, 3:1 en controles.

## 3. Tipografía

| Familia | Token | Para qué |
|---|---|---|
| **Sora** (500–700) | `--f-display` | Títulos y el nombre «Rafa Roman» |
| **Manrope** (400–700) | `--f-texto` | Texto corrido |
| **JetBrains Mono** (400–600) | `--f-mono` | Etiquetas en mayúsculas, la pila de tecnologías |

Escala fluida (de 360 a 1280 px de ancho, con `clamp()`):

| Token | Tamaño | Uso |
|---|---|---|
| `--t-etiqueta` | 11 → 12 px | Etiquetas mono, mayúsculas, `--tracking-etiqueta: 0.14em` |
| `--t-pequeno` | 14 → 15 px | Texto de tarjetas, notas |
| `--t-texto` | 16 → 18 px | Texto normal |
| `--t-subtitulo` | 20 → 24 px | Título de tarjeta |
| `--t-titulo` | 28 → 40 px | Títulos de sección |
| `--t-heroe` | 40 → 80 px | El nombre de la portada |

- Interlineado: títulos `1.05`, texto `1.6`. Párrafos de `62ch` como mucho (`--medida`).
- El nombre lleva las letras algo más juntas (`--tracking-nombre: -0.035em`).

## 4. Espacio y formas

- Espaciado en base 4 px: `--e-1` (4) · `--e-2` (8) · `--e-3` (12) · `--e-4` (16) · `--e-5` (24) ·
  `--e-6` (32) · `--e-7` (48) · `--e-8` (48 → 96, entre secciones).
- Margen lateral de página: `--e-margen` (16 → 48 px, nunca menos de 16) más `env(safe-area-inset-*)`.
- Ancho máximo del contenido: `--ancho-max` (1200 px).
- Radios: botón `0.5rem`, tarjeta `1rem`, pastilla `999px`.
- Foco: `--anillo-foco`, doble anillo (fondo + lila claro). Siempre visible.

## 5. Movimiento

Duraciones y curvas solo desde los tokens. Se anima solo `transform`, `opacity` y `filter`.

| Token | Duración | Uso |
|---|---|---|
| `--m-instante` | 60 ms | Luz de los botones al entrar el puntero |
| `--m-rapido` | 150 ms | Hover, foco, selectores |
| `--m-medio` | 300 ms | Aparición de elementos |
| `--m-lento` | 700 ms | Salir de la vista de proyectos, onda al pulsar, visor del CV |
| `--m-cruzar-pagina` | 450 ms | Cada mitad de «Caer al agujero» al cambiar de página |
| `--m-viaje` | 1600 ms | Transición completa «Cruzar el horizonte» |
| `--m-orbita` | 2,6 s | Una vuelta del anillo de luz de botones y tarjetas |
| `--m-giro-disco` | 14 s | Una vuelta del disco de acreción en reposo |
| `--m-orbita-proyectos` | 36 s | Una vuelta de los proyectos alrededor del disco |

Curvas:
- `--ease-salida` · `cubic-bezier(0.2, 0.8, 0.2, 1)`: general, rápido al inicio y suave al final.
- `--ease-gravedad` · `cubic-bezier(0.55, 0, 0.9, 0.3)`: caída, lenta al inicio y acelera hacia el centro.
- `--ease-emerger` · `cubic-bezier(0.16, 1, 0.3, 1)`: salir disparado del otro lado.

**Versión reducida obligatoria.** `js/movimiento.js` pone `data-movimiento="on|off"` en `<html>`
(sigue a `prefers-reduced-motion`, y el selector Animada / Estática manda). Con `off`, fundido corto o nada.

## 6. Efectos con nombre

| Efecto | Dónde | Archivo |
|---|---|---|
| **Agujero negro** | Columna derecha de la portada. WebGL que curva la luz, con dibujo 2D de respaldo | `js/agujero-webgl.js`, `js/agujero-negro.js` |
| **Cruzar el horizonte** | Al pulsar «Proyectos»: las estrellas y el texto caen al agujero (espaguetización), el negro llena la pantalla y los proyectos salen de otro agujero, que colapsa con un destello | `js/agujero-negro.js` |
| **Órbita** | Todo lo que se pulsa: halo, anillo de acreción que gira por el borde, tirón al pulsar (`--tiron: 0.96`), onda gravitatoria y, en tarjetas, lente que sigue al puntero e inclinación (máx. 7°) | `js/efectos.js`, `css/componentes.css` |
| **Órbita de proyectos** | Las tarjetas giran alrededor de un disco tumbado (escritorio, con animación) | `css/portada.css` |
| **Cristal** | Botones de borde y selectores: borde de luz blanca, fondo desenfocado, sombra lila que sigue al puntero | `css/componentes.css` |
| **Luz en el texto** | Un foco alumbra las letras bajo el ratón (blanco en el texto, lila claro en el nombre) | `js/luz-texto.js` |
| **Estela** | Línea de luz fina que deja el ratón y se apaga en 450 ms | `js/estela.js` |
| **Escupir / absorber** | El formulario de contacto sale del borde del botón «Contacto» con un muelle y vuelve a entrar | `js/contacto.js` |
| **Caer al agujero** | Al pasar entre la portada y «Sobre mí»: la página que se va cae girando al agujero y la nueva sale de él (View Transitions entre documentos; sin soporte, cambio normal) | `js/transicion-paginas.js`, `css/componentes.css` |
| **Visor del CV** | La hoja sale de «Ver mi CV» en un marco de cristal | `js/visor-cv.js` |

## 7. Componentes

| Clase | Qué es | Notas |
|---|---|---|
| `.boton.boton--primario` | Botón relleno de acento | **Uno por pantalla como mucho** |
| `.boton.boton--borde` | Botón de cristal | Contacto, Sobre mí, Volver… |
| `.tarjeta` | Tarjeta de proyecto o de contenido | `<article>` o `<a>` si lleva enlace. Lleva año (`.etiqueta`), `h3`, frase y `.tarjeta__pila` |
| `.tarjeta__pila` / `.pila` | Lista de tecnologías en pastillas mono | |
| `.etiqueta` | Texto pequeño, mono, mayúsculas | `.etiqueta--icono` con un SVG delante |
| `.insignia` | Pastilla con un punto que late | «Cursando 2º DAW» |
| `.selector` | Grupo de botones ES/EN, color y animación | `aria-pressed` marca la opción elegida |
| `.destacado` | Palabra resaltada en el acento | «Diseño» y «gravedad» en la frase |
| `.dialogo` + `.formulario` + `.campo` | Diálogo de contacto | Campos con borde `--c-borde-control`, obligatorios con `*` |

Un botón o tarjeta nueva usa `.boton` o `.tarjeta` y hereda el efecto Órbita. **No se inventan
otros efectos de hover.**

## 8. Responsive

- Móvil primero: los estilos sin consulta son los del móvil.
- Contenido primero: en móvil va antes el texto y las acciones que lo decorativo.
- Tamaños intrínsecos (`clamp()`, `min()`, `minmax()`, `auto-fill`) en lugar de breakpoints por dispositivo.
- `@container` para componentes; `@media (min-width)` solo para la página entera.
- Alto de pantalla en `svh` (portada); nunca `100vh`. Nunca scroll horizontal.
- Revisar siempre a **360, 768 y 1280 px**.

## 9. Referencias e inspiración

Webs que Rafa usa como referencia de diseño y animación. Sirven para ideas de movimiento y
presentación, no para copiar: lo que se coja se adapta a los tokens y al efecto Órbita de aquí.

- [prompt-motion.com](https://prompt-motion.com/): animaciones de interfaz descritas paso a paso.
- [demos.gsap.com](https://demos.gsap.com/): demos de GSAP (scroll, texto, transiciones). Ojo: aquí
  no se usan librerías sin el visto bueno de Rafa; se recrean con CSS y la Web Animations API.
- [skiper-ui.com](https://skiper-ui.com/): componentes con microinteracciones cuidadas.
- Figma: https://www.figma.com/design/WoEi8JI9yecWgfGEWXn1A7 (si no coincide con el código, manda el código).
