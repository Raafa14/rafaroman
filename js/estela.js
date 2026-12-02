/*
 * Estela del ratón: al mover el ratón quedan unos puntos de luz lila que se apagan
 * enseguida, como polvo del disco de acreción. Solo con ratón (no en pantallas táctiles)
 * y solo con la animación encendida. Es decorativa: aria-hidden y sin eventos de puntero.
 *
 * La capa es un popover manual para estar en la capa superior del navegador: así la
 * estela también se ve encima del formulario de contacto. subirEstela() la vuelve a
 * poner la primera cuando se abre algo encima (un <dialog>).
 */

import { movimientoActivo } from "./movimiento.js";

const PUNTOS = 24;          /* puntos que se reutilizan en círculo */
const SEPARACION = 10;      /* px que hay que mover el ratón para soltar otro punto */

let capa = null;

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function mostrar() {
  if (!capa || typeof capa.showPopover !== "function") return;
  try {
    if (capa.matches(":popover-open")) capa.hidePopover();
    capa.showPopover();
  } catch { /* sin soporte de popover: la capa se queda como un div fijo */ }
}

/** Vuelve a poner la estela por encima de todo (llamar después de abrir un diálogo). */
export function subirEstela() {
  mostrar();
}

export function iniciarEstela() {
  if (capa) return;
  const raton = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!raton.matches) return;   /* en pantallas táctiles no hay estela */

  capa = document.createElement("div");
  capa.className = "estela";
  capa.setAttribute("aria-hidden", "true");
  capa.setAttribute("popover", "manual");
  const puntos = Array.from({ length: PUNTOS }, () => {
    const p = document.createElement("span");
    p.className = "estela__punto";
    capa.append(p);
    return p;
  });
  document.body.append(capa);
  mostrar();

  let siguiente = 0;
  let ultimo = null;

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !raton.matches || !movimientoActivo()) return;
    if (ultimo && Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y) < SEPARACION) return;
    ultimo = { x: e.clientX, y: e.clientY };

    const punto = puntos[siguiente];
    siguiente = (siguiente + 1) % PUNTOS;
    punto.getAnimations().forEach((a) => a.cancel());
    punto.style.setProperty("--estela-x", `${e.clientX}px`);
    punto.style.setProperty("--estela-y", `${e.clientY}px`);
    punto.animate(
      [
        { transform: "scale(1)", opacity: 0.7 },
        { transform: "scale(0.2)", opacity: 0 },
      ],
      { duration: parseFloat(token("--m-estela")) || 600, easing: token("--ease-salida") },
    );
  }, { passive: true });
}
