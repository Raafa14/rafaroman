---
paths:
  - "js/**"
---
# JavaScript

- JS cambia estado (clases, atributos, `hidden`, Web Animations API); el aspecto lo decide el CSS.
  Solo puede poner variables CSS con datos al vuelo (posición del puntero: `--luz-x`, `--onda-x`...),
  nunca colores, tamaños ni duraciones.
- Consulta `movimientoActivo()` antes de animar; si es `false`, fundido corto o nada.
- Tras la transición a proyectos, el foco pasa al título de la sección.
- Como mucho un lienzo WebGL dibujando a la vez. Los lienzos animados leen `calidad()` de
  `js/rendimiento.js` y escuchan el evento `calidad`. Para probar un nivel:
  `localStorage.setItem("rr-calidad", "3:" + Date.now())` (0 completo, 3 ligero).
- Si puedes, prueba en un móvil real: el agujero negro gasta mucha GPU.
- Todos los `import` llevan `?v=AAAAMMDD` (el mismo que los HTML).
