/*
 * Preferencia de movimiento.
 * Por defecto sigue a prefers-reduced-motion del sistema.
 * Si la persona usa el selector Animada / Estática, su elección manda y se recuerda.
 * Escribe <html data-movimiento="on|off"> y avisa con el evento "movimiento".
 */

const CLAVE = "rr-movimiento";
const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");

function leerGuardado() {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}

export function movimientoActivo() {
  return document.documentElement.dataset.movimiento !== "off";
}

function aplicar(estado) {
  document.documentElement.dataset.movimiento = estado;
  document.querySelectorAll("[data-movimiento-opcion]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.movimientoOpcion === estado));
  });
  document.dispatchEvent(new CustomEvent("movimiento", { detail: { activo: estado === "on" } }));
}

export function iniciarMovimiento() {
  const guardado = leerGuardado();
  aplicar(guardado ?? (consulta.matches ? "off" : "on"));

  consulta.addEventListener("change", (e) => {
    if (!leerGuardado()) aplicar(e.matches ? "off" : "on");
  });

  document.querySelectorAll("[data-movimiento-opcion]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const nuevo = boton.dataset.movimientoOpcion;
      try { localStorage.setItem(CLAVE, nuevo); } catch { /* sin almacenamiento: solo esta visita */ }
      aplicar(nuevo);
    });
  });
}
