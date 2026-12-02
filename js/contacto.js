/*
 * Formulario de contacto (diálogo #contacto).
 * Mejora progresiva: sin JS, o sin clave de Web3Forms, «Contacto» abre el correo.
 * Con JS, abre el diálogo y envía el formulario a Web3Forms sin salir de la página.
 * El aspecto vive en css/componentes.css (.dialogo, .formulario, .campo).
 */

import { textos } from "./idioma.js";

const CLAVE_PENDIENTE = "PON-AQUI-LA-CLAVE-DE-WEB3FORMS";

/**
 * @param {HTMLAnchorElement} enlace  botón «Contacto» (un mailto: como respaldo)
 * @param {HTMLDialogElement} dialogo
 */
export function iniciarContacto(enlace, dialogo) {
  if (!enlace || !dialogo || typeof dialogo.showModal !== "function") return;
  const formulario = dialogo.querySelector("form");
  const clave = formulario.elements.namedItem("access_key")?.value;
  if (!clave || clave === CLAVE_PENDIENTE) return;   /* hasta tener clave, se queda el mailto */

  const estado = formulario.querySelector(".formulario__estado");
  const enviar = formulario.querySelector("[type='submit']");
  let enviando = false;

  /* El estado lleva data-i18n para que cambie de idioma con el selector */
  function ponerEstado(clave) {
    estado.dataset.estado = clave || "";
    if (!clave) {
      delete estado.dataset.i18n;
      estado.textContent = "";
      return;
    }
    const idioma = textos[document.documentElement.lang] ? document.documentElement.lang : "es";
    estado.dataset.i18n = clave;
    estado.textContent = textos[idioma][clave];
  }

  enlace.setAttribute("aria-haspopup", "dialog");
  enlace.addEventListener("click", (e) => {
    e.preventDefault();
    if (estado.dataset.estado !== "enviando") ponerEstado(null);
    dialogo.showModal();
  });

  dialogo.querySelector("[data-cerrar]").addEventListener("click", () => dialogo.close());
  /* Pulsar fuera de la caja (en el fondo oscuro) también cierra. La caja no tiene relleno
     propio, así que solo el fondo es el propio <dialog>. Se mira también dónde empezó
     la pulsación, para no cerrar al terminar fuera una selección de texto. */
  let empezoFuera = false;
  dialogo.addEventListener("pointerdown", (e) => { empezoFuera = e.target === dialogo; });
  dialogo.addEventListener("click", (e) => {
    if (empezoFuera && e.target === dialogo) dialogo.close();
    empezoFuera = false;
  });

  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (enviando) return;
    enviando = true;
    enviar.setAttribute("aria-disabled", "true");
    ponerEstado("enviando");
    try {
      const respuesta = await fetch(formulario.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(formulario),
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !datos.success) throw new Error(datos.message || String(respuesta.status));
      formulario.reset();
      ponerEstado("enviado");
    } catch {
      ponerEstado("errorEnvio");
    } finally {
      enviando = false;
      enviar.removeAttribute("aria-disabled");
    }
  });
}
