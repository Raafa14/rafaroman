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

/* ── Agujero negro (lienzo) ───────────────────────────────────
 * Capas, de atrás hacia delante:
 *   1. resplandor de fondo
 *   2. mitad trasera del disco de acreción
 *   3. imagen del disco trasero curvada por la lente gravitatoria (arco superior)
 *      y una imagen secundaria fina bajo la sombra
 *   4. anillo de fotones
 *   5. sombra (negro puro)
 *   6. mitad delantera del disco, que pasa por delante de la sombra
 * El lado del disco que se acerca brilla más (efecto Doppler).
 * Escucha el evento "acelerar" (detail = factor de velocidad) en su elemento.
 */
const RADIO_SOMBRA = 0.11;          /* fracción del ancho; igual que .agujero__horizonte (22 % de diámetro) */
const INCLINACION = 0.13;           /* aplastamiento vertical del disco: coseno del ángulo de visión */
const GIRO_PANTALLA = -0.2;         /* rad: el disco no está perfectamente horizontal */
const PARTICULAS = 4200;
const DISCO_DENTRO = 1.45;           /* radio interior del disco, en radios de sombra */
const DISCO_FUERA = 4.3;

const aRgb = (hex) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export class AgujeroNegro {
  constructor(elemento) {
    this.el = elemento;
    this.lienzo = elemento.querySelector(".agujero__lienzo");
    this.ctx = this.lienzo.getContext("2d");
    this.fase = 0;
    this.velocidad = 1;
    this.objetivo = 1;
    this.visible = true;
    this.bucle = null;

    this.prepararColores();
    elemento.addEventListener("acelerar", (e) => { this.objetivo = e.detail; this.arrancar(); });
    document.addEventListener("movimiento", () => this.arrancar());
    new ResizeObserver(() => this.medir()).observe(elemento);
    new IntersectionObserver(([entrada]) => {
      this.visible = entrada.isIntersecting;
      this.arrancar();
    }).observe(elemento);
    this.medir();
  }

  prepararColores() {
    const disco = aRgb(leerToken("--c-disco") || "#ffd9b8");
    const lila = aRgb(leerToken("--c-lila") || "#b49cff");
    const claro = aRgb(leerToken("--c-lila-claro") || "#d9ccff");
    const blanco = [255, 248, 240];
    this.rgb = { disco, lila, claro };
    /* 12 sprites de brillo: del núcleo casi blanco al lila del borde exterior */
    this.sprites = Array.from({ length: 12 }, (_, i) => {
      const t = i / 11;
      const color = t < 0.35 ? mezclar(blanco, disco, t / 0.35)
        : t < 0.65 ? mezclar(disco, claro, (t - 0.35) / 0.3)
        : mezclar(claro, lila, (t - 0.65) / 0.35);
      const c = document.createElement("canvas");
      c.width = c.height = 32;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, `rgba(255,255,255,1)`);
      gr.addColorStop(0.18, `rgba(${color},0.9)`);
      gr.addColorStop(0.5, `rgba(${color},0.25)`);
      gr.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 32);
      return c;
    });
  }

  medir() {
    const r = this.el.getBoundingClientRect();
    const escala = r.width / (this.el.offsetWidth || r.width) || 1;   /* ignora la escala de la transición */
    const ancho = (this.el.offsetWidth || r.width);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!ancho || escala > 1.5) return;
    this.W = Math.round(ancho * dpr);
    this.lienzo.width = this.lienzo.height = this.W;
    this.R = this.W * RADIO_SOMBRA;
    this.texturas();
    this.generar();
    this.dibujar();
    this.arrancar();
  }

  generar() {
    const { R, W } = this;
    const rin = DISCO_DENTRO * R, rout = DISCO_FUERA * R;
    this.rin = rin;
    this.particulas = Array.from({ length: PARTICULAS }, () => {
      const k = Math.pow(Math.random(), 1.7);            /* más densidad cerca del borde interior */
      const r = rin + (rout - rin) * k;
      return {
        r, k,
        a0: Math.random() * Math.PI * 2,
        tam: W * (0.005 + Math.random() * 0.012) * (1 - 0.3 * k),
        brillo: (0.06 + 0.2 * Math.pow(1 - k, 1.3)) * (0.4 + Math.random()),
        sprite: Math.min(11, Math.max(0, Math.round(k * 11 + (Math.random() - 0.5) * 2))),
      };
    });
  }

  /* Capas lisas del disco, precalculadas: anillo con caída radial de temperatura
     y máscara Doppler (el lado izquierdo se acerca y brilla más). */
  anillo(rDentro, rFuera, intensidad) {
    const { W } = this;
    const c = W / 2;
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = W;
    const g = lienzo.getContext("2d");
    const { disco, claro, lila } = this.rgb;
    const blanco = "255,250,244";
    const gr = g.createRadialGradient(c, c, 0, c, c, rFuera);
    const parada = (r, color, a) => gr.addColorStop(Math.max(0, Math.min(1, r / rFuera)), `rgba(${color},${a * intensidad})`);
    parada(rDentro * 0.98, blanco, 0);
    parada(rDentro + (rFuera - rDentro) * 0.04, blanco, 1);
    parada(rDentro + (rFuera - rDentro) * 0.14, disco.join(","), 0.9);
    parada(rDentro + (rFuera - rDentro) * 0.32, claro.join(","), 0.55);
    parada(rDentro + (rFuera - rDentro) * 0.55, lila.join(","), 0.22);
    parada(rDentro + (rFuera - rDentro) * 0.8, lila.join(","), 0.06);
    parada(rFuera, lila.join(","), 0);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, W);
    if (g.createConicGradient) {
      const mascara = g.createConicGradient(0, c, c);
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const luz = 0.45 + 0.55 * Math.pow((1 - Math.cos(a)) / 2, 1.4);
        mascara.addColorStop(i / 24, `rgba(0,0,0,${luz})`);
      }
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = mascara;
      g.fillRect(0, 0, W, W);
    }
    return lienzo;
  }

  texturas() {
    const { R } = this;
    this.texDisco = this.anillo(DISCO_DENTRO * R, DISCO_FUERA * R, 0.9);
    this.texLente = this.anillo(1.06 * R, 1.45 * R, 1.5);
    this.texLenteSuave = this.anillo(1.06 * R, 2.3 * R, 0.55);
    this.texSecundaria = this.anillo(1.03 * R, 1.4 * R, 0.9);
  }

  /* Dibuja una textura centrada, solo la mitad superior (arriba) o inferior, con aplastamiento vertical */
  capa(tex, mitad, escalaY, alfa) {
    const { ctx, W } = this;
    ctx.save();
    ctx.beginPath();
    if (mitad === "arriba") ctx.rect(-W, -W, 2 * W, W); else ctx.rect(-W, 0, 2 * W, W);
    ctx.clip();
    ctx.scale(1, escalaY);
    ctx.globalAlpha = alfa;
    ctx.drawImage(tex, -W / 2, -W / 2);
    ctx.restore();
  }

  arrancar() {
    if (this.bucle) return;
    if (!movimientoActivo() || !this.visible) { this.dibujar(); return; }
    let anterior = performance.now();
    const paso = (t) => {
      const dt = Math.min((t - anterior) / 1000, 0.05);
      anterior = t;
      this.velocidad += (this.objetivo - this.velocidad) * Math.min(1, dt * 4);
      this.fase += dt * this.velocidad;
      this.dibujar();
      if (movimientoActivo() && this.visible) this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
  }

  punto(ctx, p, x, y, alfa, tam) {
    ctx.globalAlpha = Math.min(1, alfa);
    ctx.drawImage(this.sprites[p.sprite], x - tam / 2, y - tam / 2, tam, tam);
  }

  dibujar() {
    const { ctx, W, R, rin } = this;
    if (!W) return;
    const c = W / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, W);

    /* 1 · resplandor */
    const lila = this.rgb.lila.join(",");
    const fondo = ctx.createRadialGradient(c, c, R, c, c, W / 2);
    fondo.addColorStop(0, `rgba(${lila},0.1)`);
    fondo.addColorStop(0.45, `rgba(${lila},0.03)`);
    fondo.addColorStop(1, `rgba(${lila},0)`);
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, W, W);

    ctx.translate(c, c);
    ctx.rotate(GIRO_PANTALLA);

    const delante = [];
    ctx.globalCompositeOperation = "lighter";
    /* 2 y 3 · disco trasero y su imagen curvada, capas lisas */
    this.capa(this.texDisco, "arriba", INCLINACION, 1);
    this.capa(this.texLenteSuave, "arriba", 0.95, 1);
    this.capa(this.texLente, "arriba", 0.95, 1);
    this.capa(this.texSecundaria, "abajo", 0.9, 0.7);
    for (const p of this.particulas) {
      const ang = p.a0 + this.fase * 0.9 * Math.pow(rin / p.r, 1.5);
      const x = p.r * Math.cos(ang);
      const prof = p.r * Math.sin(ang);                     /* > 0: delante de la sombra */
      const doppler = Math.pow(1 - 0.45 * Math.cos(ang), 2) * 0.6 + 0.2;   /* el lado izquierdo se acerca */
      const brillo = p.brillo * doppler;
      if (prof >= 0) { delante.push([p, x, prof * INCLINACION, brillo]); }
      else {
        /* 2 · disco trasero */
        this.punto(ctx, p, x, prof * INCLINACION, brillo, p.tam);
        /* 3 · su imagen curvada por la lente, por encima de la sombra */
        const psi = Math.atan2(-prof, x);
        const rho = R * (1.1 + 0.9 * p.k);
        this.punto(ctx, p, rho * Math.cos(psi), -rho * Math.sin(psi), brillo * 0.5, p.tam * 0.7);
      }
      if (prof > 0 && p.k < 0.5) {
        /* imagen secundaria, fina, por debajo de la sombra */
        const psi = Math.atan2(prof, x);
        const rho = R * (1.04 + 0.16 * p.k);
        this.punto(ctx, p, rho * Math.cos(psi), rho * Math.sin(psi), brillo * 0.3, p.tam * 0.45);
      }
    }

    /* 4 · anillo de fotones */
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(${this.rgb.claro.join(",")},0.18)`;
    ctx.lineWidth = W * 0.022;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(${mezclar(this.rgb.disco, [255, 255, 255], 0.5).join(",")},0.95)`;
    ctx.lineWidth = Math.max(1, W * 0.0025);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.03, 0, Math.PI * 2); ctx.stroke();

    /* 5 · sombra */
    ctx.globalCompositeOperation = "source-over";
    const sombra = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.02);
    sombra.addColorStop(0, "rgba(0,0,0,1)");
    sombra.addColorStop(0.93, "rgba(0,0,0,1)");
    sombra.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sombra;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.fill();

    /* 6 · disco delantero */
    ctx.globalCompositeOperation = "lighter";
    this.capa(this.texDisco, "abajo", INCLINACION, 1);
    this.capa(this.texDisco, "abajo", INCLINACION, 0.6);
    for (const [p, x, y, brillo] of delante) this.punto(ctx, p, x, y, brillo, p.tam);

    ctx.globalCompositeOperation = "source-over";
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
      agujero.dispatchEvent(new CustomEvent("acelerar", { detail: 9 }));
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
      agujero.dispatchEvent(new CustomEvent("acelerar", { detail: 1 }));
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
