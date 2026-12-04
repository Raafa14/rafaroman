# CLAUDE.md · Portafolio de Rafa Roman

Habla siempre en español con Rafa. Web estática (HTML, CSS y JS como módulos ES, sin frameworks,
sin npm ni compilación) publicada en GitHub Pages desde `main` en rafaroman.com.

## Reglas que no se negocian
- HTML, CSS y JS en archivos separados: nada de `<style>`, `style=`, `onclick=` ni `<script>` con código
  en el HTML (solo se permite `<script type="application/ld+json">`). JS cambia estado; el aspecto, en CSS.
- Colores, tamaños, espacios y duraciones solo en `css/tokens.css`. Un solo acento: tokens `--c-lila*`.
- Todo lo que se pulsa usa `.boton` o `.tarjeta` (efecto «Órbita»); no inventes otro hover.
- Nombres de clases, variables y funciones en español, minúsculas y con guiones.
- Textos traducibles con `data-i18n`; las traducciones ES/EN viven en `js/idioma.js`.
- Ninguna librería externa sin el visto bueno de Rafa.
- No borres ni cambies `CNAME`. No subas secretos ni datos personales que Rafa no haya pedido publicar.
- Al cambiar un CSS o JS, sube el `?v=AAAAMMDD` en todos los HTML y en los `import` de `js/`.

## Dónde mirar
- `DESIGN.md`: sistema de diseño y referencias de inspiración (sección 9). `PENDIENTES.md`: lo que falta.
- `guia/index.html`: referencia visual. Un cambio de diseño se hace primero ahí y se enseña a Rafa.
  Si Figma no coincide con el código, manda el código; avisa a Rafa.
- `.claude/rules/`: reglas de HTML, CSS y JS que se cargan solas al tocar esos archivos.

## Comprobar antes de entregar
- `python3 -m http.server 8000` y revisar a 360, 768 y 1280 px, con animación encendida y apagada,
  consola sin errores y recorrido con Tab.
- `bash .github/scripts/comprobar-reglas.sh` y `npx html-validate index.html guia/index.html sobre-mi/index.html`.
  GitHub Actions repite esto y Lighthouse en cada PR.

## Flujo y Git
1. Trabaja en una rama, nunca en `main`. Commits pequeños en español: `feat:`, `fix:`, `estilo:`, `docs:`, `refactor:`.
2. Vista previa: publica la web y la guía como Artifact para que Rafa las vea sin desplegar.
3. **Cambio pequeño** (corrige o ajusta algo existente, sin archivos ni secciones nuevas, sin tocar el
   diseño ni el viaje, menos de ~30 líneas y comprobaciones en verde): se sube y se fusiona solo; avisa
   a Rafa en una línea.
4. **Cambio mediano o grande** (o si dudas): pregunta «¿Lo subo a GitHub?» y luego «¿Lo fusiono?»,
   cada vez con una tarjeta de decisión Sí / No, nunca solo en texto. Nada llega a `main` sin ese sí.
5. Antes de fusionar: `/code-review` y `/security-review` sobre el diff (arregla lo que salga), Actions en
   verde, y una línea en el PR con lo que dijo cada revisión.
