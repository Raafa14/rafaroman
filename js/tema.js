/*
 * Tema de color: morado (principal), rojo o naranja.
 * Escribe <html data-tema="..."> y avisa con el evento "tema".
 * No se recuerda a propósito: al recargar la página vuelve a morado.
 */

const PRINCIPAL = "morado";

function aplicar(tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelectorAll("[data-tema-opcion]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.temaOpcion === tema));
  });
  document.dispatchEvent(new CustomEvent("tema", { detail: { tema } }));
}

export function iniciarTema() {
  aplicar(PRINCIPAL);
  document.querySelectorAll("[data-tema-opcion]").forEach((boton) => {
    boton.addEventListener("click", () => aplicar(boton.dataset.temaOpcion));
  });
}
