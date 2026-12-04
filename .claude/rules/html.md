---
paths:
  - "**/*.html"
  - "sitemap.xml"
  - "img/**"
  - "cv/**"
---
# HTML, contenido e imágenes

- Cada página nueva: su `js/<pagina>.js` de arranque, su `css/<pagina>.css` si lo necesita, y entrada en `sitemap.xml`.
- Rutas siempre relativas (`css/...`, `../css/...`).
- HTML semántico, `lang` correcto, un único `h1`. Lo decorativo (agujero, estrellas) con `aria-hidden="true"`.
- Mejora progresiva: los enlaces funcionan sin JS («Proyectos» apunta a `#proyectos`).
- Un botón relleno (primario) por pantalla como mucho.

## Añadir un proyecto real
1. En `index.html`, copia un `<article class="tarjeta" data-sale>` dentro de `.rejilla-proyectos`
   (con web o repo: `<a class="tarjeta" href="..." data-sale>`).
2. Lleva año (`.etiqueta`), nombre (`h3`), una frase con el problema que resuelve y para quién (`p`)
   y las tecnologías (`.tarjeta__pila`). Textos con `data-i18n` y traducción en `js/idioma.js`.
3. Imágenes en `img/` como WebP, con `alt`, `width` y `height`.

## Imágenes y CV
- Única excepción al WebP: `img/og-rafaroman.jpg` (Open Graph). Si cambia la portada, rehacerla a
  2400×1260 y menos de 300 KB.
- Si cambia `cv/rafael-roman-nieto-cv.pdf`, rehaz también `img/cv-rafael-roman-nieto.webp`.

## Contacto y analítica
- «Contacto» es un `mailto:` que `js/contacto.js` convierte en diálogo con Web3Forms. La clave del campo
  `access_key` es pública por diseño. No quites el campo trampa `botcheck`.
- Mientras la clave sea `PON-AQUI-LA-CLAVE-DE-WEB3FORMS` o el `<meta name="umami-id">` sea
  `PON-AQUI-EL-ID-DE-UMAMI`, queda el `mailto:` y no se carga analítica.
- Para contar un clic en Umami: `data-umami-event="nombre"`.
