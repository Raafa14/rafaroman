/*
 * Agujero negro renderizado en la GPU (WebGL).
 *
 * Cada píxel lanza un rayo de luz desde la cámara y sigue su trayectoria curvada
 * por la gravedad de un agujero negro de Schwarzschild (unidades: radio del
 * horizonte = 1). Si el rayo cae dentro, el píxel es negro. Cada vez que cruza el
 * plano del disco de acreción suma su luz. Así salen solos el arco de luz por
 * encima de la sombra, la imagen fina por debajo y el anillo de fotones.
 * El disco gira más rápido por dentro (Kepler) y el lado que se acerca brilla más
 * (Doppler). Fondo transparente: las estrellas de la escena se ven detrás.
 *
 * Misma interfaz que AgujeroNegro (2D): .el, .medir(), evento "acelerar".
 */

import { movimientoActivo } from "./movimiento.js?v=20261204a";
import { calidad, bajarCalidad, NIVEL_MINIMO, tocaDibujar } from "./rendimiento.js?v=20261204a";

const leerToken = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
const aVec = (hex) => {
  const h = (hex || "#ffffff").replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

const VERTICES = `
attribute vec2 posicion;
void main() { gl_Position = vec4(posicion, 0.0, 1.0); }
`;

const FRAGMENTOS = `
precision highp float;
uniform vec2 uCentro;   // centro del agujero en el lienzo, en píxeles
uniform float uEscala;  // píxeles que equivalen a uv = 1 (medio ancho de .agujero)
uniform float uDist;    // distancia de la cámara: 15 en reposo; menos, entramos
uniform float uTiempo;
uniform vec3 uBlanco;
uniform vec3 uDisco;
uniform vec3 uClaro;
uniform vec3 uLila;

const float ELEV = 0.12;      // rad sobre el plano del disco: lo vemos casi de canto
const float ZOOM = 0.80;      // con uDist = 15, la sombra mide el 22 % del ancho de .agujero
const float GIRO = 0.16;      // inclinación en pantalla
const float RIN = 2.6;        // borde interior del disco
const float ROUT = 9.5;       // borde exterior

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * ruido(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}

vec3 paleta(float x) {
  if (x < 0.06) return mix(uBlanco, uDisco, x / 0.06);
  if (x < 0.3) return mix(uDisco, uClaro, (x - 0.06) / 0.24);
  return mix(uClaro, uLila, min((x - 0.3) / 0.4, 1.0));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uCentro) / uEscala;
  float c = cos(GIRO), s = sin(GIRO);
  uv = mat2(c, s, -s, c) * uv;

  vec3 cam = vec3(0.0, uDist * sin(ELEV), uDist * cos(ELEV));
  vec3 frente = normalize(-cam);
  vec3 derecha = normalize(cross(frente, vec3(0.0, 1.0, 0.0)));
  vec3 arriba = cross(derecha, frente);
  vec3 vel = normalize(frente + ZOOM * (uv.x * derecha + uv.y * arriba));
  vec3 pos = cam;

  vec3 h = cross(pos, vel);
  float h2 = dot(h, h);
  vec3 luz = vec3(0.0);
  float paso = 1.0;          // transmitancia que queda
  float rMin = 100.0;
  bool dentro = false;

  for (int i = 0; i < 220; i++) {
    float r = length(pos);
    float dt = clamp(0.07 * (r - 0.6), 0.015, 2.0);
    vec3 antes = pos;
    float r2 = r * r;
    vel += -1.5 * h2 * pos / (r2 * r2 * r) * dt;   // pow(r, 5) sale más caro en GPUs modestas
    pos += vel * dt;
    r = length(pos);
    rMin = min(rMin, r);

    if (antes.y * pos.y < 0.0) {
      vec3 cruce = mix(antes, pos, antes.y / (antes.y - pos.y));
      float rd = length(cruce.xz);
      if (rd > RIN && rd < ROUT) {
        float x = (rd - RIN) / (ROUT - RIN);
        float omega = 0.9 * pow(RIN / rd, 1.5);
        float a = uTiempo * omega;
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * cruce.xz;
        float n = fbm(vec2(rd * 2.6, 0.0) + q * 0.9);
        float vetas = 0.65 + 0.7 * fbm(vec2(rd * 7.0, atan(q.y, q.x) * 1.5));
        float intensidad = pow(RIN / rd, 2.0) * smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.45, 1.0, x));

        vec3 tangente = normalize(vec3(-cruce.z, 0.0, cruce.x));
        float v = 0.5 * sqrt(RIN / rd);
        float g = 1.0 / (1.0 - v * dot(tangente, -normalize(vel)));
        float doppler = clamp(pow(g, 3.0), 0.25, 3.5);
        vec3 color = paleta(clamp(x + 0.04 + (1.0 - g) * 0.45, 0.0, 1.0));

        float alfa = clamp(intensidad * (0.35 + 1.1 * n) * 1.3, 0.0, 0.92);
        luz += paso * color * intensidad * doppler * (0.3 + 1.3 * n) * vetas * 2.6;
        paso *= 1.0 - alfa;
      }
    }

    if (r < 1.0) { dentro = true; break; }
    if (r > max(uDist, 12.0) * 1.4 && dot(pos, vel) > 0.0) break;
    if (paso < 0.02) break;
  }

  if (!dentro && length(pos) < 3.0) dentro = true;   // rayo atrapado en órbita: también es sombra
  /* resplandor suave alrededor del anillo de fotones (solo fuera de la sombra) */
  if (!dentro) luz += paso * uLila * 0.12 * exp(-max(rMin - 1.5, 0.0) * 1.4);
  luz = 1.0 - exp(-luz * 1.1);
  float alfa = dentro ? 1.0 : clamp(max(max(luz.r, luz.g), luz.b), 0.0, 1.0);
  gl_FragColor = vec4(min(luz, vec3(alfa)), alfa);
}
`;

function compilar(gl, tipo, fuente) {
  const sh = gl.createShader(tipo);
  gl.shaderSource(sh, fuente);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || "shader");
  return sh;
}

/* Programa WebGL sobre un lienzo: compila el shader y dibuja con unos parámetros */
class Render {
  constructor(lienzo) {
    const gl = lienzo.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) throw new Error("sin webgl");
    this.gl = gl;
    this.lienzo = lienzo;
    const prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl, gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(prog, compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTOS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("programa");
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "posicion");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(["uCentro", "uEscala", "uDist", "uTiempo", "uBlanco", "uDisco", "uClaro", "uLila"]
      .map((n) => [n, gl.getUniformLocation(prog, n)]));
    this.prog = prog;
    gl.uniform3fv(this.u.uBlanco, [1, 0.98, 0.95]);
    this.colores();
    /* el selector de color (js/tema.js) cambia --c-lila*: se vuelven a leer */
    document.addEventListener("tema", () => this.colores());
  }

  colores() {
    const { gl, u } = this;
    gl.useProgram(this.prog);
    gl.uniform3fv(u.uDisco, aVec(leerToken("--c-disco") || "#ffd9b8"));
    gl.uniform3fv(u.uClaro, aVec(leerToken("--c-lila-claro") || "#d9ccff"));
    gl.uniform3fv(u.uLila, aVec(leerToken("--c-lila") || "#b49cff"));
  }

  tamano(ancho, alto) {
    this.lienzo.width = ancho;
    this.lienzo.height = alto;
    this.gl.viewport(0, 0, ancho, alto);
  }

  /* cx, cy en píxeles del lienzo con y hacia abajo; escala en píxeles */
  dibujar({ cx, cy, escala, dist, tiempo }) {
    const { gl, u } = this;
    gl.uniform2f(u.uCentro, cx, this.lienzo.height - cy);
    gl.uniform1f(u.uEscala, escala);
    gl.uniform1f(u.uDist, dist);
    gl.uniform1f(u.uTiempo, tiempo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* Proporción del lienzo respecto a la caja de .agujero (ver .agujero__lienzo en CSS):
   más ancho que la caja para que el disco no se corte por los lados. */
const LIENZO_ANCHO = 1.8;
/* ms por fotograma a partir de los cuales el WebGL se considera demasiado lento (~14 fps)
   incluso en el nivel de calidad más ligero: entonces se cambia al dibujo 2D */
const LIMITE_FOTOGRAMA = 70;
/* Ritmo mínimo aceptable en cada tope (ms entre fotogramas dibujados): por debajo se baja un nivel.
   A 60 fps se pide ~38 fps; a 30 fps, ~20 fps (margen para monitores de 75 o 144 Hz). */
const LIMITE_60 = 26;
const LIMITE_30 = 50;
const VENTANA = 40;   /* fotogramas que se miden antes de decidir */
const LIMITE_ATASCO = 250;   /* tres fotogramas así y se cambia al 2D sin esperar */
const LIENZO_ALTO = 1.2;

export class AgujeroWebGL {
  /* Devuelve null si el navegador no tiene WebGL o el shader no compila */
  static crear(elemento) {
    try { return new AgujeroWebGL(elemento); } catch { return null; }
  }

  constructor(elemento) {
    this.el = elemento;
    this.lienzo = elemento.querySelector(".agujero__lienzo");
    this.render = new Render(this.lienzo);
    document.addEventListener("tema", () => this.dibujar());   /* después de que Render lea los colores nuevos */
    this.tiempo = 0;
    this.velocidad = 1;
    this.objetivo = 1;
    this.visible = true;
    this.bucle = null;
    this.retirado = false;
    this.muestras = [];   /* duración de los primeros fotogramas, para saber si la GPU puede */
    this.ritmo = [];      /* después, ritmo continuo para bajar la calidad si hace falta */
    this.alIrLento = null;
    document.addEventListener("calidad", () => { this.W = 0; this.ritmo = []; this.medir(); });
    /* con la pestaña oculta no se dibuja nada; al volver, el hueco no cuenta como lentitud */
    document.addEventListener("visibilitychange", () => {
      this.ritmo = [];
      if (document.hidden && this.bucle) { cancelAnimationFrame(this.bucle); this.bucle = null; }
      else this.arrancar();
    });

    elemento.addEventListener("acelerar", (e) => { this.objetivo = e.detail; this.arrancar(); });
    document.addEventListener("movimiento", () => this.arrancar());
    new ResizeObserver(() => this.medir()).observe(elemento);
    new IntersectionObserver(([entrada]) => {
      this.visible = entrada.isIntersecting;
      this.arrancar();
    }).observe(elemento);
    this.medir();
  }

  medir() {
    if (this.retirado) return;
    const ancho = this.el.offsetWidth;
    if (!ancho) return;
    /* resolución interna limitada: cada rayo es caro y el disco ya es suave */
    const f = Math.min(window.devicePixelRatio || 1, 1.5, 900 / (ancho * LIENZO_ANCHO)) * calidad().resolucion;
    const W = Math.round(ancho * f);
    if (W === this.W) return;
    this.W = W;
    this.render.tamano(Math.round(W * LIENZO_ANCHO), Math.round(W * LIENZO_ALTO));
    this.dibujar();
    this.arrancar();
  }

  dibujar() {
    if (!this.W || this.retirado) return;
    this.render.dibujar({ cx: this.W * LIENZO_ANCHO / 2, cy: this.W * LIENZO_ALTO / 2, escala: this.W / 2, dist: 15, tiempo: this.tiempo });
  }

  /* Deja de dibujar para siempre (crearAgujero lo cambia por el dibujo 2D) */
  retirar() {
    this.retirado = true;
    if (this.bucle) cancelAnimationFrame(this.bucle);
    this.bucle = null;
  }

  /* Sin tarjeta gráfica, cada fotograma puede tardar casi un segundo y la página se
     queda bloqueada. Se miden los primeros fotogramas: si van lentos, se avisa. */
  medirRitmo(ms) {
    if (ms > 1000) return;   /* la pestaña estuvo oculta o el equipo se durmió */
    if (this.muestras === null) { this.medirContinuo(ms); return; }
    this.muestras.push(ms);
    /* muy lento (casi un segundo por fotograma): no se espera más, cada fotograma bloquea */
    const atascos = this.muestras.slice(3).filter((m) => m > LIMITE_ATASCO).length;   /* el arranque de la página no cuenta */
    if (atascos >= 3) { this.muyLento(); return; }
    if (this.muestras.length < 12) return;
    const tipicos = this.muestras.slice(4).sort((a, b) => a - b);   /* los dos primeros incluyen el arranque */
    const mediana = tipicos[Math.floor(tipicos.length / 2)];
    this.muestras = null;
    if (mediana > LIMITE_FOTOGRAMA) this.muyLento();
  }

  /* Muy lento: primero se salta al nivel más ligero (unas cinco veces menos trabajo)
     y se vuelve a medir el arranque; si ni así, al dibujo 2D. */
  muyLento() {
    if (bajarCalidad(NIVEL_MINIMO)) { this.muestras = []; return; }
    this.muestras = null;
    this.alIrLento?.();
  }

  /* Ritmo durante toda la visita: si la mediana de los últimos fotogramas va por debajo
     del mínimo de su tope, se baja un nivel. En el más ligero y aún muy lento, al 2D. */
  medirContinuo(ms) {
    this.ritmo.push(ms);
    if (this.ritmo.length < VENTANA) return;
    const orden = this.ritmo.sort((a, b) => a - b);
    const mediana = orden[orden.length >> 1];
    this.ritmo = [];
    const limite = calidad().fps >= 60 ? LIMITE_60 : LIMITE_30;
    if (mediana <= limite) return;
    if (!bajarCalidad() && mediana > LIMITE_FOTOGRAMA) this.alIrLento?.();
  }

  arrancar() {
    if (this.bucle || this.retirado) return;
    if (!movimientoActivo() || !this.visible || document.hidden) { this.dibujar(); return; }
    let anterior = performance.now();
    const paso = (t) => {
      if (this.retirado) return;
      /* con tope de 30 fps, uno de cada dos fotogramas del navegador se deja pasar */
      if (!tocaDibujar(t, anterior)) { this.bucle = requestAnimationFrame(paso); return; }
      this.medirRitmo(t - anterior);
      /* hasta 0,1 s por paso: a 30 fps o menos el disco sigue girando a su velocidad real */
      const dt = Math.min((t - anterior) / 1000, 0.1);
      anterior = t;
      this.velocidad += (this.objetivo - this.velocidad) * Math.min(1, dt * 3);
      this.tiempo += dt * this.velocidad;
      this.dibujar();
      if (movimientoActivo() && this.visible && !document.hidden) this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
  }
}

/*
 * Viaje a pantalla completa: un lienzo que cubre la escena y en el que la cámara
 * se acerca o se aleja del agujero. Así el agujero crece con su perspectiva real
 * (la luz se curva cada vez más) en lugar de estirar una imagen pixelada.
 */
export class ViajeWebGL {
  static crear(lienzo) {
    try { return new ViajeWebGL(lienzo); } catch { return null; }
  }

  constructor(lienzo) {
    this.lienzo = lienzo;
    this.render = new Render(lienzo);
  }

  preparar() {
    const r = this.lienzo.getBoundingClientRect();
    /* presupuesto de píxeles: ~0,6 megapíxeles como mucho, menos en equipos lentos */
    this.f = Math.min(window.devicePixelRatio || 1, Math.sqrt(600000 / Math.max(r.width * r.height, 1))) * calidad().resolucion;
    this.render.tamano(Math.round(r.width * this.f), Math.round(r.height * this.f));
    this.caja = r;
  }

  /*
   * Mueve la cámara de `desde` a `hasta` (distancias) en `duracion` ms.
   * centro: {x, y} en px de pantalla; escala: medio ancho de .agujero en px.
   * La distancia cambia de forma exponencial: el zoom se siente constante.
   */
  /* hacia (opcional): {centro, escala} a los que se desliza la cámara durante el recorrido,
     para que el agujero no salte de sitio al cambiar de vista */
  recorrido({ centro, escala, desde, hasta, duracion, tiempo = 0, giro = 6, curva = (t) => t, hacia = null }) {
    const { caja, f } = this;
    const x0 = (centro.x - caja.left) * f, y0 = (centro.y - caja.top) * f;
    const x1 = hacia ? (hacia.centro.x - caja.left) * f : x0, y1 = hacia ? (hacia.centro.y - caja.top) * f : y0;
    const e0 = escala * f, e1 = hacia ? hacia.escala * f : e0;
    return new Promise((listo) => {
      const inicio = performance.now();
      let anterior = inicio;
      let reloj = tiempo;
      const paso = (t) => {
        const p = Math.min((t - inicio) / duracion, 1);
        reloj += ((t - anterior) / 1000) * giro;
        anterior = t;
        const q = curva(p);
        const dist = desde * Math.pow(hasta / desde, q);
        const m = 1 - Math.pow(1 - p, 2);   /* el deslizamiento acaba antes que el zoom */
        this.render.dibujar({ cx: x0 + (x1 - x0) * m, cy: y0 + (y1 - y0) * m, escala: e0 + (e1 - e0) * m, dist, tiempo: reloj });
        if (p < 1) requestAnimationFrame(paso);
        else listo(reloj);
      };
      requestAnimationFrame(paso);
    });
  }
}
