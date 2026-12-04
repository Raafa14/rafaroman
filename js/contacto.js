/*
 * Formulario de contacto (diálogo #contacto).
 * Mejora progresiva: sin JS, o sin clave de Web3Forms, «Contacto» abre el correo.
 * Con JS, abre el diálogo y envía el formulario a Web3Forms sin salir de la página.
 * Al abrir, la caja sale del borde derecho de «Contacto»: primero como una lengüeta a lo ancho
 * y luego se despliega a lo alto, con un muelle que se pasa un poco y se asienta. Al cerrar
 * hace lo contrario y vuelve a entrar por ese borde.
 * Pulsar en cualquier punto de la caja lanza la onda gravitatoria del efecto «Órbita».
 * El aspecto vive en css/componentes.css (.dialogo, .formulario, .campo).
 */

import { textos } from "./idioma.js?v=20261204c";
import { movimientoActivo } from "./movimiento.js?v=20261204c";
import { subirEstela } from "./estela.js?v=20261204c";

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

const CLAVE_PENDIENTE = "PON-AQUI-LA-CLAVE-DE-WEB3FORMS";

/**
 * @param {Iterable<HTMLAnchorElement>} enlaces  botones «Contacto» (mailto: como respaldo);
 *        la caja sale del que se haya pulsado
 * @param {HTMLDialogElement} dialogo
 */
export function iniciarContacto(enlaces, dialogo) {
  const lista = [...(enlaces || [])];
  if (!lista.length || !dialogo || typeof dialogo.showModal !== "function") return;
  let enlace = lista[0];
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

  /* La caja sale del borde derecho de «Contacto» y vuelve a entrar por él.
     Se calcula, fotograma a fotograma, el rectángulo que ocupa la caja (de una raya fina
     pegada al borde del botón a su sitio final) y se convierte en translate + scale. */
  function rectangulos() {
    enlace.getAnimations().forEach((a) => a.cancel());   /* medir el botón sin su latido */
    const boton = enlace.getBoundingClientRect();
    const fin = dialogo.getBoundingClientRect();
    const grosor = parseFloat(token("--grosor-lengueta")) || 2;
    const raya = { x: boton.right, y: boton.top, w: grosor, h: boton.height };
    const final = { x: fin.left, y: fin.top, w: fin.width, h: fin.height };
    /* pw: cuánto se ha abierto a lo ancho · ph: a lo alto (0 = raya, 1 = sitio final) */
    const en = (pw, ph) => {
      const x = raya.x + (final.x - raya.x) * pw;
      const w = raya.w + (final.w - raya.w) * pw;
      const y = raya.y + (final.y - raya.y) * ph;
      const h = raya.h + (final.h - raya.h) * ph;
      const tx = x + w / 2 - (final.x + final.w / 2);
      const ty = y + h / 2 - (final.y + final.h / 2);
      return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${(w / final.w).toFixed(4)}, ${(h / final.h).toFixed(4)})`;
    };
    return en;
  }

  /* Muelle amortiguado: devuelve la posición (0 → 1, con un pequeño rebote) para cada
     instante. Es lo que hace que la caja se estire, se pase un poco y se asiente. */
  function muelle(pasos, duracion, retraso = 0) {
    const rigidez = 180, freno = 17, dt = duracion / 1000 / pasos;
    const salida = [];
    let x = 0, v = 0;
    for (let i = 0; i <= pasos; i++) {
      const t = i * dt;
      salida.push(t < retraso ? 0 : x);
      if (t >= retraso) {
        /* varios subpasos para que el muelle sea estable */
        for (let j = 0; j < 4; j++) {
          v += (-rigidez * (x - 1) - freno * v) * (dt / 4);
          x += v * (dt / 4);
        }
      }
    }
    salida[pasos] = 1;
    return salida;
  }

  /* El botón da un pequeño empujón al soltar la caja, y un respingo al recogerla */
  function latido(escala) {
    enlace.animate(
      [{ transform: "scale(1)" }, { transform: `scale(${escala})`, offset: 0.35 }, { transform: "scale(1)" }],
      { duration: parseFloat(token("--m-medio")) || 300, easing: token("--ease-salida") },
    );
  }

  /* Abrir: primero sale a lo ancho, como una lengüeta desde el borde del botón, y un
     instante después se despliega a lo alto. Las dos con muelle. */
  function abrir() {
    clearTimeout(trago);
    animacion?.cancel();
    dialogo.classList.remove("dialogo--cerrando");
    dialogo.showModal();
    subirEstela();   /* la estela del ratón, por encima del formulario */
    formulario.getAnimations().forEach((a) => a.cancel());   /* por si se estaba cerrando */
    if (!movimientoActivo()) return;
    const en = rectangulos();
    const halo = token("--halo");
    const duracion = parseFloat(token("--m-escupir")) || 950;
    const pasos = 48;
    const ancho = muelle(pasos, duracion);
    const alto = muelle(pasos, duracion, (duracion / 1000) * 0.14);
    const fotogramas = ancho.map((pw, i) => ({
      transform: en(pw, alto[i]),
      opacity: Math.min(1, (i / pasos) * 8),
      offset: i / pasos,
    }));
    /* el halo solo se fija al principio y al 60 %: entre medias el navegador lo funde */
    fotogramas[0].filter = halo;
    fotogramas[Math.round(pasos * 0.6)].filter = "none";
    fotogramas[pasos].filter = "none";
    latido(0.95);
    animacion = dialogo.animate(fotogramas, { duration: duracion, easing: "linear" });
    /* El contenido aparece cuando la caja ya casi está abierta: así no se ve aplastado */
    formulario.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: duracion, easing: token("--ease-salida") });
  }

  /* Cerrar: se pliega a lo alto hasta la altura del botón y luego se recoge a lo ancho,
     entrando por el borde derecho de «Contacto». */
  function cerrar() {
    if (!dialogo.open || dialogo.classList.contains("dialogo--cerrando")) return;
    if (!movimientoActivo()) { dialogo.close(); return; }
    dialogo.classList.add("dialogo--cerrando");
    animacion?.cancel();
    const en = rectangulos();
    const duracion = parseFloat(token("--m-absorber")) || 650;
    const pasos = 32;
    /* curva que arranca despacio y acelera, como al recoger algo */
    const curva = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const fotogramas = [];
    for (let i = 0; i <= pasos; i++) {
      const t = i / pasos;
      const ph = 1 - curva(t / 0.55);
      const pw = 1 - curva((t - 0.35) / 0.65);
      fotogramas.push({ transform: en(pw, ph), opacity: t > 0.85 ? (1 - t) / 0.15 : 1, offset: t });
    }
    formulario.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duracion * 0.3, fill: "forwards" });
    animacion = dialogo.animate(fotogramas, { duration: duracion, easing: "linear", fill: "forwards" });
    trago = setTimeout(() => latido(1.06), duracion * 0.9);
    const esta = animacion;
    esta.finished.then(() => dialogo.close(), () => {}).finally(() => {
      if (animacion !== esta) return;   /* se volvió a abrir mientras se cerraba: no tocar la nueva */
      dialogo.classList.remove("dialogo--cerrando");
      formulario.getAnimations().forEach((a) => a.cancel());
      esta.cancel();
      animacion = null;
    });
  }

  lista.forEach((boton) => {
    boton.setAttribute("aria-haspopup", "dialog");
    boton.addEventListener("click", (e) => {
      e.preventDefault();
      enlace = boton;
      if (estado.dataset.estado !== "enviando") ponerEstado(null);
      abrir();
    });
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
