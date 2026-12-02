/*
 * Agujero negro: campo de estrellas y transición "Cruzar el horizonte".
 *
 * Al pulsar "Proyectos":
 *   1. Atracción  (0–0.9 s)  El disco acelera, las estrellas caen en espiral
 *                            y los textos de la portada se estiran y caen al centro.
 *   2. Horizonte  (0.35–1.4 s) El agujero crece hasta que el negro llena la pantalla.
 *   3. Otro lado  (1.4–2.2 s) Destello lila, las estrellas renacen desde el centro
 *                            y la vista de proyectos emerge.
 * Con el movimiento desactivado, todo esto es un fundido corto.
 */

import { movimientoActivo } from "./movimiento.js";

const leerToken = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
const ms = (nombre, porDefecto) => parseFloat(leerToken(nombre)) || porDefecto;

/* ── Campo de estrellas ───────────────────────────────────────── */
export class Estrellas {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext("2d");
    this.modo = "reposo";
    this.estrellas = [];
    this.anterior = 0;
    this.bucle = null;
    new ResizeObserver(() => this.medir()).observe(lienzo);
    document.addEventListener("movimiento", () => this.arrancar());
    this.medir();
  }

  medir() {
    const r = this.lienzo.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width;
    this.h = r.height;
    this.lienzo.width = Math.round(r.width * dpr);
    this.lienzo.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.generar();
    this.arrancar();
  }

  generar() {
    const n = Math.min(420, Math.round((this.w * this.h) / 4200));
    this.estrellas = Array.from({ length: n }, () => {
      const x = Math.random() * this.w;
      const y = Math.random() * this.h;
      return {
        x, y, ox: x, oy: y, vx: 0, vy: 0,
        r: Math.random() < 0.08 ? 1.2 + Math.random() : 0.35 + Math.random() * 0.75,
        a: 0.35 + Math.random() * 0.65,
        fase: Math.random() * Math.PI * 2,
        viva: true,
      };
    });
  }

  /* Las estrellas caen hacia (cx, cy), en coordenadas del lienzo */
  atraer(cx, cy) {
    this.modo = "atraer";
    this.cx = cx; this.cy = cy;
    this.arrancar();
  }

  /* Las estrellas salen del centro y vuelven a su sitio */
  nacer(duracion = 1000) {
    this.generar();
    this.modo = "nacer";
    this.inicioNacer = performance.now();
    this.duracionNacer = duracion;
    this.arrancar();
  }

  arrancar() {
    if (this.bucle) return;
    const animar = movimientoActivo() || this.modo !== "reposo";
    if (!animar) { this.dibujar(0); return; }
    this.anterior = performance.now();
    const paso = (t) => {
      const dt = Math.min((t - this.anterior) / 1000, 0.05);
      this.anterior = t;
      this.actualizar(t, dt);
      this.dibujar(t);
      if (movimientoActivo() || this.modo !== "reposo") this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
  }

  actualizar(t, dt) {
    if (this.modo === "atraer") {
      for (const s of this.estrellas) {
        if (!s.viva) continue;
        const dx = this.cx - s.x, dy = this.cy - s.y;
        const d = Math.hypot(dx, dy) || 1;
        const fuerza = (1300 + 260000 / (d + 60)) * dt;
        s.vx += (dx / d) * fuerza - (dy / d) * fuerza * 0.35;   /* componente tangencial: espiral */
        s.vy += (dy / d) * fuerza + (dx / d) * fuerza * 0.35;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (d < 8) s.viva = false;
      }
    } else if (this.modo === "nacer") {
      const p = Math.min((t - this.inicioNacer) / this.duracionNacer, 1);
      const e = 1 - Math.pow(1 - p, 4);
      const cx = this.w / 2, cy = this.h / 2;
      for (const s of this.estrellas) {
        s.x = cx + (s.ox - cx) * e;
        s.y = cy + (s.oy - cy) * e;
        s.vx = (s.ox - cx) * (1 - e) * 2;
        s.vy = (s.oy - cy) * (1 - e) * 2;
      }
      if (p >= 1) this.modo = "reposo";
    }
  }

  dibujar(t) {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.w, this.h);
    const color = leerToken("--c-texto") || "#efeaff";
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    const parpadeo = movimientoActivo();
    for (const s of this.estrellas) {
      if (!s.viva) continue;
      ctx.globalAlpha = parpadeo ? s.a * (0.7 + 0.3 * Math.sin(t * 0.0016 + s.fase)) : s.a;
      const v = Math.hypot(s.vx, s.vy);
      if (v > 60) {
        /* estela: la estrella se estira en la dirección del movimiento */
        ctx.lineWidth = s.r * 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 0.045, s.y - s.vy * 0.045);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

/* ── Transición ───────────────────────────────────────────────── */
const centro = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
};

/**
 * Crea la transición entre portada y proyectos.
 * @param {object} o
 * @param {HTMLElement} o.escena    contenedor con overflow: clip
 * @param {HTMLElement} o.agujero   el .agujero
 * @param {HTMLElement} o.portada   lo que se oculta
 * @param {HTMLElement} o.destino   lo que aparece (empieza con hidden)
 * @param {HTMLElement[]} o.caen    elementos que caen al agujero, en orden
 * @param {Estrellas} [o.estrellas]
 */
export function crearViaje({ escena, agujero, portada, destino, caen, estrellas }) {
  const horizonte = agujero.querySelector(".agujero__horizonte");
  let ocupado = false;

  const velo = document.createElement("div");
  velo.className = "velo";
  velo.setAttribute("aria-hidden", "true");
  const destello = document.createElement("div");
  destello.className = "destello";
  destello.setAttribute("aria-hidden", "true");
  escena.append(velo, destello);

  const enfocarDestino = () => {
    const titulo = destino.querySelector("h2, h1");
    if (titulo) { titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); }
  };

  async function fundido(salir, entrar) {
    await salir.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" }).finished;
    salir.hidden = true;
    salir.getAnimations().forEach((a) => a.cancel());
    entrar.hidden = false;
    await entrar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished;
  }

  async function ir() {
    if (ocupado) return;
    ocupado = true;
    try {
      if (!movimientoActivo()) {
        await fundido(portada, destino);
        enfocarDestino();
        return;
      }

      const viaje = ms("--m-viaje", 1600);
      const gravedad = leerToken("--ease-gravedad");
      const emerger = leerToken("--ease-emerger");
      const c = centro(horizonte);
      const caja = escena.getBoundingClientRect();

      /* 1 · Atracción */
      agujero.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(9));
      estrellas?.atraer(c.x - caja.left, c.y - caja.top);

      const caidas = caen.map((el, i) => {
        const p = centro(el);
        const dx = c.x - p.x, dy = c.y - p.y;
        const lado = dx >= 0 ? 1 : -1;
        return el.animate([
          { transform: "none", filter: "blur(0)", opacity: 1 },
          { transform: `translate(${dx * 0.12}px, ${dy * 0.12}px) rotate(${lado * 3}deg) scale(0.96, 1.04)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${lado * 40}deg) scale(0.04, 0.5)`, filter: "blur(6px)", opacity: 0 },
        ], { duration: viaje * 0.58, delay: i * 70, easing: gravedad, fill: "forwards" });
      });

      /* 2 · Horizonte: el agujero crece hasta cubrir toda la escena */
      const esquinas = [[caja.left, caja.top], [caja.right, caja.top], [caja.left, caja.bottom], [caja.right, caja.bottom]];
      const radioNecesario = Math.max(...esquinas.map(([x, y]) => Math.hypot(x - c.x, y - c.y)));
      const escala = (radioNecesario / (c.w / 2)) * 1.15;
      const crecer = agujero.animate([
        { transform: "scale(1)" },
        { transform: "scale(1.12)", offset: 0.35 },
        { transform: `scale(${escala})` },
      ], { duration: viaje * 0.65, delay: viaje * 0.22, easing: "cubic-bezier(0.7, 0, 0.84, 0)", fill: "forwards" });

      await crecer.finished;
      await Promise.all(caidas.map((a) => a.finished));

      /* 3 · Al otro lado */
      velo.style.opacity = "1";
      portada.hidden = true;
      crecer.cancel();
      caidas.forEach((a) => a.cancel());
      agujero.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(1));
      destino.hidden = false;
      enfocarDestino();

      estrellas?.nacer(viaje * 0.7);
      destello.animate([
        { transform: "scale(0.1)", opacity: 0 },
        { transform: "scale(0.6)", opacity: 1, offset: 0.25 },
        { transform: "scale(4)", opacity: 0 },
      ], { duration: viaje * 0.55, easing: emerger });
      velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: viaje * 0.5, easing: "ease-out", fill: "forwards" })
        .finished.then((a) => { velo.style.opacity = "0"; a.cancel(); });
      await destino.animate([
        { transform: "scale(0.7)", filter: "blur(14px)", opacity: 0 },
        { transform: "none", filter: "blur(0)", opacity: 1 },
      ], { duration: viaje * 0.55, delay: viaje * 0.08, easing: emerger, fill: "backwards" }).finished;
    } finally {
      ocupado = false;
    }
  }

  async function volver() {
    if (ocupado) return;
    ocupado = true;
    try {
      if (!movimientoActivo()) {
        await fundido(destino, portada);
        caen[0]?.focus?.();
        return;
      }
      const emerger = leerToken("--ease-emerger");
      const lento = ms("--m-lento", 700);
      await destino.animate([
        { transform: "none", opacity: 1 },
        { transform: "scale(0.92)", opacity: 0 },
      ], { duration: lento * 0.45, easing: "ease-in", fill: "forwards" }).finished;
      destino.hidden = true;
      destino.getAnimations().forEach((a) => a.cancel());
      portada.hidden = false;

      /* Los elementos salen del agujero hacia su sitio */
      const c = centro(horizonte);
      agujero.animate([{ transform: "scale(0.2)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: lento, easing: emerger });
      const salidas = caen.map((el, i) => {
        const p = centro(el);
        return el.animate([
          { transform: `translate(${c.x - p.x}px, ${c.y - p.y}px) scale(0.1)`, opacity: 0, filter: "blur(6px)" },
          { transform: "none", opacity: 1, filter: "blur(0)" },
        ], { duration: lento, delay: 120 + i * 50, easing: emerger, fill: "backwards" });
      });
      await Promise.all(salidas.map((a) => a.finished));
    } finally {
      ocupado = false;
    }
  }

  return { ir, volver };
}
