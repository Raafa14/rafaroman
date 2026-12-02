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
- Fuentes de Google Fonts: Unbounded (títulos), Manrope (texto), JetBrains Mono (etiquetas).
- Nada de librerías externas salvo que Rafa lo apruebe.

## Archivos separados (regla de Rafa)

HTML, CSS y JS siempre en archivos distintos, para que todo esté ordenado y haya los mínimos fallos.

- Prohibido `<style>` dentro del HTML y atributos `style="..."`.
- Prohibido `<script>` con código dentro del HTML y atributos `onclick` y similares.
  El HTML solo enlaza: `<link rel="stylesheet" href="...">` y `<script type="module" src="...">`.
- Si hace falta un valor por elemento (un color, un tamaño), se usa una clase o un atributo
  `data-*` y la regla vive en el CSS.
- JS solo cambia estado (clases, atributos, `hidden`, animaciones con la Web Animations API);
  el aspecto se decide en CSS.

## Estructura

```
index.html            portada: saludo, agujero negro y proyectos
favicon.svg           icono del sitio
guia/index.html       guía de estilos viva, con la maqueta de la portada
css/tokens.css        tokens de diseño: ÚNICA fuente de color, tipo, espacio y movimiento
css/componentes.css   base y componentes reutilizables
css/portada.css       estilos solo de la portada
css/guia.css          estilos solo de la guía
js/movimiento.js      preferencia de animación (sistema + interruptor)
js/agujero-negro.js   estrellas, agujero 2D de respaldo y transición «Cruzar el horizonte»
js/agujero-webgl.js   agujero negro en WebGL: trazado de la luz curvada por la gravedad
js/idioma.js          textos ES/EN y selector de idioma
js/portada.js         arranque de la portada (viaje, historial, idioma)
js/guia.js            arranque de la página de la guía
```

Cada página nueva tiene su propio `js/<pagina>.js` de arranque y, si necesita estilos
propios, su `css/<pagina>.css`. Lo reutilizable va a `componentes.css`.

## Guía de estilos

- `guia/index.html` es la referencia visual. Antes de cambiar el diseño, cámbialo en la guía
  y enséñaselo a Rafa.
- Nunca escribas un color, tamaño de letra, espacio o duración literal fuera de `css/tokens.css`.
  Si falta un valor, añade un token nuevo con un comentario de uso.
- Un solo acento: lila (`--c-lila`). `--c-disco` solo se usa dentro del agujero negro.
- Un botón relleno (primario) por pantalla como mucho.
- Nombres de clases, variables y funciones en español, en minúsculas y con guiones
  (`.tarjeta__pila`, `--c-texto-suave`, `crearViaje`).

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
  en `<html>`: por defecto sigue a `prefers-reduced-motion`, y el interruptor de animación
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
3. Probar con la animación encendida y apagada (interruptor y `prefers-reduced-motion`).
4. Consola del navegador sin errores.
5. Navegar con teclado (Tab) por toda la página.
6. Comprobar que no hay `style=`, `<style>` ni `<script>` con código en el HTML:
   `grep -rnE 'style=|<style|onclick=|<script>' --include=*.html .` no debe devolver nada.

## Git

- Trabaja en una rama, nunca directamente en `main`.
- Commits pequeños, en español, con prefijo: `feat:`, `fix:`, `estilo:`, `docs:`, `refactor:`.
- **Pregunta siempre a Rafa antes de hacer push o abrir un pull request.**
- No subas archivos con secretos ni datos personales que Rafa no haya pedido publicar.

## Publicación

GitHub Pages sirve la rama `main` desde la raíz. Todas las rutas son relativas
(`css/...`, `../css/...`) para que funcionen en `https://<usuario>.github.io/rafaroman/`.
