/*
 * «Caer al agujero» al cambiar de página (View Transitions entre documentos).
 * El aspecto vive en css/componentes.css; aquí solo se decide desde dónde:
 * la página que se va cae al agujero de la portada y la nueva sale de él.
 * · En la portada se mide el agujero en el momento (al salir y al llegar) y se guarda.
 * · En «Sobre mí», que no tiene agujero, se usa la posición guardada al salir de la portada.
 * Con la animación apagada (selector Estática o sistema), la transición se salta.
 */

import { movimientoActivo } from "./movimiento.js?v=20261204b";

const CLAVE = "rr-origen-agujero";

/** Centro del agujero en % de la ventana, o null si no se ve */
function medir(agujero) {
  if (!agujero) return null;
  const caja = agujero.getBoundingClientRect();
  if (!caja.width || !caja.height) return null;
  const x = ((caja.left + caja.width / 2) / innerWidth) * 100;
  const y = ((caja.top + caja.height / 2) / innerHeight) * 100;
  if (x < 0 || x > 100 || y < 0 || y > 100) return null;
  return { x, y };
}

function leerGuardado() {
  try {
    const o = JSON.parse(sessionStorage.getItem(CLAVE));
    return Number.isFinite(o?.x) && Number.isFinite(o?.y) ? o : null;
  } catch { return null; }
}

function ponerOrigen(origen) {
  const raiz = document.documentElement;
  if (!origen) {
    raiz.style.removeProperty("--origen-x");
    raiz.style.removeProperty("--origen-y");
    return;
  }
  raiz.style.setProperty("--origen-x", `${origen.x.toFixed(1)}%`);
  raiz.style.setProperty("--origen-y", `${origen.y.toFixed(1)}%`);
}

/** @param {Element|null} [agujero] el agujero de la página, si lo tiene */
export function iniciarTransicionPaginas(agujero = null) {
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    if (!movimientoActivo()) { e.viewTransition.skipTransition(); return; }
    const origen = agujero ? medir(agujero) : leerGuardado();
    ponerOrigen(origen);
    try {
      if (origen) sessionStorage.setItem(CLAVE, JSON.stringify(origen));
      else sessionStorage.removeItem(CLAVE);
    } catch { /* sin almacenamiento: sale del centro */ }
  });

  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    if (!movimientoActivo()) { e.viewTransition.skipTransition(); return; }
    ponerOrigen(agujero ? medir(agujero) : leerGuardado());
  });
}
