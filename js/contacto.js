/*
 * Formulario de contacto (diálogo #contacto).
 * Mejora progresiva: sin JS, o sin clave de Web3Forms, «Contacto» abre el correo.
 * Con JS, abre el diálogo y envía el formulario a Web3Forms sin salir de la página.
 * Al abrir, la caja sale del botón «Contacto»: empieza con su tamaño y posición y crece
 * hasta su sitio con el halo lila. Al cerrar hace el camino de vuelta y se mete en él.
 * Pulsar en cualquier punto de la caja lanza la onda gravitatoria del efecto «Órbita».
 * El aspecto vive en css/componentes.css (.dialogo, .formulario, .campo).
 */

import { textos } from "./idioma.js";
import { movimientoActivo } from "./movimiento.js";
import { lanzarOnda } from "./efectos.js";

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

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
    estado.dataset.i18n = clave;
    estado.textContent = textos[idiomaActual()][clave];
  }

  const telefono = formulario.elements.namedItem("telefono");
  let animacion = null;

  function idiomaActual() {
    return textos[document.documentElement.lang] ? document.documentElement.lang : "es";
  }

  /* Transformación que pone la caja encima del botón, con su tamaño */
  function desdeElBoton() {
    const boton = enlace.getBoundingClientRect();
    const caja = dialogo.getBoundingClientRect();
    const dx = boton.left + boton.width / 2 - (caja.left + caja.width / 2);
    const dy = boton.top + boton.height / 2 - (caja.top + caja.height / 2);
    const sx = boton.width / caja.width;
    const sy = boton.height / caja.height;
    return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
  }

  function opciones() {
    return { duration: parseFloat(token("--m-abrir")) || 650, easing: token("--ease-abrir") };
  }

  function abrir() {
    animacion?.cancel();
    dialogo.classList.remove("dialogo--cerrando");
    dialogo.showModal();
    if (!movimientoActivo()) return;
    const halo = token("--halo");
    animacion = dialogo.animate(
      [
        { transform: desdeElBoton(), opacity: 0.3, filter: halo },
        { opacity: 1, offset: 0.35 },
        { transform: "none", opacity: 1, filter: "none" },
      ],
      opciones(),
    );
    /* El contenido aparece cuando la caja ya ha crecido: así no se ve aplastado */
    formulario.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], opciones());
  }

  function cerrar() {
    if (!dialogo.open || dialogo.classList.contains("dialogo--cerrando")) return;
    if (!movimientoActivo()) { dialogo.close(); return; }
    dialogo.classList.add("dialogo--cerrando");
    animacion?.cancel();
    const { duration } = opciones();
    formulario.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.35, fill: "forwards" });
    animacion = dialogo.animate(
      [
        { transform: "none", opacity: 1, filter: "none" },
        { transform: desdeElBoton(), opacity: 0, filter: token("--halo") },
      ],
      { duration: duration * 0.75, easing: token("--ease-gravedad"), fill: "forwards" },
    );
    animacion.finished.then(() => {
      dialogo.close();
    }, () => {}).finally(() => {
      dialogo.classList.remove("dialogo--cerrando");
      formulario.getAnimations().forEach((a) => a.cancel());
      animacion?.cancel();
      animacion = null;
    });
  }

  enlace.setAttribute("aria-haspopup", "dialog");
  enlace.addEventListener("click", (e) => {
    e.preventDefault();
    if (estado.dataset.estado !== "enviando") ponerEstado(null);
    abrir();
  });

  /* Pulsar en cualquier punto de la caja lanza una onda desde ahí hasta el borde más lejano.
     Los botones ya tienen la suya. */
  formulario.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".boton")) return;
    const caja = formulario.getBoundingClientRect();
    lanzarOnda(formulario, e.clientX - caja.left, e.clientY - caja.top, { duracion: "--m-onda-caja", curva: "--ease-onda-caja" });
  });

  /* Esc también hace la animación de vuelta */
  dialogo.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  dialogo.querySelector("[data-cerrar]").addEventListener("click", cerrar);

  /* Teléfono: el aviso del navegador es genérico; este explica qué falta */
  telefono?.addEventListener("input", () => telefono.setCustomValidity(""));
  telefono?.addEventListener("invalid", () => {
    if (telefono.validity.patternMismatch) telefono.setCustomValidity(textos[idiomaActual()].telefonoNoValido);
  });

  /* Pulsar fuera de la caja (en el fondo oscuro) también cierra. La caja no tiene relleno
     propio, así que solo el fondo es el propio <dialog>. Se mira también dónde empezó
     la pulsación, para no cerrar al terminar fuera una selección de texto. */
  let empezoFuera = false;
  dialogo.addEventListener("pointerdown", (e) => { empezoFuera = e.target === dialogo; });
  dialogo.addEventListener("click", (e) => {
    if (empezoFuera && e.target === dialogo) cerrar();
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
