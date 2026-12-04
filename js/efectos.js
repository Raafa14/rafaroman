/*
 * Efecto «Órbita»: la parte que necesita JS.
 * El aspecto vive en css/componentes.css; aquí solo se crean elementos
 * decorativos y se ponen variables con la posición del puntero.
 *
 * · Onda gravitatoria: al pulsar un botón, tarjeta o control, sale un aro (.onda)
 *   desde el punto pulsado (desde el centro si se usa el teclado).
 * · Lente: las tarjetas se inclinan hacia el puntero y una luz (.lente) lo sigue.
 *   En los botones, solo la luz: se enciende al instante donde está el puntero.
 * · Sombra (botones, tarjetas y selectores): una sombra lila que sigue al puntero, ya desde cerca.
 * Con el movimiento apagado no hay onda ni inclinación.
 */

import { movimientoActivo } from "./movimiento.js?v=20261204c";

const PULSABLES = ".boton, .tarjeta, .selector button";
const punteroFino = window.matchMedia("(hover: hover) and (pointer: fine)");

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function desactivado(el) {
  return el.matches(":disabled, [aria-disabled='true']");
}

function lanzarOnda(el, x, y) {
  if (!movimientoActivo() || desactivado(el)) return;
  const caja = el.getBoundingClientRect();
  const onda = document.createElement("span");
  onda.className = "onda";
  onda.setAttribute("aria-hidden", "true");
  onda.style.setProperty("--onda-x", `${x}px`);
  onda.style.setProperty("--onda-y", `${y}px`);
  el.append(onda);

  /* el aro crece hasta tocar la esquina más lejana, y un poco más */
  const alcance = Math.hypot(Math.max(x, caja.width - x), Math.max(y, caja.height - y)) * 2.2;
  const escala = alcance / (onda.offsetWidth || 16);
  const duracion = parseFloat(token("--m-onda")) || 700;
  onda.animate(
    [
      { transform: "scale(0)", opacity: 0.9 },
      { transform: `scale(${escala})`, opacity: 0 },
    ],
    { duration: duracion, easing: token("--ease-emerger") },
  ).finished.then(() => onda.remove(), () => onda.remove());
}

function iniciarOnda(el) {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const caja = el.getBoundingClientRect();
    lanzarOnda(el, e.clientX - caja.left, e.clientY - caja.top);
  });
  /* teclado (Intro o Espacio): click sin puntero, la onda sale del centro */
  el.addEventListener("click", (e) => {
    if (e.detail !== 0) return;
    lanzarOnda(el, el.offsetWidth / 2, el.offsetHeight / 2);
  });
}

/* En botones la lente es solo luz (sin inclinación): se enciende al instante justo
   donde está el puntero y lo sigue, como la luz de las letras. */
function iniciarLente(tarjeta, inclinar = true) {
  const lente = document.createElement("span");
  lente.className = "lente";
  lente.setAttribute("aria-hidden", "true");
  tarjeta.prepend(lente);

  const mover = (e) => {
    if (!punteroFino.matches) return;
    const caja = tarjeta.getBoundingClientRect();
    const x = e.clientX - caja.left;
    const y = e.clientY - caja.top;
    tarjeta.style.setProperty("--luz-x", `${x}px`);
    tarjeta.style.setProperty("--luz-y", `${y}px`);
    if (!inclinar || !movimientoActivo()) return;
    const max = parseFloat(token("--inclinacion-max")) || 7;
    const px = x / caja.width - 0.5;
    const py = y / caja.height - 0.5;
    tarjeta.style.setProperty("--inclinar-x", `${(-py * max).toFixed(2)}deg`);
    tarjeta.style.setProperty("--inclinar-y", `${(px * max).toFixed(2)}deg`);
  };
  /* pointerover llega antes que el primer pointermove: así la luz nace ya en su sitio */
  tarjeta.addEventListener("pointerover", mover);
  tarjeta.addEventListener("pointermove", mover);
  tarjeta.addEventListener("pointerleave", () => {
    tarjeta.style.removeProperty("--inclinar-x");
    tarjeta.style.removeProperty("--inclinar-y");
  });
}

/* Sombra de botones, tarjetas y selectores: con ratón se nota ya al acercarse (--sombra-alcance)
   y crece hasta tenerlo encima; en táctil aparece donde toca el dedo y se va al soltar.
   Solo se ponen variables con la posición; el aspecto está en css/componentes.css. */
function iniciarSombra(botones) {
  if (!botones.length) return;
  const raiz = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const alcance = () => (parseFloat(token("--sombra-alcance")) || 6) * raiz;
  let pendiente = null;

  const poner = (b, x, y, fuerza) => {
    const caja = b.getBoundingClientRect();
    if (!caja.width) return;
    const px = x - caja.left, py = y - caja.top;
    b.style.setProperty("--sombra-x", `${(px - caja.width / 2).toFixed(1)}px`);
    b.style.setProperty("--sombra-y", `${(py - caja.height / 2).toFixed(1)}px`);
    b.style.setProperty("--luz-x", `${px.toFixed(1)}px`);
    b.style.setProperty("--luz-y", `${py.toFixed(1)}px`);
    b.style.setProperty("--cerca", fuerza.toFixed(3));
  };
  const apagar = (b) => b.style.setProperty("--cerca", "0");

  const seguir = (x, y) => {
    const a = alcance();
    botones.forEach((b) => {
      const caja = b.getBoundingClientRect();
      if (!caja.width) return;
      const dx = Math.max(caja.left - x, 0, x - caja.right);
      const dy = Math.max(caja.top - y, 0, y - caja.bottom);
      const d = Math.hypot(dx, dy);
      if (d > a) { if (b.style.getPropertyValue("--cerca") !== "0") apagar(b); return; }
      poner(b, x, y, 1 - d / a);
    });
  };

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => { pendiente = null; seguir(e.clientX, e.clientY); });
  }, { passive: true });
  /* el puntero sale de la ventana */
  document.addEventListener("pointerout", (e) => { if (!e.relatedTarget) botones.forEach(apagar); });

  botones.forEach((b) => {
    b.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") poner(b, e.clientX, e.clientY, 1); });
    b.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") poner(b, e.clientX, e.clientY, 1); });
    ["pointerup", "pointercancel"].forEach((t) => b.addEventListener(t, (e) => { if (e.pointerType === "touch") apagar(b); }));
  });
}

/** @param {ParentNode} [raiz] parte de la página donde activar los efectos */
export function iniciarEfectos(raiz = document) {
  raiz.querySelectorAll(PULSABLES).forEach(iniciarOnda);
  raiz.querySelectorAll(".tarjeta").forEach((t) => iniciarLente(t));
  raiz.querySelectorAll(".boton").forEach((b) => iniciarLente(b, false));
  iniciarSombra([...raiz.querySelectorAll(".boton, .tarjeta, .selector")]);
}

/**
 * El agujero negro gira más deprisa mientras el puntero o el foco están sobre un botón,
 * como si notara que vas a entrar.
 * @param {HTMLElement} boton
 * @param {HTMLElement} agujero  elemento .agujero que escucha el evento "acelerar"
 * @param {() => boolean} libre  false mientras dura el viaje (entonces no se toca)
 */
export function agitarAlApuntar(boton, agujero, libre) {
  const acelerar = (f) => { if (libre()) agujero.dispatchEvent(new CustomEvent("acelerar", { detail: f })); };
  boton.addEventListener("pointerenter", () => acelerar(2.5));
  boton.addEventListener("focus", () => acelerar(2.5));
  boton.addEventListener("pointerleave", () => acelerar(1));
  boton.addEventListener("blur", () => acelerar(1));
}
