/*
 * Rendimiento: cuánto puede dibujar este equipo sin ir a trompicones.
 *
 * Hay cuatro niveles de calidad. El 0 es el agujero completo; cada nivel baja la
 * resolución interna del lienzo (el disco es suave y apenas se nota) y, desde el 2,
 * dibuja a 30 fotogramas por segundo en lugar de 60.
 * Se empieza en el 0, o en el 1 si el equipo dice que es modesto (pocos núcleos o
 * poca memoria, o ahorro de datos). Mientras gira, el agujero mide el ritmo real y,
 * si va lento, llama a bajarCalidad(). El nivel se recuerda unos días para que la
 * siguiente visita empiece ya fluida.
 */

const CLAVE = "rr-calidad";
const DIAS_RECUERDO = 7;   /* pasado ese tiempo se vuelve a probar desde arriba */

/* resolucion: multiplica la resolución interna de los lienzos; fps: tope de fotogramas */
export const NIVELES = [
  { resolucion: 1, fps: 60 },
  { resolucion: 0.75, fps: 60 },
  { resolucion: 0.6, fps: 30 },
  { resolucion: 0.45, fps: 30 },
];
export const NIVEL_MINIMO = NIVELES.length - 1;

/* Pistas del navegador: no todos las dan (deviceMemory solo Chrome), por eso solo deciden el arranque */
export function equipoModesto() {
  const nucleos = navigator.hardwareConcurrency || 8;
  const memoria = navigator.deviceMemory || 8;
  return nucleos <= 4 || memoria <= 4 || navigator.connection?.saveData === true;
}

function leer() {
  try {
    const [nivel, fecha] = (localStorage.getItem(CLAVE) || "").split(":").map(Number);
    if (Number.isInteger(nivel) && nivel >= 0 && nivel <= NIVEL_MINIMO && Date.now() - fecha < DIAS_RECUERDO * 864e5) return nivel;
  } catch { /* sin almacenamiento: se decide en cada visita */ }
  return null;
}

let nivel = leer() ?? (equipoModesto() ? 1 : 0);
document.documentElement.dataset.calidad = String(nivel);

export const nivelCalidad = () => nivel;
export const calidad = () => NIVELES[nivel];

/* Baja un nivel (o hasta `hasta`). Avisa con el evento "calidad" para que cada lienzo
   se vuelva a medir. Devuelve false si ya estaba en el más ligero. */
export function bajarCalidad(hasta = nivel + 1) {
  const nuevo = Math.min(Math.max(hasta, nivel), NIVEL_MINIMO);
  if (nuevo === nivel) return false;
  nivel = nuevo;
  document.documentElement.dataset.calidad = String(nivel);
  try { localStorage.setItem(CLAVE, `${nivel}:${Date.now()}`); } catch { /* solo esta visita */ }
  document.dispatchEvent(new CustomEvent("calidad", { detail: nivel }));
  return true;
}

/* Con tope de 30 fps: ¿ha pasado ya bastante desde el último fotograma dibujado?
   Sin tope (60) se dibuja cada fotograma del navegador, también en monitores de 120 o 144 Hz.
   El margen de 4 ms evita saltarse uno de más cuando el monitor va justo a 60 Hz. */
export function tocaDibujar(ahora, ultimo) {
  const { fps } = calidad();
  return fps >= 60 || ahora - ultimo >= 1000 / fps - 4;
}
