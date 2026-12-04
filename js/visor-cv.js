/*
 * Visor del CV (sobre-mi/index.html).
 * «Ver mi CV» es un enlace al PDF; con JS abre un <dialog> con la hoja del CV que sale
 * del botón pulsado y, al cerrar, vuelve a entrar en él. Con la animación apagada,
 * se abre y se cierra sin más. El aspecto vive en css/sobre-mi.css (.visor-cv).
 */

import { movimientoActivo } from "./movimiento.js?v=20261204b";
import { subirEstela } from "./estela.js?v=20261204b";

const token = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
const ms = (nombre, porDefecto) => parseFloat(token(nombre)) || porDefecto;

/* Transformación que lleva la caja del visor a la del botón */
function haciaBoton(boton, visor) {
  const b = boton.getBoundingClientRect();
  const v = visor.getBoundingClientRect();
  const dx = b.left + b.width / 2 - (v.left + v.width / 2);
  const dy = b.top + b.height / 2 - (v.top + v.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${b.width / v.width}, ${b.height / v.height})`;
}

/**
 * @param {Iterable<HTMLAnchorElement>} enlaces  botones «Ver mi CV»
 * @param {HTMLDialogElement} visor
 */
export function iniciarVisorCv(enlaces, visor) {
  const lista = [...(enlaces || [])];
  if (!lista.length || !visor || typeof visor.showModal !== "function") return;
  let origen = lista[0];
  let animacion = null;

  function abrir() {
    animacion?.cancel();
    visor.classList.remove("visor-cv--cerrando");
    visor.showModal();
    subirEstela();   /* la estela del ratón, por encima del visor */
    if (!movimientoActivo()) return;
    animacion = visor.animate(
      [
        { transform: haciaBoton(origen, visor), opacity: 0, filter: "blur(6px)" },
        { opacity: 1, offset: 0.35 },
        { transform: "none", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: ms("--m-visor-cv", 700), easing: token("--ease-emerger") },
    );
  }

  function cerrar() {
    if (!visor.open || visor.classList.contains("visor-cv--cerrando")) return;
    if (!movimientoActivo()) { visor.close(); return; }
    visor.classList.add("visor-cv--cerrando");
    animacion?.cancel();
    const esta = visor.animate(
      [
        { transform: "none", opacity: 1, filter: "blur(0px)" },
        { opacity: 1, offset: 0.6 },
        { transform: haciaBoton(origen, visor), opacity: 0, filter: "blur(6px)" },
      ],
      { duration: ms("--m-visor-cv", 700) * 0.8, easing: token("--ease-gravedad"), fill: "forwards" },
    );
    animacion = esta;
    esta.finished.then(() => visor.close(), () => {}).finally(() => {
      if (animacion !== esta) return;
      esta.cancel();
      animacion = null;
      visor.classList.remove("visor-cv--cerrando");
    });
  }

  lista.forEach((boton) => {
    boton.setAttribute("aria-haspopup", "dialog");
    boton.addEventListener("click", (e) => {
      e.preventDefault();
      origen = boton;
      abrir();
    });
  });

  /* Esc, «Cerrar» y pulsar fuera de la hoja también lo devuelven al botón */
  visor.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  visor.querySelector("[data-cerrar-cv]")?.addEventListener("click", cerrar);
  visor.addEventListener("click", (e) => { if (e.target === visor) cerrar(); });
}
