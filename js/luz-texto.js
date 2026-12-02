/*
 * Luz en el texto: con ratón, un foco de luz sigue al puntero por encima del texto
 * y alumbra solo las letras que tiene debajo. Si apuntas a la «n» de «Roman» se
 * enciende la «n», y al ir a la izquierda se van encendiendo las siguientes poco a poco.
 *
 * JS solo pone la clase .luz-texto y la posición del foco (--luz-x, --luz-y); el aspecto
 * (color de la luz, radio del foco) vive en css/componentes.css y en los tokens.
 * El foco persigue al puntero con un pequeño retraso; con la animación apagada va pegado.
 * Se salta los textos que tienen enlaces, controles u otros elementos dentro (para no
 * cambiarles el color) y los de las tarjetas, que ya tienen su propia lente de luz.
 */

import { movimientoActivo } from "./movimiento.js";

const TEXTOS = "h1, h2, h3, h4, p, label, .etiqueta";
const SEGUIR = 0.2;   /* qué parte del camino hacia el puntero recorre el foco en cada fotograma */

export function iniciarLuzTexto() {
  const raton = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!raton.matches) return;

  let actual = null;          /* elemento alumbrado ahora */
  let destino = { x: 0, y: 0 };
  let foco = { x: 0, y: 0 };
  let pendiente = false;

  function poner() {
    actual.style.setProperty("--luz-x", `${foco.x.toFixed(1)}px`);
    actual.style.setProperty("--luz-y", `${foco.y.toFixed(1)}px`);
  }

  function seguir() {
    pendiente = false;
    if (!actual) return;
    foco.x += (destino.x - foco.x) * SEGUIR;
    foco.y += (destino.y - foco.y) * SEGUIR;
    poner();
    if (Math.abs(destino.x - foco.x) > 0.5 || Math.abs(destino.y - foco.y) > 0.5) {
      pendiente = true;
      requestAnimationFrame(seguir);
    }
  }

  function apagar() {
    if (!actual) return;
    actual.classList.remove("luz-texto");
    actual.style.removeProperty("--luz-x");
    actual.style.removeProperty("--luz-y");
    actual = null;
  }

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target instanceof Element ? e.target.closest(TEXTOS) : null;
    const valido = el && el.childElementCount === 0 && !el.closest("a, button, .tarjeta");
    if (!valido) { apagar(); return; }

    const caja = el.getBoundingClientRect();
    destino = { x: e.clientX - caja.left, y: e.clientY - caja.top };
    if (el !== actual) {
      apagar();
      actual = el;
      foco = { ...destino };   /* al entrar en un texto nuevo, el foco empieza donde está el puntero */
      el.classList.add("luz-texto");
      poner();
      return;
    }
    if (!movimientoActivo()) { foco = { ...destino }; poner(); return; }
    if (!pendiente) { pendiente = true; requestAnimationFrame(seguir); }
  }, { passive: true });

  /* Al hacer scroll o salir de la ventana, el texto de debajo ya es otro: se apaga */
  window.addEventListener("scroll", apagar, { passive: true });
  window.addEventListener("blur", apagar);
  document.addEventListener("mouseout", (e) => { if (!e.relatedTarget) apagar(); });
}
