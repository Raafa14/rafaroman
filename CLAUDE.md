# CLAUDE.md · Portafolio de Rafa Roman

Instrucciones para cualquier sesión de Claude que trabaje en este repositorio.
Habla siempre en español con Rafa.

## Qué es

Portafolio personal de Rafa Roman. Web estática publicada en GitHub Pages.
Diseño elegido: «08 · Dos columnas con agujero negro». Fondo de espacio profundo,
el nombre «Rafa Roman» a la izquierda, agujero negro (WebGL, con dibujo 2D de respaldo) a la derecha y el
efecto «Cruzar el horizonte» al pulsar **Proyectos**.

## Tecnología

- HTML, CSS y JavaScript sin frameworks, sin paso de compilación y sin npm.
- JavaScript como módulos ES (`<script type="module">`).
- Fuentes de Google Fonts: Sora (títulos), Manrope (texto), JetBrains Mono (etiquetas).
- Nada de librerías externas salvo que Rafa lo apruebe.

## Archivos separados (regla de Rafa)

HTML, CSS y JS siempre en archivos distintos, para que todo esté ordenado y haya los mínimos fallos.

- Prohibido `<style>` dentro del HTML y atributos `style="..."`.
- Prohibido `<script>` con código dentro del HTML y atributos `onclick` y similares.
  El HTML solo enlaza: `<link rel="stylesheet" href="...">` y `<script type="module" src="...">`.
  Excepción: `<script type="application/ld+json">` con los datos estructurados para Google (son datos, no código).
- Si hace falta un valor por elemento (un color, un tamaño), se usa una clase o un atributo
  `data-*` y la regla vive en el CSS.
- JS solo cambia estado (clases, atributos, `hidden`, animaciones con la Web Animations API);
  el aspecto se decide en CSS.
- Excepción: JS puede poner variables CSS con datos que solo se conocen al vuelo, como la
  posición del puntero (`--luz-x`, `--inclinar-y`, `--onda-x`). Nunca colores, tamaños ni duraciones:
  esos salen siempre de los tokens.

## Estructura

```
DESIGN.md             resumen del sistema de diseño (colores, tipos, movimiento, efectos, referencias)
PENDIENTES.md         lo que falta en la web
index.html            portada: saludo, agujero negro y proyectos (lleva los datos estructurados Person)
robots.txt            permite rastrear todo y señala el sitemap
sitemap.xml           páginas que Google debe conocer (portada y «Sobre mí»); añade aquí cada página nueva
favicon.svg           icono del sitio
img/og-rafaroman.jpg  tarjeta al compartir el enlace (Open Graph, 2400×1260, JPG por compatibilidad con WhatsApp)
img/cv-rafael-roman-nieto.webp  la hoja del CV que se ve en el visor de «Sobre mí»
cv/rafael-roman-nieto-cv.pdf    el CV en PDF (A4) que se descarga; si cambia, rehaz también la imagen WebP
sobre-mi/index.html   «Sobre mí»: presentación, currículum, herramientas, lenguajes, IA y fuertes
guia/index.html       guía de estilos viva, con la maqueta de la portada (noindex: no sale en Google)
css/tokens.css        tokens de diseño: ÚNICA fuente de color, tipo, espacio y movimiento
css/componentes.css   base y componentes reutilizables
css/portada.css       estilos solo de la portada
css/guia.css          estilos solo de la guía
css/sobre-mi.css      estilos solo de «Sobre mí»
js/movimiento.js      preferencia de animación (sistema + selector Animada / Estática)
js/tema.js            color de la web: morado (principal), rojo o naranja; se mantiene entre páginas, al recargar, morado
js/agujero-negro.js   estrellas, agujero 2D de respaldo y transición «Cruzar el horizonte»
js/agujero-webgl.js   agujero negro en WebGL: trazado de la luz curvada por la gravedad
js/rendimiento.js     niveles de calidad del agujero y las estrellas según lo que aguante el equipo
js/idioma.js          textos ES/EN y selector de idioma
js/efectos.js         efecto «Órbita»: onda al pulsar, lente de las tarjetas, agujero que se agita
js/contacto.js        diálogo del formulario de contacto y envío a Web3Forms
js/visor-cv.js        visor del CV: sale de «Ver mi CV» con la hoja en un marco de cristal
js/estela.js          estela de luz que deja el ratón al moverse
js/luz-texto.js       foco de luz que alumbra las letras bajo el ratón
js/transicion-paginas.js  fundido suave al cambiar entre portada y «Sobre mí»
js/analitica.js       carga Umami (analítica sin cookies) solo en rafaroman.com
js/portada.js         arranque de la portada (viaje, historial, idioma)
js/guia.js            arranque de la página de la guía
js/sobre-mi.js        arranque de la página «Sobre mí»
.claude/settings.json               archivos que Claude no lee, para ahorrar tokens (`.claudeignore` no funciona: las reglas van aquí)
.github/workflows/calidad.yml       comprobaciones automáticas en cada PR
.github/scripts/comprobar-reglas.sh reglas de este archivo que se pueden comprobar con grep
.htmlvalidate.json    configuración del validador de HTML
.lighthouserc.json    páginas y umbrales de Lighthouse CI
```

Cada página nueva tiene su propio `js/<pagina>.js` de arranque y, si necesita estilos
propios, su `css/<pagina>.css`. Lo reutilizable va a `componentes.css`.

## Guía de estilos

- `guia/index.html` es la referencia visual. Antes de cambiar el diseño, cámbialo en la guía
  y enséñaselo a Rafa.
- Nunca escribas un color, tamaño de letra, espacio o duración literal fuera de `css/tokens.css`.
  Si falta un valor, añade un token nuevo con un comentario de uso.
- Un solo acento: lila (`--c-lila`). `--c-disco` solo se usa dentro del agujero negro.
  El selector de color (`js/tema.js`) cambia ese acento a rojo o naranja con `<html data-tema>`;
  usa siempre los tokens `--c-lila*` y el cambio llega solo. Se mantiene al pasar a otra página
  de la web (sessionStorage); al recargar, morado.
- Un botón relleno (primario) por pantalla como mucho.
- Nombres de clases, variables y funciones en español, en minúsculas y con guiones
  (`.tarjeta__pila`, `--c-texto-suave`, `crearViaje`).
- Todo lo que se pulsa usa el efecto «Órbita» (halo, anillo de acreción, tirón, onda y,
  en tarjetas, lente). Un botón o tarjeta nueva usa `.boton` o `.tarjeta` y lo hereda;
  no inventes otro efecto de hover. Ver la sección Componentes de la guía.
- Referencia en Figma: https://www.figma.com/design/WoEi8JI9yecWgfGEWXn1A7. Si Figma y el
  código no coinciden, mandan `css/tokens.css` y la guía; avisa a Rafa de la diferencia.

## Añadir un proyecto real

1. En `index.html`, copia un `<article class="tarjeta" data-sale>` dentro de `.rejilla-proyectos`.
   Si tiene web o repositorio, usa `<a class="tarjeta" href="..." data-sale>`.
2. Cada tarjeta lleva: año (`.etiqueta`), nombre (`h3`), una frase con el problema que resuelve
   y para quién (`p`) y las tecnologías (`.tarjeta__pila`).
3. Los textos traducibles llevan `data-i18n` y su traducción ES/EN va en `js/idioma.js`.
4. Las imágenes, si las hay, en `img/` como WebP, con `alt`, `width` y `height`.
   La única excepción es la imagen Open Graph (`img/og-rafaroman.jpg`), en JPG: si cambia el
   diseño de la portada, vuelve a hacerla a 2400×1260 (doble de 1200×630, para que no salga borrosa) y menos de 300 KB.

## Formulario de contacto

- «Contacto» es un `mailto:` que `js/contacto.js` convierte en un `<dialog>` con el formulario.
  Sin JS, o mientras la clave siga siendo `PON-AQUI-LA-CLAVE-DE-WEB3FORMS`, se queda el `mailto:`.
- Lo recibe Web3Forms (https://web3forms.com) y lo reenvía al correo de Rafa. La clave va en el
  campo oculto `access_key` de `index.html`: es pública por diseño, solo permite enviar a ese correo.
- El campo oculto `botcheck` es la trampa para bots: no lo quites.

## Analítica

- Umami Cloud (https://umami.is), plan Hobby gratuito: sin cookies y sin banner de consentimiento.
- El identificador de la web va en `<meta name="umami-id">` de `index.html`. Mientras siga siendo
  `PON-AQUI-EL-ID-DE-UMAMI`, no se carga nada.
- `js/analitica.js` solo carga el script en rafaroman.com: local, GitHub Actions y vistas previas no cuentan.
- Para contar un clic como evento, añade `data-umami-event="nombre"` al enlace o botón.

## Responsive

- **Contenido primero**: en móvil, primero el texto y las acciones; lo decorativo después.
- **Móvil primero**: los estilos sin consulta son los del móvil; las consultas solo añaden.
- **Diseño intrínseco**: `clamp()`, `min()`, `minmax()` y `repeat(auto-fill, ...)` en lugar
  de anchos fijos y breakpoints por dispositivo.
- **Container queries** (`@container`) cuando un componente cambia según su espacio.
  `@media (min-width)` solo para cosas de la página entera.
- Altura de pantalla con `svh` (portada) y `dvh` solo cuando algo deba seguir a la barra del
  navegador. Nunca `100vh`.
- Márgenes laterales con `env(safe-area-inset-*)`; nunca menos de 16 px.
- Ningún ancho de página provoca scroll horizontal.

## Movimiento

- Toda animación tiene versión reducida. `js/movimiento.js` pone `data-movimiento="on|off"`
  en `<html>`: por defecto sigue a `prefers-reduced-motion`, y el selector Animada / Estática
  manda sobre el sistema y se recuerda.
- En JS, consulta `movimientoActivo()` antes de animar; si es `false`, haz un fundido corto o nada.
- Anima solo `transform`, `opacity` y `filter`. Duraciones y curvas desde los tokens `--m-*`
  y `--ease-*`.

## Accesibilidad

- HTML semántico, `lang` correcto, un único `h1` por página.
- Contraste mínimo AA (4,5:1 texto, 3:1 controles). Los tokens de texto ya lo cumplen.
- Foco visible siempre (`--anillo-foco`). Objetivos táctiles de 44 px como mínimo.
- Los elementos decorativos (agujero negro, estrellas) llevan `aria-hidden="true"`.
- Mejora progresiva: los enlaces funcionan sin JS (p. ej. «Proyectos» apunta a `#proyectos`).
- Tras la transición a proyectos, el foco pasa al título de la sección.

## Idiomas

- Español por defecto, inglés con el selector ES/EN. Los textos traducibles llevan
  `data-i18n="clave"` y las traducciones viven en `js/idioma.js`, no repartidas por el HTML.

## Cómo comprobar un cambio antes de entregarlo

1. Servir en local: `python3 -m http.server 8000` desde la raíz y abrir `http://localhost:8000/`.
2. Revisar a 360, 768 y 1280 px de ancho: sin scroll horizontal ni textos cortados.
3. Probar con la animación encendida y apagada (selector Animada / Estática y `prefers-reduced-motion`).
4. Consola del navegador sin errores.
5. Navegar con teclado (Tab) por toda la página.
6. Comprobar que no hay `style=`, `<style>` ni `<script>` con código en el HTML:
   `grep -rnE 'style=|<style|onclick=|<script>' --include=*.html .` no debe devolver nada.
7. Rendimiento:
   - Imágenes en WebP y con `width`/`height` para que la página no salte al cargar.
   - Como mucho un lienzo WebGL dibujando a la vez (el agujero de la portada o el del viaje).
   - Los lienzos animados leen `calidad()` de `js/rendimiento.js` (resolución y tope de 30 fps)
     y escuchan el evento `calidad`. El agujero mide su ritmo y baja de nivel solo si va lento.
     Para probar un nivel: `localStorage.setItem("rr-calidad", "3:" + Date.now())` (0 completo, 3 ligero).
   - Nada de librerías nuevas sin el visto bueno de Rafa.
   - Siempre que se pueda, probar en un móvil real: el agujero negro gasta mucha GPU.
8. Accesibilidad: foco visible en todo, objetivos de 44 px, contraste AA y `aria-hidden` en lo decorativo.

Los puntos 6 y parte del 7 y 8 los repite GitHub Actions (`.github/workflows/calidad.yml`) en cada
pull request: reglas con grep, validador de HTML (html-validate) y Lighthouse CI. Para lanzarlos en local:
`bash .github/scripts/comprobar-reglas.sh`, `npx html-validate index.html guia/index.html sobre-mi/index.html` y
`npx @lhci/cli autorun` (con `CHROME_PATH` apuntando a un Chrome). Lighthouse mide con WebGL apagado
porque los servidores de GitHub no tienen tarjeta gráfica; el rendimiento solo avisa y lo demás bloquea.

## Revisión de cada pull request

Antes de pedir a Rafa que fusione un PR (y antes de fusionar uno pequeño por tu cuenta):

1. Pasa `/code-review` sobre el diff de la rama y arregla lo que encuentre.
2. Pasa `/security-review` y arregla lo que encuentre. Atención especial a formularios, `fetch`,
   enlaces externos, claves y cualquier texto que venga de fuera y acabe en la página.
3. Espera a que las comprobaciones de GitHub Actions salgan en verde.
4. En la descripción del PR, apunta en una línea qué dijo cada revisión
   (p. ej. «/code-review: sin hallazgos · /security-review: 1 arreglado»).

## Flujo de trabajo con Rafa

1. Vista previa: publica la web y la guía como Artifact para que Rafa las vea sin desplegar.
2. Rafa da el visto bueno.
3. Push a la rama de trabajo y pull request contra `main` (preguntando antes si no es un cambio pequeño; ver Git).
4. Fusionar el PR. GitHub Pages tarda uno o dos minutos en publicar rafaroman.com.
5. Si la web da 404, lo primero es comprobar que el PR está fusionado y que `main` tiene
   `index.html` y `CNAME`.

## Git

- Trabaja en una rama, nunca directamente en `main`.
- Commits pequeños, en español, con prefijo: `feat:`, `fix:`, `estilo:`, `docs:`, `refactor:`.
- **Cambios pequeños: se suben y se fusionan solos, sin preguntar.** Después, avisa a Rafa
  en una línea de qué se ha publicado. Es pequeño si cumple todo esto:
  - Arregla un fallo o ajusta algo que ya existe (un texto, un color de token, un margen, una línea de JS).
  - No añade secciones, componentes, páginas, archivos ni librerías.
  - No cambia el diseño elegido ni el comportamiento del viaje, solo lo corrige.
  - Toca pocas líneas (orientativo: menos de unas 30) y pasa las comprobaciones de abajo.
- **Cambios medianos o grandes** (funciones nuevas, efectos nuevos, rediseños, cambios de
  estructura, CLAUDE.md salvo correcciones menores): pregunta antes «¿Lo subo a GitHub?» **con una
  tarjeta de decisión con botones Sí y No**, nunca solo en texto. Si dice que sí, haz push y abre
  (o actualiza) el pull request contra `main`. Si dice que no, se queda en local, en la rama.
  Para fusionar, pregunta «¿Lo fusiono?» con otra tarjeta de Sí y No.
- Si dudas entre pequeño y mediano, trátalo como mediano y pregunta.
- No subas archivos con secretos ni datos personales que Rafa no haya pedido publicar.

## Publicación

GitHub Pages sirve la rama `main` desde la raíz. Todas las rutas son relativas
(`css/...`, `../css/...`) para que funcionen en `https://<usuario>.github.io/rafaroman/`.
GitHub Pages guarda los archivos en caché unos 10 minutos. Para que nadie vea el HTML nuevo
con el CSS viejo, los `<link>` y `<script>` de cada página llevan `?v=AAAAMMDD`: cuando
cambies un CSS o JS, actualiza ese número en `index.html`, `guia/index.html` y en todos los
`import ... from "./x.js?v=..."` de `js/` (sin él, el navegador sigue usando los módulos viejos).
El dominio propio es `rafaroman.com`, definido en el archivo `CNAME` de la raíz:
no lo borres ni lo cambies.
