/*
 * Textos en español e inglés y selector ES / EN.
 * Los elementos traducibles llevan data-i18n="clave".
 */

export const textos = {
  es: {
    rol: "Desarrollador web",
    estudios: "Cursando 2º DAW",
    automatizacion: "Automatización con IA",
    /* La frase va en trozos para destacar «Diseño» y «gravedad» (y su traducción). */
    fraseInicio: "",
    fraseDiseno: "Diseño",
    fraseMedio: " webs que atraen a tus clientes como la ",
    fraseGravedad: "gravedad",
    fraseFin: ".",
    proyectos: "Proyectos",
    contacto: "Contacto",
    otroLado: "Al otro lado del horizonte",
    volver: "Volver a la portada",
    animacion: "Animación",
    animada: "Animada",
    estatica: "Estática",
    idioma: "Idioma",
    ejemplo: "Proyecto de ejemplo",
    ejemploTexto: "Una línea sobre qué problema resuelve y para quién.",
    contactoEtiqueta: "Señal entrante",
    contactoTitulo: "Escríbeme",
    contactoTexto: "Cuéntame qué necesitas y te respondo en uno o dos días.",
    campoNombre: "Nombre",
    campoApellidos: "Apellidos",
    campoTelefono: "Teléfono",
    todosObligatorios: "Todos los campos son obligatorios.",
    telefonoNoValido: "Escribe un teléfono de al menos 9 cifras (puedes poner el prefijo con +).",
    campoCorreo: "Correo",
    campoMensaje: "Mensaje",
    cerrar: "Cerrar",
    enviar: "Enviar",
    oEscribe: "O escríbeme directamente a",
    enviando: "Enviando…",
    enviado: "¡Mensaje recibido! Te respondo pronto.",
    errorEnvio: "No se ha podido enviar. Prueba otra vez o escríbeme al correo de abajo.",
  },
  en: {
    rol: "Web developer",
    estudios: "Studying Web App Dev · 2nd year",
    automatizacion: "AI automation",
    fraseInicio: "I ",
    fraseDiseno: "design",
    fraseMedio: " websites that pull in customers like ",
    fraseGravedad: "gravity",
    fraseFin: ".",
    proyectos: "Projects",
    contacto: "Contact",
    otroLado: "Beyond the event horizon",
    volver: "Back to the start",
    animacion: "Animation",
    animada: "Animated",
    estatica: "Static",
    idioma: "Language",
    ejemplo: "Sample project",
    ejemploTexto: "One line about what problem it solves and for whom.",
    contactoEtiqueta: "Incoming signal",
    contactoTitulo: "Write to me",
    contactoTexto: "Tell me what you need and I'll get back to you in a day or two.",
    campoNombre: "First name",
    campoApellidos: "Last name",
    campoTelefono: "Phone",
    todosObligatorios: "All fields are required.",
    telefonoNoValido: "Enter a phone number with at least 9 digits (you can add the + prefix).",
    campoCorreo: "Email",
    campoMensaje: "Message",
    cerrar: "Close",
    enviar: "Send",
    oEscribe: "Or email me directly at",
    enviando: "Sending…",
    enviado: "Message received! I'll reply soon.",
    errorEnvio: "It couldn't be sent. Try again or email me at the address below.",
  },
};

const CLAVE = "rr-idioma";

function aplicar(raiz, idioma) {
  raiz.querySelectorAll("[data-idioma]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.idioma === idioma)));
  raiz.querySelectorAll("[data-i18n]").forEach((el) => {
    const texto = textos[idioma][el.dataset.i18n];
    if (texto !== undefined) el.textContent = texto;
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
