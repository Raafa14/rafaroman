/*
 * Arranque de la página «Sobre mí» (sobre-mi/index.html).
 * Fondo de estrellas, idioma, animación, formulario de contacto, visor del CV y los efectos de siempre.
 * Las secciones aparecen con un fundido al entrar en pantalla (data-aparece → .aparecida).
 */

import { iniciarMovimiento, movimientoActivo } from "./movimiento.js?v=20261204a";
import { iniciarTema } from "./tema.js?v=20261204a";
import { Estrellas } from "./agujero-negro.js?v=20261204a";
import { iniciarIdioma } from "./idioma.js?v=20261204a";
import { iniciarEfectos } from "./efectos.js?v=20261204a";
import { iniciarEstela } from "./estela.js?v=20261204a";
import { iniciarLuzTexto } from "./luz-texto.js?v=20261204a";
import { iniciarContacto } from "./contacto.js?v=20261204a";
import { iniciarVisorCv } from "./visor-cv.js?v=20261204a";
import { iniciarAnalitica } from "./analitica.js?v=20261204a";
import { iniciarTransicionPaginas } from "./transicion-paginas.js?v=20261204a";

iniciarMovimiento();
iniciarTema();
iniciarTransicionPaginas();
iniciarAnalitica();
iniciarIdioma(document.documentElement, true);
new Estrellas(document.querySelector(".escena__estrellas"));
iniciarEfectos();
iniciarEstela();
iniciarLuzTexto();
iniciarContacto(document.querySelectorAll("[data-contacto]"), document.getElementById("contacto"));
iniciarVisorCv(document.querySelectorAll("[data-ver-cv]"), document.getElementById("visor-cv"));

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
