// Partículas y luces sobre un lienzo que cubre la pantalla.
const COLORES = ['#ff9de2', '#ffd166', '#4cc9f0', '#7ed957', '#ff9f43', '#ff5d73'];
export const color = (tipo) => COLORES[tipo] ?? '#ffffff';
const calma = matchMedia('(prefers-reduced-motion: reduce)');
const lienzo = document.createElement('canvas');
lienzo.id = 'efectos'; lienzo.setAttribute('aria-hidden', 'true');
document.body.append(lienzo);
const g = lienzo.getContext('2d');
const MAX = 450;
let cosas = [], cuadro = 0, antes = 0;

function medir() {
  const d = Math.min(devicePixelRatio || 1, 2);
  lienzo.width = innerWidth * d; lienzo.height = innerHeight * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', medir); medir();

function agregar(c) {
  if (calma.matches || cosas.length >= MAX) return;
  cosas.push({ edad: 0, ...c });
  if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(pintar); }
}
function pintar(ahora) {
  const dt = Math.min((ahora - antes) / 1000, 0.05); antes = ahora;
  g.clearRect(0, 0, innerWidth, innerHeight);
  cosas = cosas.filter((c) => (c.edad += dt) < c.vida);
  for (const c of cosas) {
    if (c.edad < 0) continue; // todavía no le toca salir
    const p = c.edad / c.vida;
    g.save(); g.globalAlpha = 1 - p * p; g.fillStyle = g.strokeStyle = c.color;
    if (c.clase === 'aro') {
      g.lineWidth = 7 * (1 - p); g.beginPath(); g.arc(c.x, c.y, c.radio * Math.sqrt(p), 0, 7); g.stroke();
    } else if (c.clase === 'linea') {
      g.lineWidth = c.grosor * (1 - p); g.lineCap = 'round';
      g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x2, c.y2); g.stroke();
    } else {
      c.vy += c.peso * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.giro += c.vg * dt;
      g.translate(c.x, c.y); g.rotate(c.giro);
      const r = c.r * (c.clase === 'papel' ? 1 : 1 - p * 0.7);
      if (c.clase === 'papel') g.fillRect(-r, -r / 2, r * 2, r * Math.abs(Math.cos(c.edad * 7)));
      else { // destello de cuatro puntas
        g.beginPath();
        for (let k = 0; k < 8; k++) { const l = k % 2 ? r * 0.35 : r; g.lineTo(Math.cos(k * Math.PI / 4) * l, Math.sin(k * Math.PI / 4) * l); }
        g.fill();
      }
    }
    g.restore();
  }
  cuadro = cosas.length ? requestAnimationFrame(pintar) : 0;
}

export function chispas(x, y, tono, n = 6, fuerza = 150, retraso = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, v = fuerza * (0.4 + Math.random() * 0.8);
    agregar({ clase: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, peso: 260, giro: a, vg: 5, r: 5 + Math.random() * 6, color: tono, vida: 0.45 + Math.random() * 0.35, edad: -retraso });
  }
}
export const aro = (x, y, radio, tono, retraso = 0) => agregar({ clase: 'aro', x, y, radio, color: tono, vida: 0.5, edad: -retraso });
export const linea = (x, y, x2, y2, tono, grosor = 14) => agregar({ clase: 'linea', x, y, x2, y2, color: tono, grosor, vida: 0.4 });
export function fuego(x, y, tono, retraso = 0) {
  aro(x, y, 90, tono, retraso); chispas(x, y, tono, 22, 260, retraso);
}
export function confeti() {
  for (let i = 0; i < 110; i++) agregar({
    clase: 'papel', x: Math.random() * innerWidth, y: -20, vx: (Math.random() - 0.5) * 90, vy: 60 + Math.random() * 130, peso: 60,
    giro: Math.random() * 7, vg: (Math.random() - 0.5) * 8, r: 4 + Math.random() * 5, color: COLORES[i % 6], vida: 3.5, edad: -Math.random() * 1.6,
  });
}
// El cuadro final está por encima de todo: el lienzo se muda dentro de él.
export const llevarA = (sitio) => sitio.append(lienzo);
export const activas = () => cosas.length;
