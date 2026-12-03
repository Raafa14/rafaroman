/*
 * Lógica de la página de la guía: monta la maqueta de la portada
 * con el efecto del agujero negro y el selector de idioma.
 */

import { iniciarMovimiento } from "./movimiento.js?v=20261203u";
import { iniciarTema } from "./tema.js?v=20261203u";
import { Estrellas, crearAgujero, crearViaje } from "./agujero-negro.js?v=20261203u";
import { iniciarIdioma } from "./idioma.js?v=20261203u";
import { iniciarEfectos, agitarAlApuntar } from "./efectos.js?v=20261203u";
import { iniciarEstela } from "./estela.js?v=20261203u";
import { iniciarLuzTexto } from "./luz-texto.js?v=20261203u";

function iniciarMaqueta() {
  const escena = document.getElementById("maqueta");
  if (!escena) return;

  const estrellas = new Estrellas(escena.querySelector(".escena__estrellas"));
  const viaje = crearViaje({
    escena,
    agujero: escena.querySelector(".portada .agujero"),
    motor: crearAgujero(escena.querySelector(".portada .agujero")),
    portada: document.getElementById("maqueta-portada"),
    destino: document.getElementById("maqueta-proyectos"),
    caen: [...escena.querySelectorAll("[data-cae]")],
    estrellas,
  });

  const portada = document.getElementById("maqueta-portada");
  agitarAlApuntar(document.getElementById("ir-proyectos"), escena.querySelector(".portada .agujero"),
    () => !portada.hidden && !portada.getAnimations({ subtree: true }).some((a) => a.constructor === Animation));

  document.getElementById("ir-proyectos").addEventListener("click", (e) => {
    e.preventDefault();
    viaje.ir();
  });
  document.getElementById("volver").addEventListener("click", () => viaje.volver());

  /* En la maqueta las tarjetas de ejemplo no navegan */
  escena.querySelectorAll(".tarjeta").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

  iniciarIdioma(escena);
}

/* Los ejemplos de componentes no navegan ni envían nada */
document.querySelectorAll("form[data-demo]").forEach((f) => f.addEventListener("submit", (e) => e.preventDefault()));
document.querySelectorAll("#componentes a[href='#componentes']").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

iniciarMovimiento();
iniciarTema();
document.querySelectorAll(".agujero:not(.portada .agujero)").forEach((el) => crearAgujero(el));
iniciarMaqueta();
iniciarEfectos();
iniciarEstela();
iniciarLuzTexto();
