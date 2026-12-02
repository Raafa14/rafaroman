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

import { movimientoActivo } from "./movimiento.js";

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
uniform vec2 uRes;
uniform float uTiempo;
uniform vec3 uBlanco;
uniform vec3 uDisco;
uniform vec3 uClaro;
uniform vec3 uLila;

const float DIST = 15.0;      // distancia de la cámara
const float ELEV = 0.12;      // rad sobre el plano del disco: lo vemos casi de canto
const float ZOOM = 0.80;      // con esto la sombra mide el 22 % del lienzo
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
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  float c = cos(GIRO), s = sin(GIRO);
  uv = mat2(c, s, -s, c) * uv;

  vec3 cam = vec3(0.0, DIST * sin(ELEV), DIST * cos(ELEV));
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
    float dt = clamp(0.07 * (r - 0.6), 0.015, 0.7);
    vec3 antes = pos;
    vel += -1.5 * h2 * pos / pow(r, 5.0) * dt;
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
        float intensidad = pow(RIN / rd, 2.0) * smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.65, 1.0, x));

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
    if (r > DIST * 1.4 && dot(pos, vel) > 0.0) break;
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

export class AgujeroWebGL {
  /* Devuelve null si el navegador no tiene WebGL o el shader no compila */
  static crear(elemento) {
    try { return new AgujeroWebGL(elemento); } catch { return null; }
  }

  constructor(elemento) {
    this.el = elemento;
    this.lienzo = elemento.querySelector(".agujero__lienzo");
    const gl = this.lienzo.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) throw new Error("sin webgl");
    this.gl = gl;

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

    this.u = Object.fromEntries(["uRes", "uTiempo", "uBlanco", "uDisco", "uClaro", "uLila"].map((n) => [n, gl.getUniformLocation(prog, n)]));
    gl.uniform3fv(this.u.uBlanco, [1, 0.98, 0.95]);
    gl.uniform3fv(this.u.uDisco, aVec(leerToken("--c-disco") || "#ffd9b8"));
    gl.uniform3fv(this.u.uClaro, aVec(leerToken("--c-lila-claro") || "#d9ccff"));
    gl.uniform3fv(this.u.uLila, aVec(leerToken("--c-lila") || "#b49cff"));

    this.tiempo = 0;
    this.velocidad = 1;
    this.objetivo = 1;
    this.visible = true;
    this.bucle = null;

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
    const ancho = this.el.offsetWidth;
    if (!ancho) return;
    /* resolución interna limitada: el rayo es caro y el disco ya es suave */
    const W = Math.min(Math.round(ancho * Math.min(window.devicePixelRatio || 1, 1.5)), 760);
    if (W === this.W) return;
    this.W = W;
    this.lienzo.width = this.lienzo.height = W;
    this.gl.viewport(0, 0, W, W);
    this.gl.uniform2f(this.u.uRes, W, W);
    this.dibujar();
    this.arrancar();
  }

  dibujar() {
    if (!this.W) return;
    const { gl } = this;
    gl.uniform1f(this.u.uTiempo, this.tiempo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  arrancar() {
    if (this.bucle) return;
    if (!movimientoActivo() || !this.visible) { this.dibujar(); return; }
    let anterior = performance.now();
    const paso = (t) => {
      const dt = Math.min((t - anterior) / 1000, 0.05);
      anterior = t;
      this.velocidad += (this.objetivo - this.velocidad) * Math.min(1, dt * 3);
      this.tiempo += dt * this.velocidad;
      this.dibujar();
      if (movimientoActivo() && this.visible) this.bucle = requestAnimationFrame(paso);
      else this.bucle = null;
    };
    this.bucle = requestAnimationFrame(paso);
  }
}
