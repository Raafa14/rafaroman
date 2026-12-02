/*
 * Estela del ratón: al mover el ratón queda detrás una línea de luz lila, continua,
 * que se afina y se apaga enseguida, como la cola de un cometa. Solo con ratón
 * (no en pantallas táctiles) y solo con la animación encendida. Decorativa: aria-hidden.
 *
 * Se dibuja en un lienzo 2D dentro de un popover manual, para estar en la capa
 * superior del navegador: así la estela también se ve encima del formulario de
 * contacto. subirEstela() la vuelve a poner la primera cuando se abre un <dialog>.
 * El color, el grosor y la duración salen de los tokens (--c-estela, --estela-tamano, --m-estela).
 */

import { movimientoActivo } from "./movimiento.js";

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
  const lienzo = document.createElement("canvas");
  lienzo.className = "estela__lienzo";
  capa.append(lienzo);
  document.body.append(capa);
  mostrar();

  const ctx = lienzo.getContext("2d");
  /* El CSS de .estela traduce los tokens a valores que el lienzo entiende:
     color → color de la línea, font-size → grosor máximo en píxeles. */
  let color = "";
  let grosor = 6;
  let vida = 600;
  function leerTokens() {
    const estilo = getComputedStyle(capa);
    color = estilo.color;
    grosor = parseFloat(estilo.fontSize) || 6;
    vida = parseFloat(token("--m-estela")) || 600;
  }

  function medir() {
    const ppp = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(innerWidth * ppp);
    lienzo.height = Math.round(innerHeight * ppp);
    ctx.setTransform(ppp, 0, 0, ppp, 0, 0);
  }
  leerTokens();
  medir();
  window.addEventListener("resize", medir);

  let puntos = [];
  let dibujando = false;

  function dibujar(ahora) {
    puntos = puntos.filter((p) => ahora - p.t < vida);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = grosor * 2;
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1];
      const b = puntos[i];
      const k = 1 - (ahora - b.t) / vida;          /* 1 en la punta, 0 en la cola */
      ctx.globalAlpha = k * 0.75;
      ctx.lineWidth = Math.max(grosor * k, 0.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (puntos.length > 1) {
      requestAnimationFrame(dibujar);
    } else {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      dibujando = false;
    }
  }

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !movimientoActivo()) return;
    const eventos = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    const ahora = performance.now();
    for (const ev of eventos.length ? eventos : [e]) puntos.push({ x: ev.clientX, y: ev.clientY, t: ahora });
    if (!dibujando) {
      dibujando = true;
      leerTokens();
      requestAnimationFrame(dibujar);
    }
  }, { passive: true });
}
