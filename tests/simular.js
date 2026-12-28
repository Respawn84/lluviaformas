// Jugador imperfecto para medir la dificultad: cuanto más rápido cae la pieza, menos
// opciones llega a mirar. `pensar` son los ms que tarda en valorar cada una.
// Uso: node tests/simular.js [partidas]
import * as L from '../juego/logica.js';
export const azarFijo = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const { W, H } = L;
function valor(t) {
  let v = 0;
  for (let c = 1, r; (r = L.resolver(t)); c++) v += L.puntos(r, c) / 12;
  for (let x = 0; x < W; x++) {
    let alto = 0;
    for (let y = 0; y < H; y++) if (t[y * W + x]) alto ||= H - y; else if (alto) v -= 5;
    v -= alto * alto * 0.35;
  }
  return v;
}
export function partida(modo, rnd, pensar = 250, tope = 1500) {
  let t = L.tablero(), quitadas = 0, vientos = L.MODOS[modo].vientos, seg = 0, n = 0;
  for (; n < tope; n++) {
    const etapa = L.etapaDe(quitadas), p = L.nueva(modo, etapa, rnd), ms = L.ritmo(modo, etapa);
    if (!L.cabe(t, p)) { if (!vientos--) break; L.viento(t); }
    const opciones = [];
    for (let g = 0, q = p; g < 4 && q; g++, q = L.girar(t, q)) for (const lado of [-1, 1]) for (let m = q; m; m = L.mover(t, m, lado, 0)) opciones.push(m);
    const alturaLibre = L.fondo(t, p).y - p.y + 1;
    const mira = Math.max(1, Math.min(14, Math.floor(alturaLibre * ms / pensar)));
    let mejor = null, nota = -Infinity;
    for (let k = 0; k < mira; k++) {
      const o = L.fondo(t, opciones[Math.floor(rnd() * opciones.length)]), c = t.slice();
      L.posar(c, o); const v = valor(c);
      if (v > nota) { nota = v; mejor = o; }
    }
    L.posar(t, mejor); seg += Math.min(alturaLibre * ms, 600 + mira * pensar) / 1000;
    for (let r; (r = L.resolver(t));) { quitadas += r.quitadas.length; seg += 0.45; }
  }
  return { etapa: L.etapaDe(quitadas), piezas: n, min: seg / 60 };
}
if (process.argv[1]?.endsWith('simular.js')) {
  const n = +process.argv[2] || 60;
  for (const modo of Object.keys(L.MODOS)) for (const pensar of [150, 250, 450]) {
    const r = Array.from({ length: n }, (_, s) => partida(modo, azarFijo(s + 1), pensar));
    const q = (k, f) => r.map((x) => x[k]).sort((a, b) => a - b)[Math.floor(n * f)];
    console.log(modo.padEnd(10), `pensar ${pensar}`, `etapa ${q('etapa', .1)}/${q('etapa', .5)}/${q('etapa', .9)}`, `min ${q('min', .1).toFixed(1)}/${q('min', .5).toFixed(1)}/${q('min', .9).toFixed(1)}`, `piezas ${q('piezas', .5)}`);
  }
}
