/*
 * Arranque de la portada (index.html).
 * Mejora progresiva: sin JS, «Proyectos» es un enlace normal a #proyectos.
 * Con JS, el paso entre portada y proyectos es el viaje al agujero negro,
 * y el botón Atrás del navegador hace el viaje de vuelta.
 */

import { iniciarMovimiento } from "./movimiento.js?v=20261204b";
import { iniciarTema } from "./tema.js?v=20261204b";
import { Estrellas, crearAgujero, crearViaje } from "./agujero-negro.js?v=20261204b";
import { iniciarIdioma } from "./idioma.js?v=20261204b";
import { iniciarEfectos, agitarAlApuntar } from "./efectos.js?v=20261204b";
import { iniciarContacto } from "./contacto.js?v=20261204b";
import { iniciarEstela } from "./estela.js?v=20261204b";
import { iniciarLuzTexto } from "./luz-texto.js?v=20261204b";
import { iniciarAnalitica } from "./analitica.js?v=20261204b";
import { iniciarTransicionPaginas } from "./transicion-paginas.js?v=20261204b";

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
iniciarTema();
iniciarAnalitica();
iniciarIdioma(document.documentElement, true);

iniciarTransicionPaginas(portada.querySelector(".agujero"));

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
iniciarContacto(document.querySelectorAll("[data-contacto]"), document.getElementById("contacto"));
/* El agujero se agita al apuntar a «Proyectos», salvo mientras dura el viaje */
agitarAlApuntar(botonProyectos, portada.querySelector(".agujero"),
  () => !portada.hidden && !portada.getAnimations({ subtree: true }).some((a) => a.constructor === Animation));

async function volverAPortada() {
  await viaje.volver();
  botonProyectos.focus({ preventScroll: true });
}

function irAProyectos() {
  if (!proyectos.hidden) return;
  history.pushState({ proyectos: true }, "", "#proyectos");
  viaje.ir();
}

function irAPortada() {
  if (proyectos.hidden) return;
  if (history.state?.proyectos) {
    history.back();               /* popstate hace el viaje de vuelta */
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    volverAPortada();
  }
}

botonProyectos.addEventListener("click", (e) => { e.preventDefault(); irAProyectos(); });
document.getElementById("volver").addEventListener("click", (e) => { e.preventDefault(); irAPortada(); });

/* ── Viajar con el scroll ────────────────────────────────────
 * Tres gestos hacia abajo al final de la página (rueda, deslizar el dedo hacia arriba
 * o ↓ / AvPág) hacen el viaje: en la portada, a proyectos; en proyectos, de vuelta.
 * Cada gesto antes del tercero se asoma un poco (las letras empiezan a caer al agujero,
 * o la órbita se cierra). Si se para un momento, todo vuelve a su sitio. */
const GESTOS = 3;
/* Tiempos desde los tokens (--m-olvido-gesto, --m-pausa-rueda) */
const tiempo = (nombre, porDefecto) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre)) || porDefecto;
const OLVIDO = tiempo("--m-olvido-gesto", 1600);   /* sin gestos: se deshace lo asomado */
const PAUSA = tiempo("--m-pausa-rueda", 200);      /* sin eventos de rueda: el siguiente es un gesto nuevo */
const DESLIZ = 50;       /* px de dedo hacia arriba para contar un gesto */
let gestos = 0;
let olvido = 0;
let ultimaRueda = 0;

const alFinal = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
const libre = () => !viaje.ocupado() && !document.querySelector("dialog[open]");

function asomar(fraccion) {
  if (portada.hidden) viaje.asomarOrbita(fraccion);
  else viaje.asomar(fraccion);
}

function gesto() {
  if (!libre()) return;
  clearTimeout(olvido);
  gestos += 1;
  if (gestos >= GESTOS) {
    gestos = 0;
    if (portada.hidden) irAPortada();
    else irAProyectos();
    return;
  }
  asomar(gestos / GESTOS);
  olvido = setTimeout(() => { gestos = 0; asomar(0); }, OLVIDO);
}

/* Un gesto es una racha de rueda separada por una pausa. La inercia de un trackpad
   (o el scroll con el que se llega al final) sigue siendo la misma racha: cuenta una vez. */
window.addEventListener("wheel", (e) => {
  const ahora = performance.now();
  const nueva = ahora - ultimaRueda > PAUSA;
  ultimaRueda = ahora;
  if (nueva && e.deltaY > 0 && !e.ctrlKey && alFinal()) gesto();
}, { passive: true });

let dedoY = null;
window.addEventListener("touchstart", (e) => { dedoY = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
window.addEventListener("touchmove", (e) => {
  if (dedoY === null || !alFinal()) return;
  if (dedoY - e.touches[0].clientY > DESLIZ) { dedoY = null; gesto(); }
}, { passive: true });

window.addEventListener("keydown", (e) => {
  if (!["ArrowDown", "PageDown"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.("input, textarea, select, [contenteditable]") || !alFinal()) return;
  gesto();
});

window.addEventListener("popstate", () => {
  const quiereProyectos = location.hash === "#proyectos";
  /* el viaje sabe dónde está: si ya está en camino, encola la vuelta */
  if (quiereProyectos) viaje.ir();
  else volverAPortada();
});
