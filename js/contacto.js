/*
 * Formulario de contacto (diálogo #contacto).
 * Mejora progresiva: sin JS, o sin clave de Web3Forms, «Contacto» abre el correo.
 * Con JS, abre el diálogo y envía el formulario a Web3Forms sin salir de la página.
 * Al abrir, el botón «Contacto» escupe la caja: sale como una gota estirada, choca con su
 * sitio y rebota como gelatina. Al cerrar, el botón la absorbe: se estira hacia él y desaparece.
 * Pulsar en cualquier punto de la caja lanza la onda gravitatoria del efecto «Órbita».
 * El aspecto vive en css/componentes.css (.dialogo, .formulario, .campo).
 */

import { textos } from "./idioma.js";
import { movimientoActivo } from "./movimiento.js";
import { subirEstela } from "./estela.js";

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
  let trago = 0;   /* temporizador del latido final al absorber */

  function idiomaActual() {
    return textos[document.documentElement.lang] ? document.documentElement.lang : "es";
  }

  /* Camino entre la caja y el botón. La deformación se hace a lo largo de ese camino:
     rotate(θ) scale(a lo largo, a lo ancho) rotate(-θ) estira la caja en la dirección en
     que viaja, como una gota de gelatina. */
  function camino() {
    const boton = enlace.getBoundingClientRect();
    const caja = dialogo.getBoundingClientRect();
    const dx = boton.left + boton.width / 2 - (caja.left + caja.width / 2);
    const dy = boton.top + boton.height / 2 - (caja.top + caja.height / 2);
    const angulo = (Math.atan2(dy, dx) * 180) / Math.PI;
    /* f: 1 = en el botón, 0 = en su sitio · largo/ancho: escala a lo largo y a lo ancho del camino */
    return (f, largo, ancho) =>
      `translate(${(dx * f).toFixed(1)}px, ${(dy * f).toFixed(1)}px) rotate(${angulo}deg) scale(${largo}, ${ancho}) rotate(${-angulo}deg)`;
  }

  /* El botón se encoge para coger aire y da un tirón al escupir (o al tragar) */
  function latido(escala) {
    enlace.animate(
      [{ transform: "scale(1)" }, { transform: `scale(${escala})`, offset: 0.35 }, { transform: "scale(1.08)", offset: 0.7 }, { transform: "scale(1)" }],
      { duration: parseFloat(token("--m-lento")) || 700, easing: token("--ease-salida") },
    );
  }

  /* Abrir: Contacto escupe el formulario. Sale como una gota estirada que vuela hacia
     su sitio, choca, se aplasta, rebota un par de veces y se queda quieta. */
  function abrir() {
    clearTimeout(trago);
    animacion?.cancel();
    dialogo.classList.remove("dialogo--cerrando");
    dialogo.showModal();
    subirEstela();   /* la estela del ratón, por encima del formulario */
    if (!movimientoActivo()) return;
    const t = camino();
    const halo = token("--halo");
    const gota = token("--desenfoque-gota");
    const gotaSuave = token("--desenfoque-gota-suave");
    const suave = token("--ease-salida");
    const duracion = parseFloat(token("--m-escupir")) || 900;
    latido(0.86);
    animacion = dialogo.animate(
      [
        { transform: t(1, 0.04, 0.04), opacity: 0, filter: `${gota} ${halo}`, easing: suave },
        { transform: t(0.92, 0.18, 0.08), opacity: 1, filter: `${gotaSuave} ${halo}`, offset: 0.12, easing: token("--ease-gravedad") },
        { transform: t(0.3, 0.7, 0.32), opacity: 1, filter: `${gotaSuave} ${halo}`, offset: 0.4, easing: suave },
        { transform: t(0, 0.86, 1.1), filter: halo, offset: 0.58, easing: suave },
        { transform: t(0, 1.06, 0.95), offset: 0.74, easing: suave },
        { transform: t(0, 0.98, 1.02), offset: 0.88, easing: suave },
        { transform: t(0, 1, 1), opacity: 1, filter: "none" },
      ],
      { duration: duracion, easing: "linear" },
    );
    /* El contenido aparece cuando la caja ya ha llegado: así no se ve aplastado */
    formulario.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: duracion, easing: suave });
  }

  /* Cerrar: Contacto lo absorbe. La caja se resiste un poco, se estira hacia el botón
     como si la succionara y desaparece dentro con un brillo. */
  function cerrar() {
    if (!dialogo.open || dialogo.classList.contains("dialogo--cerrando")) return;
    if (!movimientoActivo()) { dialogo.close(); return; }
    dialogo.classList.add("dialogo--cerrando");
    animacion?.cancel();
    const t = camino();
    const halo = token("--halo");
    const gota = token("--desenfoque-gota");
    const gotaSuave = token("--desenfoque-gota-suave");
    const duracion = parseFloat(token("--m-absorber")) || 700;
    formulario.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duracion * 0.3, fill: "forwards" });
    animacion = dialogo.animate(
      [
        { transform: t(0, 1, 1), opacity: 1, filter: "none", easing: token("--ease-salida") },
        { transform: t(-0.03, 0.94, 1.05), offset: 0.2, easing: token("--ease-gravedad") },
        { transform: t(0.55, 0.62, 0.2), opacity: 1, filter: `${gotaSuave} ${halo}`, offset: 0.7, easing: token("--ease-gravedad") },
        { transform: t(1, 0.04, 0.02), opacity: 0, filter: `${gota} ${halo}` },
      ],
      { duration: duracion, easing: "linear", fill: "forwards" },
    );
    trago = setTimeout(() => latido(1.14), duracion * 0.8);
    const esta = animacion;
    esta.finished.then(() => dialogo.close(), () => {}).finally(() => {
      if (animacion !== esta) return;   /* se volvió a abrir mientras se cerraba: no tocar la nueva */
      dialogo.classList.remove("dialogo--cerrando");
      formulario.getAnimations().forEach((a) => a.cancel());
      esta.cancel();
      animacion = null;
    });
  }

  enlace.setAttribute("aria-haspopup", "dialog");
  enlace.addEventListener("click", (e) => {
    e.preventDefault();
    if (estado.dataset.estado !== "enviando") ponerEstado(null);
    abrir();
  });

  /* Pulsar en cualquier punto de la caja lanza una onda desde ahí. Viaja por debajo
     de los campos y, al pasar, los enciende uno a uno; al llegar al final enciende el borde.
     Los botones ya tienen su propia onda. */
  formulario.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".boton") || !movimientoActivo()) return;
    if (animacion?.playState === "running") return;   /* mientras la caja crece, sus medidas aún no son las finales */
    lanzarOndaCaja(e.clientX, e.clientY);
  });

  function lanzarOndaCaja(cx, cy) {
    const caja = formulario.getBoundingClientRect();
    const x = cx - caja.left;
    const y = cy - caja.top;
    /* hasta la esquina más lejana, y un poco más para que salga del todo */
    const radio = Math.hypot(Math.max(x, caja.width - x), Math.max(y, caja.height - y)) * 1.05;
    const duracion = parseFloat(token("--m-onda-caja")) || 1400;
    /* La onda va a velocidad constante: llega a una distancia d en duracion · d / radio */
    const llegada = (d) => duracion * Math.min(1, d / radio);
    const distancia = (r) => Math.hypot(
      Math.max(r.left - cx, 0, cx - r.right),
      Math.max(r.top - cy, 0, cy - r.bottom),
    );

    const onda = document.createElement("span");
    onda.className = "onda-caja";
    onda.setAttribute("aria-hidden", "true");
    onda.style.setProperty("--onda-x", `${x}px`);
    onda.style.setProperty("--onda-y", `${y}px`);
    formulario.prepend(onda);
    /* el tamaño lo pone el CSS; aquí solo se calcula cuánto crecer para llegar al final */
    const escala = (radio * 2) / (onda.offsetWidth || 1);
    onda.animate(
      [
        { transform: "scale(0)", opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 0.8, offset: 0.7 },
        { transform: `scale(${escala})`, opacity: 0 },
      ],
      { duration: duracion, easing: "linear" },
    ).finished.then(() => onda.remove(), () => onda.remove());

    /* Cada campo se enciende cuando la onda lo toca */
    formulario.querySelectorAll(".campo :is(input, textarea)").forEach((campo) => {
      campo.animate(
        [{ filter: "none" }, { filter: token("--brillo-campo"), offset: 0.3 }, { filter: "none" }],
        { duration: duracion * 0.45, delay: llegada(distancia(campo.getBoundingClientRect())), easing: token("--ease-salida") },
      );
    });

    /* El borde de la caja brilla cuando la onda llega al final */
    const borde = dialogo.getBoundingClientRect();
    const lejos = Math.hypot(Math.max(cx - borde.left, borde.right - cx), Math.max(cy - borde.top, borde.bottom - cy));
    const cerca = Math.min(cx - borde.left, borde.right - cx, cy - borde.top, borde.bottom - cy);
    dialogo.animate(
      [{ filter: "none" }, { filter: token("--halo"), offset: 0.6 }, { filter: "none" }],
      { duration: llegada(lejos) - llegada(cerca) + duracion * 0.4, delay: llegada(cerca), easing: token("--ease-salida") },
    );
  }

  /* Esc también hace la animación de vuelta */
  dialogo.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  dialogo.querySelector("[data-cerrar]").addEventListener("click", cerrar);

  /* Teléfono: el aviso del navegador es genérico; este explica qué falta */
  telefono?.addEventListener("input", () => telefono.setCustomValidity(""));
  /* antes de cada envío se vuelve a comprobar, por si ha cambiado el idioma */
  enviar.addEventListener("click", () => telefono?.setCustomValidity(""));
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
