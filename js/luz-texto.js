/*
 * Luz en el texto: con ratón, un foco de luz sigue al puntero y alumbra solo las letras
 * que tiene cerca. Si apuntas a la «n» de «Roman» se enciende la «n», y al ir a la
 * izquierda se van encendiendo las siguientes poco a poco. El foco empieza a notarse
 * en cuanto el puntero se acerca a un texto, aunque aún no esté encima de las letras.
 *
 * JS solo pone la clase .luz-texto y la posición del foco (--luz-x, --luz-y) en cada texto
 * cercano; el aspecto (color de la luz, radio del foco) vive en css/componentes.css y en
 * los tokens. El foco persigue al puntero con un pequeño retraso; con la animación apagada
 * va pegado. Alumbra todos los textos de la página: si un texto tiene trozos dentro
 * (palabras destacadas, enlaces), se alumbra entero desde fuera.
 */

import { movimientoActivo } from "./movimiento.js?v=20261203o";

/* Nunca se alumbra lo que no se ve como texto (dibujos, campos, lo decorativo) ni el texto
   oscuro del botón relleno: la luz blanca lo borraría; ahí alumbra su lente. */
/* Trozos con color propio dentro de un texto: se alumbran aparte para no perder su color. */
const PROPIA = ".destacado";
const SIN_LUZ = "svg, script, style, noscript, textarea, select, option, [aria-hidden=\"true\"], .boton--primario";
const SEGUIR = 0.2;   /* qué parte del camino hacia el puntero recorre el foco en cada fotograma */

/* Con fondo propio, background-clip: text se lo comería: esos textos van en un <span>. */
function tieneFondo(el) {
  const estilo = getComputedStyle(el);
  return estilo.backgroundImage !== "none" || !/^transparent$|,\s*0\)$|\/\s*0\)$/.test(estilo.backgroundColor);
}

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

export function iniciarLuzTexto() {
  const raton = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!raton.matches) return;

  const radioEm = parseFloat(token("--luz-radio")) || 1.6;     /* radio del foco, en em de cada texto */
  const holguraEm = parseFloat(token("--luz-holgura")) || 0.25; /* relleno que añade .luz-texto arriba y abajo */
  const encendidos = new Set();
  let puntero = null;          /* posición real del puntero, en la ventana */
  let foco = null;             /* posición del foco, que persigue al puntero */
  let pendiente = false;
  let medidas = null;          /* [{ el, caja, margen, holgura }]: se mide una vez y se reutiliza */
  let medidoEn = 0;
  const CADUCA = 400;          /* ms: las animaciones (viaje, formulario) mueven cosas, así que se vuelve a medir de vez en cuando */

  /* Textos que pueden alumbrarse: todo elemento con letras propias (títulos, párrafos,
     etiquetas, enlaces, el texto de los botones, las tarjetas, el formulario...).
     Si un texto está dentro de otro que ya se alumbra, lo alumbra el de fuera (las letras
     de dentro heredan su luz). Lo que tiene fondo propio (botones, pastillas) no:
     su texto va en un <span> propio, que sí se alumbra.
     Con un diálogo abierto, solo los de dentro: lo de detrás está tapado por el velo. */
  function candidatos() {
    const raiz = document.querySelector("dialog[open]") || document.body;
    const vistos = new Set();
    const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    for (let n = paseo.nextNode(); n; n = paseo.nextNode()) {
      /* data-luz: un texto hecho de trozos (la frase) se alumbra entero desde fuera,
         salvo las palabras destacadas, que llevan su propia luz sobre su color */
      const padre = n.parentElement;
      const el = padre?.matches(PROPIA) ? padre : padre?.closest("[data-luz]") || padre;
      if (el && !vistos.has(el) && !el.closest(SIN_LUZ) && (encendidos.has(el) || !tieneFondo(el))) vistos.add(el);
    }
    return [...vistos].filter((el) => {
      if (el.matches(PROPIA)) return true;
      for (let p = el.parentElement; p && p !== raiz; p = p.parentElement) if (vistos.has(p)) return false;
      return true;
    });
  }

  /* Todas las lecturas juntas (sin escribir nada entre medias), para no forzar al
     navegador a recolocar la página varias veces por fotograma. */
  function medir() {
    medidoEn = performance.now();
    medidas = candidatos().map((el) => {
      const caja = el.getBoundingClientRect();
      const tam = parseFloat(getComputedStyle(el).fontSize);
      const holgura = encendidos.has(el) ? tam * holguraEm : 0;   /* la caja medida ya lleva el relleno */
      return {
        el,
        caja: { left: caja.left, right: caja.right, top: caja.top + holgura, bottom: caja.bottom - holgura, w: caja.width },
        margen: tam * radioEm,
        holgura: tam * holguraEm,
      };
    });
    /* lo que estaba encendido y ya no es candidato, se apaga */
    const siguen = new Set(medidas.map((m) => m.el));
    [...encendidos].forEach((el) => { if (!siguen.has(el) || !el.isConnected) apagarUno(el); });
  }
  const olvidar = () => { medidas = null; };

  function apagarUno(el) {
    el.classList.remove("luz-texto");
    el.style.removeProperty("--luz-x");
    el.style.removeProperty("--luz-y");
    encendidos.delete(el);
  }

  function pintar() {
    if (!medidas || performance.now() - medidoEn > CADUCA) medir();
    for (const { el, caja, margen, holgura } of medidas) {
      const dentro = foco && caja.w > 0
        && foco.x > caja.left - margen && foco.x < caja.right + margen
        && foco.y > caja.top - margen && foco.y < caja.bottom + margen;
      if (dentro) {
        if (!encendidos.has(el)) { el.classList.add("luz-texto"); encendidos.add(el); }
        /* con la clase puesta, la caja empieza «holgura» más arriba */
        el.style.setProperty("--luz-x", `${(foco.x - caja.left).toFixed(1)}px`);
        el.style.setProperty("--luz-y", `${(foco.y - caja.top + holgura).toFixed(1)}px`);
      } else if (encendidos.has(el)) {
        apagarUno(el);
      }
    }
  }

  function apagar() {
    [...encendidos].forEach(apagarUno);
    puntero = null;
    foco = null;
    olvidar();
  }

  function seguir() {
    pendiente = false;
    if (!puntero || !foco) return;
    foco.x += (puntero.x - foco.x) * SEGUIR;
    foco.y += (puntero.y - foco.y) * SEGUIR;
    pintar();
    if (Math.abs(puntero.x - foco.x) > 0.5 || Math.abs(puntero.y - foco.y) > 0.5) {
      pendiente = true;
      requestAnimationFrame(seguir);
    }
  }

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    puntero = { x: e.clientX, y: e.clientY };
    if (!foco || !movimientoActivo()) {
      foco = { ...puntero };
      pintar();
      return;
    }
    if (!pendiente) { pendiente = true; requestAnimationFrame(seguir); }
  }, { passive: true });

  /* Al hacer scroll (en la página o dentro del formulario) o salir de la ventana,
     lo que hay bajo el puntero ya es otra cosa */
  document.addEventListener("scroll", apagar, { passive: true, capture: true });
  window.addEventListener("resize", olvidar);
  window.addEventListener("blur", apagar);
  document.addEventListener("mouseout", (e) => { if (!e.relatedTarget) apagar(); });
  /* El idioma, abrir el formulario o el viaje a proyectos cambian qué textos hay y dónde
     están: se vuelven a medir. Se ignoran los cambios de las propias variables de la luz. */
  new MutationObserver(olvidar).observe(document.body, { childList: true, subtree: true, attributeFilter: ["hidden", "open"] });
}
