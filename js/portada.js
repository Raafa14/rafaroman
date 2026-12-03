/*
 * Arranque de la portada (index.html).
 * Mejora progresiva: sin JS, «Proyectos» es un enlace normal a #proyectos.
 * Con JS, el paso entre portada y proyectos es el viaje al agujero negro,
 * y el botón Atrás del navegador hace el viaje de vuelta.
 */

import { iniciarMovimiento } from "./movimiento.js?v=20261203i";
import { Estrellas, crearAgujero, crearViaje } from "./agujero-negro.js?v=20261203i";
import { iniciarIdioma } from "./idioma.js?v=20261203i";
import { iniciarEfectos, agitarAlApuntar } from "./efectos.js?v=20261203i";
import { iniciarContacto } from "./contacto.js?v=20261203i";
import { iniciarEstela } from "./estela.js?v=20261203i";
import { iniciarLuzTexto } from "./luz-texto.js?v=20261203i";
import { iniciarAnalitica } from "./analitica.js?v=20261203i";

const escena = document.getElementById("escena");
const portada = document.getElementById("portada");
const proyectos = document.getElementById("proyectos");

/* Estado inicial: si se entra con #proyectos, se ven los proyectos directamente */
const empezarEnProyectos = location.hash === "#proyectos";
portada.hidden = empezarEnProyectos;
proyectos.hidden = !empezarEnProyectos;
document.documentElement.classList.add("con-js");
/* El viaje decide la posición: si el navegador restaurase el scroll al volver,
   el agujero se dibujaría donde la persona ya no está mirando */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

iniciarMovimiento();
iniciarAnalitica();
iniciarIdioma(document.documentElement, true);

const motor = crearAgujero(portada.querySelector(".agujero"));

const viaje = crearViaje({
  escena,
  agujero: portada.querySelector(".agujero"),
  motor,
  portada,
  destino: proyectos,
  caen: [...portada.querySelectorAll("[data-cae]")],
  estrellas: new Estrellas(escena.querySelector(".escena__estrellas")),
});

const botonProyectos = document.getElementById("ir-proyectos");

iniciarEfectos();
iniciarEstela();
iniciarLuzTexto();
iniciarContacto(document.querySelector("[data-contacto]"), document.getElementById("contacto"));
/* El agujero se agita al apuntar a «Proyectos», salvo mientras dura el viaje */
agitarAlApuntar(botonProyectos, portada.querySelector(".agujero"),
  () => !portada.hidden && !portada.getAnimations({ subtree: true }).some((a) => a.constructor === Animation));

async function volverAPortada() {
  await viaje.volver();
  botonProyectos.focus({ preventScroll: true });
}

botonProyectos.addEventListener("click", (e) => {
  e.preventDefault();
  if (!proyectos.hidden) return;
  history.pushState({ proyectos: true }, "", "#proyectos");
  viaje.ir();
});

document.getElementById("volver").addEventListener("click", (e) => {
  e.preventDefault();
  if (history.state?.proyectos) {
    history.back();               /* popstate hace el viaje de vuelta */
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    volverAPortada();
  }
});

window.addEventListener("popstate", () => {
  const quiereProyectos = location.hash === "#proyectos";
  /* el viaje sabe dónde está: si ya está en camino, encola la vuelta */
  if (quiereProyectos) viaje.ir();
  else volverAPortada();
});
