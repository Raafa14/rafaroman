/*
 * Lógica de la página de la guía: monta la maqueta de la portada
 * con el efecto del agujero negro y el selector de idioma.
 */

import { iniciarMovimiento } from "./movimiento.js";
import { Estrellas, crearViaje } from "./agujero-negro.js";

const textos = {
  es: {
    rol: "Desarrollador web",
    saludo: "Hola, soy",
    frase: "Diseño y desarrollo webs rápidas, claras y accesibles.",
    proyectos: "Proyectos",
    contacto: "Contacto",
    otroLado: "Al otro lado del horizonte",
    volver: "Volver a la portada",
    animacion: "Animación",
  },
  en: {
    rol: "Web developer",
    saludo: "Hi, I'm",
    frase: "I design and build fast, clear and accessible websites.",
    proyectos: "Projects",
    contacto: "Contact",
    otroLado: "Beyond the event horizon",
    volver: "Back to the start",
    animacion: "Animation",
  },
};

function iniciarIdioma(raiz) {
  const botones = raiz.querySelectorAll("[data-idioma]");
  botones.forEach((boton) => {
    boton.addEventListener("click", () => {
      const idioma = boton.dataset.idioma;
      botones.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      raiz.querySelectorAll("[data-i18n]").forEach((el) => {
        const texto = textos[idioma][el.dataset.i18n];
        if (texto) el.textContent = texto;
      });
      raiz.lang = idioma;
    });
  });
}

function iniciarMaqueta() {
  const escena = document.getElementById("maqueta");
  if (!escena) return;

  const estrellas = new Estrellas(escena.querySelector(".escena__estrellas"));
  const viaje = crearViaje({
    escena,
    agujero: escena.querySelector(".portada .agujero"),
    portada: document.getElementById("maqueta-portada"),
    destino: document.getElementById("maqueta-proyectos"),
    caen: [...escena.querySelectorAll("[data-cae]")],
    estrellas,
  });

  document.getElementById("ir-proyectos").addEventListener("click", (e) => {
    e.preventDefault();
    viaje.ir();
  });
  document.getElementById("volver").addEventListener("click", () => viaje.volver());

  /* En la maqueta los enlaces de las tarjetas no navegan */
  escena.querySelectorAll(".tarjeta, [href='#contacto']").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

  iniciarIdioma(escena);
}

/* Los ejemplos de componentes no navegan */
document.querySelectorAll("#componentes a[href='#componentes']").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

iniciarMovimiento();
iniciarMaqueta();
