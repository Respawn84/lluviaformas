// Reglas de Lluviaformas, sin pantalla: se pueden probar y simular aparte.
export const W = 7, H = 11, ROCA = -2, JUNTAS = 4;
let sig = 1;
export const celda = (tipo) => ({ id: sig++, tipo });

// Cada figura es una lista de casillas [x, y] alrededor de la que gira.
export const FIGURAS = {
  duo: [[0, 0], [0, -1]],
  fila: [[-1, 0], [0, 0], [1, 0]],
  esquina: [[0, 0], [1, 0], [0, -1]],
  diagonal: [[0, 0], [1, -1]],
  salto: [[-1, 0], [1, 0]],
};
// raras y rocas: etapa en la que empiezan a salir
export const MODOS = {
  tranquilo: { nombre: 'Tranquilo', detalle: 'Cae despacio y el viento te ayuda 3 veces.', tipos: 4, ms: 1100, freno: 0.95, minimo: 550, vientos: 3, raras: 6, rocas: Infinity },
  normal: { nombre: 'Normal', detalle: 'Acelera poco a poco y el viento te ayuda una vez.', tipos: 5, ms: 850, freno: 0.9, minimo: 230, vientos: 1, raras: 3, rocas: 5 },
  reto: { nombre: 'Reto', detalle: 'Rápido, con rocas y sin ayuda del viento.', tipos: 6, ms: 650, freno: 0.87, minimo: 130, vientos: 0, raras: 2, rocas: 3 },
};
export const POR_ETAPA = 40; // casillas que hay que quitar para pasar de etapa
export const etapaDe = (quitadas) => 1 + Math.floor(quitadas / POR_ETAPA);
export const ritmo = (modo, etapa) => Math.max(MODOS[modo].minimo, MODOS[modo].ms * MODOS[modo].freno ** (etapa - 1));

export const tablero = () => Array(W * H).fill(null);
export function nueva(modo, etapa, rnd = Math.random) {
  const m = MODOS[modo], uno = (l) => l[Math.floor(rnd() * l.length)];
  const comunes = ['duo', 'fila', 'esquina'];
  const figura = etapa >= m.raras && rnd() < 0.2 ? uno(['diagonal', 'salto']) : uno(comunes);
  const a = Math.floor(rnd() * m.tipos), b = Math.floor(rnd() * m.tipos); // como mucho, dos formas distintas
  const celdas = FIGURAS[figura].map(([x, y]) => ({ x, y, celda: celda(rnd() < 0.5 ? a : b) }));
  if (etapa >= m.rocas && rnd() < 0.12) uno(celdas).celda.tipo = ROCA;
  return { figura, x: 3, y: 1, celdas };
}
export const casillas = (p) => p.celdas.map((q) => ({ x: p.x + q.x, y: p.y + q.y, celda: q.celda }));
export const cabe = (t, p) => casillas(p).every(({ x, y }) => x >= 0 && x < W && y >= 0 && y < H && !t[y * W + x]);

export function mover(t, p, dx, dy) {
  const q = { ...p, x: p.x + dx, y: p.y + dy };
  return cabe(t, q) ? q : null;
}
// Junto a una pared o a otra pieza, se aparta un poco para poder girar.
export function girar(t, p) {
  const g = { ...p, celdas: p.celdas.map((q) => ({ ...q, x: -q.y || 0, y: q.x })) };
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const q = mover(t, g, dx, dy);
    if (q) return q;
  }
  return null;
}
export function fondo(t, p) {
  for (let q; (q = mover(t, p, 0, 1));) p = q;
  return p;
}
export function posar(t, p) { for (const { x, y, celda: c } of casillas(p)) t[y * W + x] = c; }

const vecinas = (i) => {
  const x = i % W;
  return [x > 0 && i - 1, x < W - 1 && i + 1, i >= W && i - W, i < W * (H - 1) && i + W].filter((k) => k !== false);
};
// Quita filas llenas y grupos de 4 o más iguales; las rocas que los tocan se rompen.
// Devuelve null si no hay nada que quitar.
export function resolver(t) {
  const quita = new Set(), filas = [], vistas = new Set();
  let grupos = 0;
  for (let i = 0; i < t.length; i++) {
    if (!t[i] || t[i].tipo < 0 || vistas.has(i)) continue;
    const grupo = [i]; vistas.add(i);
    for (const k of grupo) for (const v of vecinas(k)) if (!vistas.has(v) && t[v]?.tipo === t[i].tipo) { vistas.add(v); grupo.push(v); }
    if (grupo.length < JUNTAS) continue;
    grupos++;
    for (const k of grupo) { quita.add(k); for (const v of vecinas(k)) if (t[v]?.tipo === ROCA) quita.add(v); }
  }
  for (let y = 0; y < H; y++) {
    const fila = Array.from({ length: W }, (_, x) => y * W + x);
    if (fila.every((i) => t[i])) { filas.push(y); fila.forEach((i) => quita.add(i)); }
  }
  if (!quita.size) return null;
  const quitadas = [...quita].map((i) => ({ i, celda: t[i] }));
  for (const i of quita) t[i] = null;
  bajar(t, quita);
  return { quitadas, filas, grupos };
}
// Cada casilla baja tantos puestos como casillas se quitaron debajo de ella.
// Los huecos que ya había se quedan: por eso importa dónde se posa cada pieza.
function bajar(t, quita) {
  for (let x = 0; x < W; x++) {
    let n = 0;
    for (let y = H - 1; y >= 0; y--) {
      const i = y * W + x;
      if (quita.has(i)) n++;
      else if (n && t[i]) { t[i + n * W] = t[i]; t[i] = null; }
    }
  }
}
export const puntos = (r, cadena) => (r.quitadas.length * 10 + r.filas.length * 50) * cadena;
// El viento se lleva las 6 filas de abajo.
export function viento(t) {
  const quita = new Set();
  for (let i = W * (H - 6); i < t.length; i++) quita.add(i);
  const quitadas = [...quita].filter((i) => t[i]).map((i) => ({ i, celda: t[i] }));
  for (const i of quita) t[i] = null;
  bajar(t, quita);
  return quitadas;
}
