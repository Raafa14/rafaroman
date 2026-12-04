/*
 * Agujero negro: campo de estrellas, el agujero dibujado en canvas
 * y la transición «Cruzar el horizonte».
 *
 * Al pulsar «Proyectos»:
 *   1. Absorción  Las estrellas caen en espiral, se calientan y desaparecen en el
 *                 horizonte. El nombre, la frase y los botones se estiran hacia el
 *                 agujero (espaguetización) y se los traga.
 *   2. Horizonte  El agujero crece hasta que el negro llena la pantalla.
 *   3. Al otro lado  Desde el negro nos alejamos de otro agujero, en el centro, y de
 *                 él salen disparados los proyectos hasta su sitio. Al final el
 *                 agujero colapsa con un destello.
 * Con el movimiento desactivado, todo esto es un fundido corto.
 */

import { movimientoActivo } from "./movimiento.js?v=20261204b";
import { AgujeroWebGL, ViajeWebGL } from "./agujero-webgl.js?v=20261204b";
import { calidad, bajarCalidad, NIVEL_MINIMO, tocaDibujar } from "./rendimiento.js?v=20261204b";

const leerToken = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
/* duración de un token en ms: acepta «700ms» y «2.4s» */
const ms = (nombre, porDefecto) => {
  const v = leerToken(nombre);
  const n = parseFloat(v);
  if (!n) return porDefecto;
  return /\ds$/.test(v) ? n * 1000 : n;
};
const aRgb = (hex) => {
  const h = (hex || "#ffffff").replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))));
const espera = (t) => new Promise((ok) => setTimeout(ok, t));

/* Deriva del campo de estrellas: todas viajan despacio en la misma dirección,
   las grandes (cercanas) más rápido que las pequeñas (lejanas), como al moverse por el espacio */
const DERIVA = { angulo: -0.32, minima: 3, maxima: 16 };   /* radianes, px/s */
/* Absorción de menos a más: aceleración hacia el agujero = FUERZA · t² (t en segundos) */
const FUERZA = 2600;

/* ── Campo de estrellas ───────────────────────────────────────── */
export class Estrellas {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext("2d");
    this.modo = "reposo";
    this.estrellas = [];
    this.bucle = null;
    this.blanco = aRgb(leerToken("--c-texto") || "#efeaff");
    this.caliente = aRgb(leerToken("--c-disco") || "#ffd9b8");
    this.lila = aRgb(leerToken("--c-lila-claro") || "#d9ccff");
    document.addEventListener("tema", () => { this.lila = aRgb(leerToken("--c-lila-claro") || "#d9ccff"); });
    new ResizeObserver(() => this.medir()).observe(lienzo);
    document.addEventListener("movimiento", () => this.arrancar());
    document.addEventListener("calidad", () => this.medir());
    document.addEventListener("visibilitychange", () => this.arrancar());
    this.medir();
  }

  medir() {
    const r = this.lienzo.getBoundingClientRect();
    if (!r.width) return;
    /* en equipos lentos, menos píxeles: las estrellas son puntos y se siguen viendo igual */
    const dpr = Math.min(window.devicePixelRatio || 1, calidad().resolucion < 1 ? 1.25 : 2);
    this.w = r.width;
    this.h = r.height;
    this.lienzo.width = Math.round(r.width * dpr);
    this.lienzo.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.modo === "reposo") this.generar();
    this.arrancar();
  }

  generar() {
    const n = Math.min(460, Math.round((this.w * this.h) / 3800));
    this.estrellas = Array.from({ length: n }, () => {
      const x = Math.random() * this.w;
      const y = Math.random() * this.h;
      return {
        x, y, ox: x, oy: y,
        tam: Math.random() < 0.08 ? 1.2 + Math.random() : 0.35 + Math.random() * 0.75,
        vr: 0,
        a: 0.35 + Math.random() * 0.65,
        fase: Math.random() * Math.PI * 2,
        estela: [],
        calor: 0,
        viva: true,
      };
    });
  }

  /* Caen en espiral hacia (cx, cy) y mueren al cruzar un horizonte de `radio` px */
  atraer(cx, cy, radio) {
    this.modo = "atraer";
    this.cx = cx; this.cy = cy; this.radio = radio;
    this.inicio = performance.now();
    for (const s of this.estrellas) {
      const dx = s.x - cx, dy = s.y - cy;
      s.d = Math.hypot(dx, dy);
      s.ang = Math.atan2(dy, dx);
      /* momento angular: al acercarse, giran cada vez más rápido */
      s.L = s.d * s.d * (0.25 + Math.random() * 0.35);
      s.vr = 0;   /* velocidad hacia el centro: empieza en cero y crece */
      s.estela = [];
      s.viva = true;
    }
    this.arrancar();
  }

  /* Salen disparadas desde (cx, cy) hacia su sitio, dejando estela */
  nacer(duracion = 1000, cx = this.w / 2, cy = this.h / 2) {
    this.generar();
    this.modo = "nacer";
    this.cx = cx; this.cy = cy;
    this.inicio = performance.now();
    this.duracion = duracion;
    for (const s of this.estrellas) s.retraso = Math.random() * 0.35;
    this.arrancar();
  }

  arrancar() {
    if (this.bucle) return;
    const animar = movimientoActivo() || this.modo !== "reposo";
    if (!animar) { this.dibujar(0); return; }
    if (document.hidden) return;   /* pestaña oculta: nada que ver; vuelve con visibilitychange */
    let anterior = performance.now();
    const paso = (t) => {
      /* en reposo respeta el tope de fps del equipo; durante el viaje, todos los fotogramas */
      if (this.modo === "reposo" && !tocaDibujar(t, anterior)) { this.bucle = requestAnimationFrame(paso); return; }
      const dt = Math.min((t - anterior) / 1000, 0.05);
      anterior = t;
      this.actualizar(t, dt);
      this.dibujar(t);
      if (document.hidden) this.bucle = null;
      else if (movimientoActivo() || this.modo !== "reposo") this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
  }

  /* Reposo: deriva lenta y continua; al salir por un borde vuelven a entrar por el contrario */
  derivar(dt) {
    const cos = Math.cos(DERIVA.angulo), sin = Math.sin(DERIVA.angulo);
    const margen = 4;
    for (const s of this.estrellas) {
      const v = DERIVA.minima + (DERIVA.maxima - DERIVA.minima) * Math.min(1, (s.tam - 0.35) / 1.85);
      s.x += cos * v * dt;
      s.y += sin * v * dt;
      if (s.x > this.w + margen) s.x -= this.w + margen * 2;
      else if (s.x < -margen) s.x += this.w + margen * 2;
      if (s.y > this.h + margen) s.y -= this.h + margen * 2;
      else if (s.y < -margen) s.y += this.h + margen * 2;
      s.ox = s.x; s.oy = s.y;
    }
  }

  actualizar(t, dt) {
    if (this.modo === "reposo") {
      this.derivar(dt);
    } else if (this.modo === "atraer") {
      const tt = (t - this.inicio) / 1000;
      for (const s of this.estrellas) {
        if (!s.viva) continue;
        /* de menos a más: al principio apenas se desvían, luego la gravedad las arrastra */
        s.vr += FUERZA * tt * tt * (1 + 160 / (s.d + 40)) * dt;
        s.d -= s.vr * dt;
        /* el giro también crece: primero se desvían un poco, al final orbitan deprisa */
        const giro = Math.min(1, tt / 1.2) ** 2;
        s.ang += Math.min(s.L / Math.max(s.d * s.d, 1), 16) * giro * dt;
        s.x = this.cx + s.d * Math.cos(s.ang);
        s.y = this.cy + s.d * Math.sin(s.ang);
        s.estela.push(s.x, s.y);
        if (s.estela.length > 24) s.estela.splice(0, 2);
        s.calor = Math.max(0, Math.min(1, 1 - (s.d - this.radio) / (this.radio * 4)));
        if (s.d <= this.radio * 1.02) s.viva = false;
      }
    } else if (this.modo === "nacer") {
      const p = (t - this.inicio) / this.duracion;
      for (const s of this.estrellas) {
        const q = Math.max(0, Math.min(1, (p - s.retraso) / (1 - s.retraso)));
        const e = 1 - Math.pow(1 - q, 3);
        s.x = this.cx + (s.ox - this.cx) * e;
        s.y = this.cy + (s.oy - this.cy) * e;
        s.calor = 1 - e;
        if (q > 0 && q < 1) { s.estela.push(s.x, s.y); if (s.estela.length > 12) s.estela.splice(0, 2); }
        else s.estela = [];
      }
      if (p >= 1) { this.modo = "reposo"; for (const s of this.estrellas) { s.estela = []; s.calor = 0; } }
    }
  }

  dibujar(t) {
    const { ctx } = this;
    if (!this.w) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.lineCap = "round";
    const parpadeo = movimientoActivo() && this.modo === "reposo";
    for (const s of this.estrellas) {
      if (!s.viva) continue;
      const calor = s.calor || 0;
      const color = calor > 0.5 ? mezclar(this.lila, this.caliente, (calor - 0.5) * 2) : mezclar(this.blanco, this.lila, calor * 2);
      const alfa = parpadeo ? s.a * (0.7 + 0.3 * Math.sin(t * 0.0016 + s.fase)) : Math.min(1, s.a + calor * 0.6);
      const e = s.estela;
      if (e.length >= 4) {
        /* estela curva que se desvanece hacia atrás */
        ctx.globalCompositeOperation = "lighter";
        const tramos = e.length / 2 - 1;
        for (let i = 0; i < tramos; i++) {
          ctx.strokeStyle = `rgba(${color},${alfa * ((i + 1) / tramos)})`;
          ctx.lineWidth = s.tam * (1 + calor * 1.4) * (0.4 + 0.6 * (i + 1) / tramos);
          ctx.beginPath();
          ctx.moveTo(e[i * 2], e[i * 2 + 1]);
          ctx.lineTo(e[i * 2 + 2], e[i * 2 + 3]);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.fillStyle = `rgba(${color},${alfa})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.tam, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/* ── Agujero negro (lienzo) ───────────────────────────────────
 * Capas, de atrás hacia delante:
 *   1. resplandor
 *   2. «cúpula»: la mitad trasera del disco, curvada por la lente gravitatoria
 *      por encima de la sombra. Sus extremos se unen con el disco delantero.
 *   3. imagen secundaria fina por debajo de la sombra
 *   4. anillo de fotones
 *   5. sombra (negro puro)
 *   6. mitad delantera del disco, casi de canto, que cruza por delante
 * El lado izquierdo del disco viene hacia nosotros y brilla más (efecto Doppler).
 * Escucha el evento "acelerar" (detail = factor de velocidad) en su elemento.
 */
export const RADIO_SOMBRA = 0.11;   /* fracción del ancho; igual que .agujero__horizonte (22 %) */
const INCLINACION = 0.12;           /* aplastamiento del disco delantero: lo vemos casi de canto */
const GIRO_PANTALLA = -0.16;        /* rad: el disco no está perfectamente horizontal */
const DISCO_DENTRO = 1.5;           /* radios de sombra */
const DISCO_FUERA = 4.2;
const PARTICULAS = 2400;
const ANILLOS = 120;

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
    const blanco = [255, 250, 244];
    this.rgb = {
      blanco,
      disco: aRgb(leerToken("--c-disco") || "#ffd9b8"),
      claro: aRgb(leerToken("--c-lila-claro") || "#d9ccff"),
      lila: aRgb(leerToken("--c-lila") || "#b49cff"),
    };
    this.prepararSprites();
    /* con otro color de tema, el brillo del agujero 2D también cambia */
    document.addEventListener("tema", () => {
      this.rgb.claro = aRgb(leerToken("--c-lila-claro") || "#d9ccff");
      this.rgb.lila = aRgb(leerToken("--c-lila") || "#b49cff");
      this.prepararSprites();
    });
    elemento.addEventListener("acelerar", (e) => { this.objetivo = e.detail; this.arrancar(); });
    document.addEventListener("movimiento", () => this.arrancar());
    document.addEventListener("calidad", () => { this.W = 0; this.medir(); });
    document.addEventListener("visibilitychange", () => this.arrancar());
    new ResizeObserver(() => this.medir()).observe(elemento);
    new IntersectionObserver(([entrada]) => {
      this.visible = entrada.isIntersecting;
      this.arrancar();
    }).observe(elemento);
    this.medir();
  }

  /* color del disco según la distancia al centro: k = 0 borde interior, 1 borde exterior */
  colorDisco(k) {
    const { blanco, disco, claro, lila } = this.rgb;
    if (k < 0.12) return mezclar(blanco, disco, k / 0.12);
    if (k < 0.42) return mezclar(disco, claro, (k - 0.12) / 0.3);
    return mezclar(claro, lila, (k - 0.42) / 0.58);
  }

  /* intensidad del disco según k: sube muy rápido en el borde interior y cae hacia fuera */
  perfil(k) {
    const entrada = Math.min(1, k / 0.035);
    return entrada * Math.pow(1 - k, 1.8);
  }

  prepararSprites() {
    this.sprites = Array.from({ length: 10 }, (_, i) => {
      const color = this.colorDisco(i / 9).join(",");
      const c = document.createElement("canvas");
      c.width = c.height = 24;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.25, `rgba(${color},0.8)`);
      gr.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 24, 24);
      return c;
    });
  }

  medir() {
    const ancho = this.el.offsetWidth;
    if (!ancho) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * Math.max(calidad().resolucion, 0.6);
    const W = Math.round(ancho * dpr);
    if (W === this.W) return;
    this.W = W;
    this.lienzo.width = this.lienzo.height = W;
    this.R = W * RADIO_SOMBRA;
    this.rin = DISCO_DENTRO * this.R;
    this.rout = DISCO_FUERA * this.R;
    this.texturas();
    this.generar();
    this.dibujar();
    this.arrancar();
  }

  /* La cúpula: la luz del disco trasero, curvada, abraza la sombra.
     ancho(k) y techo(k) son los semiejes de la media elipse del anillo k. */
  ancho(k) { return this.R * (1.12 + 2.75 * k); }
  techo(k) { return this.R * (1.1 + 1.0 * Math.pow(k, 0.85)); }

  lienzoNuevo() {
    const c = document.createElement("canvas");
    c.width = c.height = this.W;
    return c;
  }

  /* máscara Doppler: el lado izquierdo (ángulo π) brilla más */
  doppler(g) {
    if (!g.createConicGradient) return;
    const c = this.W / 2;
    const m = g.createConicGradient(0, c, c);
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      m.addColorStop(i / 36, `rgba(0,0,0,${0.5 + 0.5 * Math.pow((1 - Math.cos(a)) / 2, 1.3)})`);
    }
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = m;
    g.fillRect(0, 0, this.W, this.W);
    g.globalCompositeOperation = "source-over";
  }

  texturas() {
    const { W, R, rin, rout } = this;
    const c = W / 2;
    const grosor = ((rout - rin) / ANILLOS) * 1.7;

    /* disco delantero: medias elipses inferiores, casi de canto */
    this.texFrente = this.lienzoNuevo();
    let g = this.texFrente.getContext("2d");
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < ANILLOS; i++) {
      const k = i / (ANILLOS - 1);
      const r = rin + (rout - rin) * k;
      g.strokeStyle = `rgba(${this.colorDisco(k)},${0.36 * this.perfil(k)})`;
      g.lineWidth = grosor * 1.2;
      g.beginPath();
      g.ellipse(c, c, r, r * INCLINACION, 0, 0, Math.PI);
      g.stroke();
    }
    this.doppler(g);

    /* cúpula: medias elipses superiores con la misma anchura que el disco */
    this.texCupula = this.lienzoNuevo();
    g = this.texCupula.getContext("2d");
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < ANILLOS; i++) {
      const k = i / (ANILLOS - 1);
      const r = rin + (rout - rin) * k;
      g.strokeStyle = `rgba(${this.colorDisco(k)},${0.3 * this.perfil(k)})`;
      g.lineWidth = grosor * 1.2;
      g.beginPath();
      g.ellipse(c, c, this.ancho(k), this.techo(k), 0, Math.PI, Math.PI * 2);
      g.stroke();
    }
    this.doppler(g);

    /* imagen secundaria: un arco fino que abraza la sombra por debajo */
    this.texSecundaria = this.lienzoNuevo();
    g = this.texSecundaria.getContext("2d");
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 18; i++) {
      const k = i / 17;
      g.strokeStyle = `rgba(${this.colorDisco(k * 0.6)},${0.32 * this.perfil(k)})`;
      g.lineWidth = Math.max(1, R * 0.03);
      g.beginPath();
      g.ellipse(c, c, R * (1.05 + 0.5 * k), R * (1.04 + 0.22 * k), 0, 0.05, Math.PI - 0.05);
      g.stroke();
    }
    this.doppler(g);
  }

  generar() {
    const { W, rin, rout } = this;
    this.particulas = Array.from({ length: PARTICULAS }, () => {
      const k = Math.pow(Math.random(), 1.6);
      return {
        r: rin + (rout - rin) * k,
        k,
        a0: Math.random() * Math.PI * 2,
        tam: W * (0.004 + Math.random() * 0.009) * (1 - 0.3 * k),
        brillo: (0.05 + 0.22 * this.perfil(Math.max(k, 0.04))) * (0.4 + Math.random()),
        sprite: Math.min(9, Math.round(k * 9)),
      };
    });
  }

  arrancar() {
    if (this.bucle) return;
    if (!movimientoActivo() || !this.visible || document.hidden) { this.dibujar(); return; }
    let anterior = performance.now();
    const paso = (t) => {
      if (!tocaDibujar(t, anterior)) { this.bucle = requestAnimationFrame(paso); return; }
      const dt = Math.min((t - anterior) / 1000, 0.1);
      anterior = t;
      this.velocidad += (this.objetivo - this.velocidad) * Math.min(1, dt * 3);
      this.fase += dt * this.velocidad;
      this.dibujar();
      if (movimientoActivo() && this.visible && !document.hidden) this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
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
    fondo.addColorStop(0, `rgba(${lila},0.14)`);
    fondo.addColorStop(0.4, `rgba(${lila},0.04)`);
    fondo.addColorStop(1, `rgba(${lila},0)`);
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, W, W);

    ctx.translate(c, c);
    ctx.rotate(GIRO_PANTALLA);
    ctx.globalCompositeOperation = "lighter";

    /* 2 y 3 · cúpula e imagen secundaria */
    ctx.drawImage(this.texCupula, -c, -c);
    ctx.drawImage(this.texSecundaria, -c, -c);

    /* partículas: giran más rápido cuanto más cerca (ley de Kepler) */
    const delante = [];
    for (const p of this.particulas) {
      const ang = p.a0 - this.fase * 0.8 * Math.pow(rin / p.r, 1.5);
      const cos = Math.cos(ang), sin = Math.sin(ang);
      const luz = p.brillo * (0.45 + 0.55 * Math.pow((1 - cos) / 2, 1.3) * 1.6);
      const x = p.r * cos;
      if (sin >= 0) delante.push(p, x, p.r * INCLINACION * sin, luz);
      else this.punto(p, this.ancho(p.k) * cos, this.techo(p.k) * sin, luz * 0.45, p.tam * 0.7);
    }

    /* 4 · anillo de fotones */
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(${this.rgb.claro.join(",")},0.16)`;
    ctx.lineWidth = W * 0.018;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(${mezclar(this.rgb.disco, this.rgb.blanco, 0.6).join(",")},0.9)`;
    ctx.lineWidth = Math.max(1, W * 0.0022);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.025, 0, Math.PI * 2); ctx.stroke();

    /* 5 · sombra */
    ctx.globalCompositeOperation = "source-over";
    const sombra = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.015);
    sombra.addColorStop(0, "rgba(0,0,0,1)");
    sombra.addColorStop(0.94, "rgba(0,0,0,1)");
    sombra.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sombra;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.015, 0, Math.PI * 2); ctx.fill();

    /* 6 · disco delantero */
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(this.texFrente, -c, -c);
    for (let i = 0; i < delante.length; i += 4) this.punto(delante[i], delante[i + 1], delante[i + 2], delante[i + 3], delante[i].tam);

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  punto(p, x, y, alfa, tam) {
    this.ctx.globalAlpha = Math.min(1, alfa);
    this.ctx.drawImage(this.sprites[p.sprite], x - tam / 2, y - tam / 2, tam, tam);
  }
}

/* El agujero se dibuja con WebGL; si el navegador no puede, con el dibujo 2D */
/* Si el WebGL va demasiado lento en este equipo, se recuerda para las próximas visitas
   y se usa el dibujo 2D (también se salta la cámara del viaje). */
const CLAVE_GPU = "rr-gpu-lenta";
const DIAS_RECUERDO = 7;   /* pasado ese tiempo se vuelve a probar el WebGL (drivers, otro equipo...) */
let gpuLenta = (() => {
  try { return Date.now() - Number(localStorage.getItem(CLAVE_GPU) || 0) < DIAS_RECUERDO * 864e5; } catch { return false; }
})();

export function crearAgujero(elemento) {
  if (gpuLenta) bajarCalidad(NIVEL_MINIMO);   /* ya se sabe que este equipo va justo */
  const gl = gpuLenta ? null : AgujeroWebGL.crear(elemento);
  if (!gl) return new AgujeroNegro(elemento);
  gl.lienzo.classList.add("agujero__lienzo--amplio");

  /* el resto de la web habla con «motor», que apunta al dibujo que esté activo */
  let actual = gl;
  gl.alIrLento = () => {
    gpuLenta = true;
    bajarCalidad(NIVEL_MINIMO);   /* el 2D que lo sustituye también va ligero (30 fps) */
    try { localStorage.setItem(CLAVE_GPU, String(Date.now())); } catch { /* sin almacenamiento: solo esta visita */ }
    gl.retirar();
    /* un lienzo con contexto WebGL no admite 2D: se cambia por uno nuevo */
    const nuevo = gl.lienzo.cloneNode(false);
    nuevo.classList.remove("agujero__lienzo--amplio");
    gl.lienzo.replaceWith(nuevo);
    actual = new AgujeroNegro(elemento);
  };
  return new Proxy({}, {
    get: (_, k) => { const v = actual[k]; return typeof v === "function" ? v.bind(actual) : v; },
    set: (_, k, v) => { actual[k] = v; return true; },
  });
}

/* ── Transición ───────────────────────────────────────────────── */
const centro = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
};

/* Un elemento se estira hacia (dx, dy) y desaparece: espaguetización */
function caer(el, dx, dy, duracion, retraso, easing) {
  const th = (Math.atan2(dy, dx) * 180) / Math.PI;
  const giro = (sx, sy) => `rotate(${th}deg) scale(${sx}, ${sy}) rotate(${-th}deg)`;
  return el.animate([
    { transform: `translate(0px, 0px) ${giro(1, 1)}`, filter: "blur(0px)", opacity: 1 },
    { transform: `translate(${dx * 0.06}px, ${dy * 0.06}px) ${giro(1.12, 0.9)}`, filter: "blur(0px)", opacity: 1, offset: 0.35 },
    { transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) ${giro(0.9, 0.05)}`, filter: "blur(1px)", opacity: 0.9, offset: 0.85 },
    { transform: `translate(${dx}px, ${dy}px) ${giro(0.15, 0.01)}`, filter: "blur(3px)", opacity: 0 },
  ], { duration: duracion, delay: retraso, easing, fill: "forwards" });
}

/* Escala para que un agujero cubra toda la caja */
function escalaParaCubrir(caja, c, radio) {
  const esquinas = [[caja.left, caja.top], [caja.right, caja.top], [caja.left, caja.bottom], [caja.right, caja.bottom]];
  return (Math.max(...esquinas.map(([x, y]) => Math.hypot(x - c.x, y - c.y))) / radio) * 1.12;
}

const entrar = (t) => t * t * t;                 /* acelera: caemos */
const salir = (t) => 1 - Math.pow(1 - t, 3);     /* frena: nos alejamos */

/**
 * Crea la transición entre portada y proyectos.
 * @param {object} o
 * @param {HTMLElement} o.escena     contenedor con overflow: clip
 * @param {HTMLElement} o.agujero    el .agujero de la portada
 * @param {object} [o.motor]         lo que dibuja ese agujero (crearAgujero); da continuidad al giro del disco
 * @param {HTMLElement} o.portada    lo que se oculta
 * @param {HTMLElement} o.destino    lo que aparece (empieza con hidden)
 * @param {HTMLElement[]} o.caen     elementos de la portada que se traga el agujero, en orden
 * @param {Estrellas} [o.estrellas]
 * Dentro de destino, los elementos con [data-sale] salen del agujero; el resto aparece con un fundido.
 */
export function crearViaje({ escena, agujero, motor, portada, destino, caen, estrellas }) {
  const horizonte = agujero.querySelector(".agujero__horizonte");
  let ocupado = false;
  let pendiente = null;   /* si piden ir o volver a mitad de un viaje, se hace al terminar */

  const velo = document.createElement("div");
  velo.className = "velo";
  velo.setAttribute("aria-hidden", "true");
  /* tres aros para la onda expansiva, que salen uno tras otro */
  const destellos = [0, 1, 2].map(() => {
    const d = document.createElement("div");
    d.className = "destello";
    d.setAttribute("aria-hidden", "true");
    return d;
  });
  const lienzo = document.createElement("canvas");
  lienzo.className = "escena__viaje";
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.hidden = true;
  escena.append(lienzo, velo, ...destellos);
  const camara = ViajeWebGL.crear(lienzo);   /* null sin WebGL: entonces el paso es un fundido */

  const acelerar = (f) => agujero.dispatchEvent(new CustomEvent("acelerar", { detail: f }));
  const enfocar = (el) => { if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
  const deDestino = () => {
    const salen = [...destino.querySelectorAll("[data-sale]")];
    const resto = [...destino.children].filter((el) => !el.matches("[data-sale]") && !el.querySelector("[data-sale]"));
    return { salen, resto };
  };
  /* Parte de la escena que se ve en pantalla: en móvil la lista de proyectos es más alta
     que la pantalla, y el agujero tiene que aparecer donde está mirando la persona */
  const zonaVisible = () => {
    const r = escena.getBoundingClientRect();
    const arriba = Math.max(r.top, 0), abajo = Math.min(r.bottom, window.innerHeight);
    const izq = Math.max(r.left, 0), der = Math.min(r.right, window.innerWidth);
    return { x: (izq + der) / 2, y: (arriba + abajo) / 2, w: der - izq, h: abajo - arriba };
  };
  const centroEscena = () => { const z = zonaVisible(); return { x: z.x, y: z.y, w: z.w }; };
  /* El agujero pequeño de la órbita de proyectos, si se ve (con la animación apagada no está) */
  const nucleoOrbita = () => {
    const n = destino.querySelector(".orbita__nucleo");
    return n && n.getClientRects().length ? n : null;
  };
  const escalaEscena = () => { const z = zonaVisible(); return Math.min(z.w, z.h) * 0.5; };

  async function fundido(salir, entrar) {
    await salir.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" }).finished;
    salir.hidden = true;
    salir.getAnimations().forEach((a) => a.cancel());
    entrar.hidden = false;
    await entrar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished;
  }

  function fijarVelo(alfa) {
    velo.getAnimations().forEach((a) => a.cancel());
    velo.classList.toggle("velo--activo", alfa === 1);
  }

  /* Onda expansiva sutil desde (x, y) de la pantalla: aros difusos que se abren
     por el fondo, cada uno más tenue y más tarde que el anterior */
  function destellar(x, y) {
    const caja = escena.getBoundingClientRect();
    const px = x - caja.left, py = y - caja.top;
    const duracion = ms("--m-onda-expansiva", 2400);
    const curva = leerToken("--ease-emerger");
    destellos.forEach((d, i) => {
      const fuerza = 1 - i * 0.3;
      d.animate([
        { transform: `translate(${px}px, ${py}px) scale(0.08)`, opacity: 0, filter: "blur(10px)" },
        { transform: `translate(${px}px, ${py}px) scale(0.6)`, opacity: 0.9 * fuerza, filter: "blur(4px)", offset: 0.18 },
        { transform: `translate(${px}px, ${py}px) scale(${3.4 - i * 0.5})`, opacity: 0, filter: "blur(1px)" },
      ], { duration: duracion, delay: i * 260, easing: curva });
    });
  }

  function terminar() {
    ocupado = false;
    const siguiente = pendiente;
    pendiente = null;
    siguiente?.();
  }

  /* ── Asomarse con el scroll ─────────────────────────────────
   * Antes del viaje, cada gesto de scroll acerca un poco más: en la portada las letras
   * empiezan a caer al agujero (la misma caída del viaje, a medias) y el agujero se
   * acerca; en proyectos la órbita se va cerrando y gira más deprisa.
   * fraccion va de 0 (nada) a 1 (justo antes de viajar). Con 0, todo vuelve a su sitio.
   * Al viajar, ir() y volver() siguen desde donde se quedó, sin saltos. */
  let asomo = null;       /* { caidas, zoom, t, objetivo, raf } */
  let zoomAsomo = null;   /* el acercamiento del agujero, que dura hasta que se oculta la portada */
  const quitarZoom = () => { zoomAsomo?.cancel(); zoomAsomo = null; };
  const ASOMO_MAX = 0.9;  /* parte del viaje que se adelanta como mucho: las letras apenas empiezan a estirarse */
  const ZOOM_MAX = 0.25;  /* cuánto se acerca el agujero como mucho */

  function soltarAsomo() {
    const previo = asomo;
    asomo = null;
    if (previo) cancelAnimationFrame(previo.raf);
    return previo;
  }

  function asomar(fraccion) {
    if (ocupado || portada.hidden || !movimientoActivo()) return;
    const viaje = ms("--m-viaje", 1600);
    if (!asomo) {
      if (fraccion <= 0) return;
      const c = centro(horizonte);
      const gravedad = leerToken("--ease-gravedad");
      const caidas = caen.map((el, i) => {
        const p = centro(el);
        const a = caer(el, c.x - p.x, c.y - p.y, viaje * 0.75, 150 + i * 110, gravedad);
        a.pause();
        a.currentTime = 0;
        return a;
      });
      const zoom = agujero.animate([{ transform: "scale(1)" }, { transform: `scale(${1 + ZOOM_MAX})` }], { duration: 1000, fill: "forwards" });
      zoom.pause();
      zoom.currentTime = 0;
      asomo = { caidas, zoom, t: 0, objetivo: 0, raf: 0 };
    }
    const tope = viaje * ASOMO_MAX;
    asomo.objetivo = fraccion * tope;
    acelerar(1 + fraccion * 3);
    const paso = () => {
      const a = asomo;
      if (!a) return;
      a.t += (a.objetivo - a.t) * 0.14;
      if (Math.abs(a.objetivo - a.t) < 1) a.t = a.objetivo;
      a.caidas.forEach((x) => { x.currentTime = a.t; });
      a.zoom.currentTime = (a.t / tope) * 1000;
      if (a.t === a.objetivo) {
        a.raf = 0;
        if (a.objetivo === 0) { a.caidas.forEach((x) => x.cancel()); a.zoom.cancel(); asomo = null; }
        return;
      }
      a.raf = requestAnimationFrame(paso);
    };
    if (!asomo.raf) asomo.raf = requestAnimationFrame(paso);
  }

  let asomoOrbita = null;   /* { anim, valor } */
  function soltarAsomoOrbita() {
    if (!asomoOrbita) return;
    asomoOrbita.anim.cancel();
    asomoOrbita = null;
  }

  function asomarOrbita(fraccion) {
    if (ocupado || destino.hidden || !movimientoActivo()) return;
    const nucleo = nucleoOrbita();
    if (!nucleo) return;
    const orbita = nucleo.closest(".orbita");
    const leido = parseFloat(getComputedStyle(orbita).getPropertyValue("--encoger"));
    const actual = Number.isFinite(leido) ? leido : 1;   /* 0 es un valor válido: órbita cerrada */
    const valor = 1 - fraccion * 0.35;
    asomoOrbita?.anim.cancel();
    const anim = orbita.animate([{ "--encoger": actual }, { "--encoger": valor }],
      { duration: ms("--m-medio", 300) * 1.5, easing: leerToken("--ease-salida"), fill: "forwards" });
    asomoOrbita = { anim, valor };
    orbita.getAnimations().find((a) => a.animationName === "girar-orbita")?.updatePlaybackRate(1 + fraccion * 4);
    if (fraccion <= 0) anim.finished.then(() => { if (asomoOrbita?.anim === anim) soltarAsomoOrbita(); }, () => {});
  }

  /* Con la animación apagada no queda nada a medias: letras en su sitio, agujero sin
     zoom y órbita abierta, a su ritmo normal */
  function limpiarAsomos() {
    const previo = soltarAsomo();
    previo?.caidas.forEach((x) => x.cancel());
    previo?.zoom.cancel();
    if (previo) acelerar(1);
    const orbita = nucleoOrbita()?.closest(".orbita");
    soltarAsomoOrbita();
    orbita?.getAnimations().find((a) => a.animationName === "girar-orbita")?.updatePlaybackRate(1);
  }
  document.addEventListener("movimiento", (e) => { if (!e.detail.activo) limpiarAsomos(); });

  async function ir() {
    if (ocupado) return new Promise((listo) => { pendiente = () => ir().then(listo); });
    if (!destino.hidden) return;
    ocupado = true;
    try {
      if (!movimientoActivo()) {
        limpiarAsomos();
        await fundido(portada, destino);
        enfocar(destino.querySelector("h2, h1"));
        return;
      }
      const viaje = ms("--m-viaje", 1600);
      const gravedad = leerToken("--ease-gravedad");
      const emerger = leerToken("--ease-emerger");
      const c = centro(horizonte);
      const caja = escena.getBoundingClientRect();

      /* 1 · Absorción: las estrellas y los textos caen al agujero.
         Si ya se estaban metiendo por el scroll (asomar), se sigue desde ahí. */
      const previo = soltarAsomo();
      acelerar(5);
      estrellas?.atraer(c.x - caja.left, c.y - caja.top, c.w / 2);
      const caidas = caen.map((el, i) => {
        const p = centro(el);
        return caer(el, c.x - p.x, c.y - p.y, viaje * 0.75, 150 + i * 110, gravedad);
      });
      if (previo) {
        caidas.forEach((a) => { a.currentTime = previo.t; });
        previo.caidas.forEach((a) => a.cancel());
      }
      zoomAsomo = previo?.zoom ?? null;
      await espera(Math.max(0, viaje * 0.6 - (previo?.t ?? 0)));

      if (!camara || gpuLenta) {
        await Promise.all(caidas.map((a) => a.finished));
        portada.hidden = true;
        caidas.forEach((a) => a.cancel());
        quitarZoom();
        acelerar(1);
        destino.hidden = false;
        const nucleo = nucleoOrbita();
        if (nucleo) {
          await soltarOrbita(nucleo, viaje, emerger, caja);
          return;
        }
        const ce = centroEscena();
        destellar(ce.x, ce.y);
        await destino.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }).finished;
        enfocar(destino.querySelector("h2, h1"));
        return;
      }

      /* 2 · Entramos: la cámara cae hacia el agujero a pantalla completa */
      lienzo.hidden = false;
      camara.preparar();
      agujero.classList.add("agujero--oculto");
      /* se mide ya (luego la portada se oculta), con el acercamiento del scroll incluido */
      const escalaAgujero = agujero.getBoundingClientRect().width / 2;
      const reloj = await camara.recorrido({
        centro: c, escala: escalaAgujero, desde: 15, hasta: 1.55,
        duracion: viaje * 0.8, tiempo: motor?.tiempo ?? 0, giro: 7, curva: entrar,
      });
      await Promise.all(caidas.map((a) => a.finished));

      /* 3 · Al otro lado: nos alejamos de un agujero y de él salen los proyectos */
      fijarVelo(1);
      portada.hidden = true;
      caidas.forEach((a) => a.cancel());
      quitarZoom();
      agujero.classList.remove("agujero--oculto");
      acelerar(1);
      destino.hidden = false;

      /* si hay órbita, salimos por su propio agujero: no aparece otro */
      const nucleo = nucleoOrbita();
      if (nucleo) {
        lienzo.hidden = true;
        await soltarOrbita(nucleo, viaje, emerger, caja, () => fijarVelo(0));
        return;
      }

      camara.preparar();   /* la escena cambia de alto con los proyectos: el lienzo se vuelve a medir */
      const ce = centroEscena();
      const escala = escalaEscena();
      const { salen, resto } = deDestino();
      const posiciones = salen.map((el) => centro(el));
      fijarVelo(0);
      estrellas?.nacer(viaje * 0.9, ce.x - caja.left, ce.y - caja.top);

      const alejarse = camara.recorrido({
        centro: c, escala: escalaAgujero, desde: 1.55, hasta: 15, duracion: viaje * 0.9, tiempo: reloj, giro: 5, curva: salir,
        hacia: { centro: ce, escala },
      })
        .then((t) => camara.recorrido({ centro: ce, escala, desde: 15, hasta: 90, duracion: viaje * 0.6, tiempo: t, giro: 2, curva: entrar }));

      const llegadas = salen.map((el, i) => {
        const p = posiciones[i];
        const dx = ce.x - p.x, dy = ce.y - p.y;
        const lado = i % 2 ? -1 : 1;
        return el.animate([
          { transform: `translate(${dx}px, ${dy}px) rotate(${lado * 160}deg) scale(0.02)`, opacity: 0, filter: "blur(10px)" },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) rotate(${lado * 50}deg) scale(0.45)`, opacity: 1, filter: "blur(3px)", offset: 0.4 },
          { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1, filter: "blur(0px)" },
        ], { duration: viaje * 0.65, delay: viaje * 0.3 + i * 130, easing: emerger, fill: "backwards" });
      });
      const fundidos = resto.map((el, i) => el.animate(
        [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0px)" }],
        { duration: viaje * 0.4, delay: viaje * 0.6 + salen.length * 130 + i * 80, easing: emerger, fill: "backwards" },
      ));

      await Promise.all(llegadas.map((a) => a.finished));
      enfocar(destino.querySelector("h2, h1"));
      await alejarse;
      await lienzo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished;
      lienzo.hidden = true;
      destellar(ce.x, ce.y);
      await Promise.all(fundidos.map((a) => a.finished));
    } finally {
      quitarZoom();
      lienzo.hidden = true;
      agujero.classList.remove("agujero--oculto");
      fijarVelo(0);
      terminar();
    }
  }

  /* Lo contrario de tragarOrbita: venimos del negro (dentro del agujero) y el agujero
     de la órbita se encoge hasta su tamaño; de él salen en espiral los anillos y las
     tarjetas, que giran deprisa y van frenando hasta su ritmo de siempre. */
  async function soltarOrbita(nucleo, viaje, emerger, caja, alEmpezar) {
    const orbita = nucleo.closest(".orbita");
    const c = centro(nucleo);
    const z = zonaVisible();
    const vista = { left: z.x - z.w / 2, right: z.x + z.w / 2, top: z.y - z.h / 2, bottom: z.y + z.h / 2 };
    const espiral = viaje * 1.1;
    const animaciones = [];
    const anotar = (a) => { animaciones.push(a); return a; };

    /* el agujero empieza tapándolo todo: es el mismo negro del que venimos */
    anotar(nucleo.animate(
      [{ transform: `scale(${escalaParaCubrir(vista, c, c.w / 2)})` }, { transform: "scale(1)" }],
      { duration: viaje * 0.55, easing: emerger },
    ));
    alEmpezar?.();
    estrellas?.nacer(viaje * 0.9, c.x - caja.left, c.y - caja.top);

    const giro = orbita.getAnimations().find((a) => a.animationName === "girar-orbita");
    giro?.updatePlaybackRate(16);
    const marchas = [8, 3, 1].map((v, i) => setTimeout(() => giro?.updatePlaybackRate(v), viaje * 0.35 + i * espiral * 0.25));

    const retraso = viaje * 0.3;
    const desde = { duration: espiral, delay: retraso, easing: emerger, fill: "backwards" };
    anotar(orbita.animate([{ "--encoger": 0 }, { "--encoger": 1 }], desde));
    orbita.querySelectorAll(".orbita__disco").forEach((el) => anotar(el.animate([
      { transform: "scale(0.2)", opacity: 0 },
      { transform: "scale(1)", opacity: 1 },
    ], desde)));
    orbita.querySelectorAll(".tarjeta").forEach((el) => anotar(el.animate([
      { transform: "scale(0.02)", opacity: 0, filter: "blur(4px)" },
      { transform: "scale(0.7)", opacity: 1, filter: "blur(0px)", offset: 0.5 },
      { transform: "scale(1)", opacity: 1, filter: "blur(0px)" },
    ], desde)));
    const { resto } = deDestino();
    resto.forEach((el, i) => anotar(el.animate(
      [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0px)" }],
      { duration: viaje * 0.4, delay: retraso + espiral * 0.5 + i * 80, easing: emerger, fill: "backwards" },
    )));

    await Promise.all(animaciones.map((a) => a.finished));
    marchas.forEach(clearTimeout);
    giro?.updatePlaybackRate(1);
    enfocar(destino.querySelector("h2, h1"));
    destellar(c.x, c.y);
  }

  /* La órbita gira cada vez más deprisa y se cierra sobre su agujero: las tarjetas
     y los anillos caen en espiral, los textos se estiran hacia él y, al final, el
     agujero crece hasta tapar la pantalla. Es el mismo cruce del horizonte del viaje
     de ida, pero con el agujero que ya estaba ahí. */
  async function tragarOrbita(nucleo, viaje, gravedad, caja) {
    const orbita = nucleo.closest(".orbita");
    const c = centro(nucleo);
    const espiral = viaje * 0.9;
    const animaciones = [];
    const anotar = (a) => { animaciones.push(a); return a; };

    const giro = orbita.getAnimations().find((a) => a.animationName === "girar-orbita");
    giro?.play();   /* aunque el puntero la tuviera parada */
    const marchas = [3, 8, 16].map((v, i) => setTimeout(() => giro?.updatePlaybackRate(v), i * espiral * 0.25));
    estrellas?.atraer(c.x - caja.left, c.y - caja.top, c.w / 2);

    /* si el scroll ya la estaba cerrando (asomarOrbita), se sigue desde ahí */
    const leido = parseFloat(getComputedStyle(orbita).getPropertyValue("--encoger"));
    const yaCerrada = Number.isFinite(leido) ? leido : 1;
    anotar(orbita.animate([{ "--encoger": yaCerrada }, { "--encoger": 0 }], { duration: espiral, easing: gravedad, fill: "forwards" }));
    soltarAsomoOrbita();
    orbita.querySelectorAll(".tarjeta").forEach((el) => anotar(el.animate([
      { transform: "scale(1)", opacity: 1, filter: "blur(0px)" },
      { transform: "scale(0.7)", opacity: 1, filter: "blur(0px)", offset: 0.5 },
      { transform: "scale(0.02)", opacity: 0, filter: "blur(4px)" },
    ], { duration: espiral, easing: gravedad, fill: "forwards" })));
    orbita.querySelectorAll(".orbita__disco").forEach((el) => anotar(el.animate([
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(0.2)", opacity: 0 },
    ], { duration: espiral, easing: gravedad, fill: "forwards" })));
    const { resto } = deDestino();
    resto.forEach((el, i) => {
      const p = centro(el);
      anotar(caer(el, c.x - p.x, c.y - p.y, viaje * 0.6, viaje * 0.15 + i * 90, gravedad));
    });
    await espera(espiral);
    marchas.forEach(clearTimeout);

    /* cruzamos: el agujero crece hasta tapar todo lo que se ve */
    const z = zonaVisible();
    const vista = { left: z.x - z.w / 2, right: z.x + z.w / 2, top: z.y - z.h / 2, bottom: z.y + z.h / 2 };
    await anotar(nucleo.animate(
      [{ transform: "scale(1)" }, { transform: `scale(${escalaParaCubrir(vista, c, c.w / 2)})` }],
      { duration: viaje * 0.45, easing: gravedad, fill: "forwards" },
    )).finished;

    return {
      reloj: motor?.tiempo ?? 0,
      inicio: c,
      deshacer: () => { animaciones.forEach((a) => a.cancel()); giro?.updatePlaybackRate(1); },
    };
  }

  async function volver() {
    if (ocupado) return new Promise((listo) => { pendiente = () => volver().then(listo); });
    if (destino.hidden) return;
    ocupado = true;
    try {
      const sinCamara = !camara || gpuLenta;
      if (!movimientoActivo() || (sinCamara && !nucleoOrbita())) {
        limpiarAsomos();
        await fundido(destino, portada);
        if (movimientoActivo()) { const c = centro(horizonte); destellar(c.x, c.y); }
        return;
      }
      const viaje = ms("--m-viaje", 1600);
      const gravedad = leerToken("--ease-gravedad");
      const emerger = leerToken("--ease-emerger");
      const caja = escena.getBoundingClientRect();
      const ce = centroEscena();
      const escala = escalaEscena();

      const nucleo = nucleoOrbita();
      let reloj, inicio, deshacer;
      if (nucleo) {
        /* el propio agujero de la órbita se traga los proyectos: no aparece otro */
        ({ reloj, inicio, deshacer } = await tragarOrbita(nucleo, viaje, gravedad, caja));
      } else {
        /* sin órbita: el agujero aparece a lo lejos, en el centro, y se traga los proyectos */
        lienzo.hidden = false;
        camara.preparar();
        reloj = await camara.recorrido({ centro: ce, escala, desde: 90, hasta: 15, duracion: viaje * 0.4, giro: 4, curva: salir });
        const radio = escala * 0.22 * 0.5;
        estrellas?.atraer(ce.x - caja.left, ce.y - caja.top, radio);
        const { salen, resto } = deDestino();
        const caidas = [...salen, ...resto].map((el, i) => {
          const p = centro(el);
          return caer(el, ce.x - p.x, ce.y - p.y, viaje * 0.6, i * 70, gravedad);
        });
        reloj = await camara.recorrido({ centro: ce, escala, desde: 15, hasta: 11, duracion: viaje * 0.6 + caidas.length * 70, tiempo: reloj, giro: 7 });
        reloj = await camara.recorrido({ centro: ce, escala, desde: 11, hasta: 1.55, duracion: viaje * 0.55, tiempo: reloj, giro: 9, curva: entrar });
        inicio = ce;
        deshacer = () => caidas.forEach((a) => a.cancel());
      }

      if (sinCamara) {
        /* sin WebGL: tras el negro, la portada vuelve a salir de su agujero */
        fijarVelo(1);
        destino.hidden = true;
        deshacer();
        portada.hidden = false;
        fijarVelo(0);
        const c = centro(horizonte);
        destellar(c.x, c.y);
        estrellas?.nacer(viaje * 0.7, c.x - caja.left, c.y - caja.top);   /* tragarOrbita se las llevó */
        await Promise.all(caen.map((el, i) => {
          const p = centro(el);
          return el.animate([
            { transform: `translate(${c.x - p.x}px, ${c.y - p.y}px) scale(0.1)`, opacity: 0, filter: "blur(6px)" },
            { transform: "translate(0px, 0px) scale(1)", opacity: 1, filter: "blur(0px)" },
          ], { duration: viaje * 0.55, delay: i * 70, easing: emerger, fill: "backwards" }).finished;
        }));
        return;
      }

      /* de vuelta en la portada: salimos del agujero de la portada */
      fijarVelo(1);
      destino.hidden = true;
      deshacer();
      portada.hidden = false;
      lienzo.hidden = false;
      agujero.classList.add("agujero--oculto");
      camara.preparar();   /* la escena cambia de alto al volver (en móvil, mucho): el lienzo se vuelve a medir */
      const c = centro(horizonte);
      fijarVelo(0);
      /* las estrellas salen del agujero de la portada (a la derecha en escritorio), no del centro */
      estrellas?.nacer(viaje * 0.7, c.x - caja.left, c.y - caja.top);
      const emergen = caen.map((el, i) => {
        const p = centro(el);
        return el.animate([
          { transform: `translate(${c.x - p.x}px, ${c.y - p.y}px) scale(0.1)`, opacity: 0, filter: "blur(6px)" },
          { transform: "translate(0px, 0px) scale(1)", opacity: 1, filter: "blur(0px)" },
        ], { duration: viaje * 0.55, delay: viaje * 0.3 + i * 70, easing: emerger, fill: "backwards" });
      });
      /* empezamos donde acabó la caída (centro de la vista) y nos deslizamos hasta el agujero
         de la portada mientras nos alejamos: sin saltos de sitio ni de tamaño */
      reloj = await camara.recorrido({
        centro: inicio, escala, desde: 1.55, hasta: 15, duracion: viaje * 0.8, tiempo: reloj, giro: 5, curva: salir,
        hacia: { centro: c, escala: agujero.offsetWidth / 2 },
      });
      if (motor) {
        /* el agujero de la portada sigue justo donde lo deja la cámara: mismo giro y
           misma velocidad (que luego frena sola), y dibujado antes de enseñarlo */
        motor.tiempo = reloj;
        motor.velocidad = 5;
        motor.objetivo = 1;
        motor.dibujar?.();
        /* sin esperar al aviso de que vuelve a verse: el giro sigue sin pararse ni un fotograma */
        motor.visible = true;
        motor.arrancar?.();
      }
      agujero.classList.remove("agujero--oculto");
      lienzo.hidden = true;
      destellar(c.x, c.y);
      await Promise.all(emergen.map((a) => a.finished));
    } finally {
      lienzo.hidden = true;
      agujero.classList.remove("agujero--oculto");
      fijarVelo(0);
      terminar();
    }
  }

  return { ir, volver, asomar, asomarOrbita, ocupado: () => ocupado };
}
