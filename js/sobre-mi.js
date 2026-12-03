/*
 * Arranque de la página «Sobre mí» (sobre-mi/index.html).
 * Fondo de estrellas, idioma, animación y los efectos de siempre en botones y paneles.
 * Las secciones aparecen con un fundido al entrar en pantalla (data-aparece → .aparecida).
 */

import { iniciarMovimiento, movimientoActivo } from "./movimiento.js?v=20261203n";
import { iniciarTema } from "./tema.js?v=20261203n";
import { Estrellas } from "./agujero-negro.js?v=20261203n";
import { iniciarIdioma } from "./idioma.js?v=20261203n";
import { iniciarEfectos } from "./efectos.js?v=20261203n";
import { iniciarEstela } from "./estela.js?v=20261203n";
import { iniciarLuzTexto } from "./luz-texto.js?v=20261203n";
import { iniciarAnalitica } from "./analitica.js?v=20261203n";

iniciarMovimiento();
iniciarTema();
iniciarAnalitica();
iniciarIdioma(document.documentElement, true);
new Estrellas(document.querySelector(".escena__estrellas"));
iniciarEfectos();
iniciarEstela();
iniciarLuzTexto();

/* Cada sección se asoma al entrar en pantalla. Sin IntersectionObserver o con la
   animación apagada, todo se ve desde el principio. */
const secciones = [...document.querySelectorAll("[data-aparece]")];
if ("IntersectionObserver" in window && movimientoActivo()) {
  document.documentElement.classList.add("con-aparicion");
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("aparecida");
      vigia.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  secciones.forEach((s) => vigia.observe(s));
}
