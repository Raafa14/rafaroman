/*
 * Tema de color: morado (principal), rojo o naranja.
 * Escribe <html data-tema="..."> y avisa con el evento "tema".
 * El color elegido se mantiene al pasar de una página a otra (sessionStorage),
 * pero al recargar la página vuelve a morado, como pidió Rafa.
 */

const PRINCIPAL = "morado";
const TEMAS = ["morado", "rojo", "naranja"];
const CLAVE = "rr-tema";

function aplicar(tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelectorAll("[data-tema-opcion]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.temaOpcion === tema));
  });
  try { sessionStorage.setItem(CLAVE, tema); } catch { /* sin almacenamiento: solo esta página */ }
  document.dispatchEvent(new CustomEvent("tema", { detail: { tema } }));
}

/* Al recargar, morado; al llegar desde otra página de la web (o con atrás/adelante), el que había */
function temaInicial() {
  const navegacion = performance.getEntriesByType?.("navigation")[0];
  if (navegacion?.type === "reload") return PRINCIPAL;
  let guardado = null;
  try { guardado = sessionStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ }
  return TEMAS.includes(guardado) ? guardado : PRINCIPAL;
}

export function iniciarTema() {
  aplicar(temaInicial());
  document.querySelectorAll("[data-tema-opcion]").forEach((boton) => {
    boton.addEventListener("click", () => aplicar(boton.dataset.temaOpcion));
  });
}
