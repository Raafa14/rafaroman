/*
 * Textos en español e inglés y selector ES / EN.
 * Los elementos traducibles llevan data-i18n="clave".
 */

export const textos = {
  es: {
    rol: "Desarrollador web",
    estudios: "Cursando 2º DAW",
    automatizacion: "Automatización con IA",
    frase: "Hago webs para negocios reales y automatizo procesos con IA.",
    proyectos: "Proyectos",
    contacto: "Contacto",
    otroLado: "Al otro lado del horizonte",
    volver: "Volver a la portada",
    animacion: "Animación",
    idioma: "Idioma",
    ejemplo: "Proyecto de ejemplo",
    ejemploTexto: "Una línea sobre qué problema resuelve y para quién.",
  },
  en: {
    rol: "Web developer",
    estudios: "Studying Web App Dev · 2nd year",
    automatizacion: "AI automation",
    frase: "I build websites for real businesses and automate processes with AI.",
    proyectos: "Projects",
    contacto: "Contact",
    otroLado: "Beyond the event horizon",
    volver: "Back to the start",
    animacion: "Animation",
    idioma: "Language",
    ejemplo: "Sample project",
    ejemploTexto: "One line about what problem it solves and for whom.",
  },
};

const CLAVE = "rr-idioma";

function aplicar(raiz, idioma) {
  raiz.querySelectorAll("[data-idioma]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.idioma === idioma)));
  raiz.querySelectorAll("[data-i18n]").forEach((el) => {
    const texto = textos[idioma][el.dataset.i18n];
    if (texto) el.textContent = texto;
  });
  raiz.querySelectorAll("[data-i18n-etiqueta]").forEach((el) => {
    const texto = textos[idioma][el.dataset.i18nEtiqueta];
    if (texto) el.setAttribute("aria-label", texto);
  });
  raiz.lang = idioma;
}

/**
 * @param {HTMLElement} raiz  documento entero (<html>) o una parte
 * @param {boolean} recordar  guarda la elección entre visitas
 */
export function iniciarIdioma(raiz, recordar = false) {
  if (recordar) {
    let guardado = null;
    try { guardado = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ }
    if (guardado && textos[guardado] && guardado !== "es") aplicar(raiz, guardado);
  }
  raiz.querySelectorAll("[data-idioma]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const idioma = boton.dataset.idioma;
      aplicar(raiz, idioma);
      if (recordar) { try { localStorage.setItem(CLAVE, idioma); } catch { /* sin almacenamiento */ } }
    });
  });
}
