import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../juego/logica.js';
import { azarFijo, partida } from './simular.js';
const { W, H } = L;
// Dibujo de las filas de abajo: letra = forma, # = roca, . = vacío
const de = (...filas) => {
  const t = L.tablero();
  filas.forEach((f, k) => [...f].forEach((c, x) => { if (c !== '.') t[(H - filas.length + k) * W + x] = L.celda(c === '#' ? L.ROCA : c.charCodeAt(0) - 97); }));
  return t;
};
const ver = (t, n) => Array.from({ length: n }, (_, k) => t.slice((H - n + k) * W, (H - n + k + 1) * W).map((c) => (!c ? '.' : c.tipo < 0 ? '#' : String.fromCharCode(97 + c.tipo))).join(''));

test('cuatro iguales juntas se quitan y tres no', () => {
  assert.equal(L.resolver(de('aaa.b..')), null);
  const t = de('aa.....', 'aab....');
  assert.equal(L.resolver(t).quitadas.length, 4);
  assert.deepEqual(ver(t, 1), ['..b....']);
});
test('una fila llena se quita y lo de encima baja sin rellenar huecos', () => {
  const t = de('c......', 'b.b....', 'abcabca');
  assert.deepEqual(L.resolver(t).filas, [H - 1]);
  assert.deepEqual(ver(t, 3), ['.......', 'c......', 'b.b....']);
});
test('los huecos se quedan y no hay grupos al dar la vuelta al borde', () => {
  const t = de('b......', '.......', 'aaaa...');
  L.resolver(t); assert.deepEqual(ver(t, 3), ['.......', 'b......', '.......']);
  assert.equal(L.resolver(de('.....aa', 'aa.....')), null);
});
test('una roca junto a un grupo se rompe; suelta, no', () => {
  assert.equal(L.resolver(de('aaaa#.#')).quitadas.length, 5);
  assert.equal(L.resolver(de('####...')), null);
});
test('una caída puede encadenar otro grupo', () => {
  const t = de('b......', 'a......', 'a......', 'a......', 'abbb...');
  assert.ok(L.resolver(t)); assert.equal(L.resolver(t).quitadas.length, 4); assert.equal(L.resolver(t), null);
});
test('girar cuatro veces en el centro vuelve al principio, y en la pared cabe', () => {
  for (const f of Object.keys(L.FIGURAS)) {
    const t = L.tablero(), p = { figura: f, x: 3, y: 5, celdas: L.FIGURAS[f].map(([x, y]) => ({ x, y, celda: L.celda(0) })) };
    let q = p; for (let k = 0; k < 4; k++) q = L.girar(t, q);
    assert.deepEqual(L.casillas(q), L.casillas(p));
    for (const lado of [-1, 1]) {
      let r = p; for (let m; (m = L.mover(t, r, lado, 0));) r = m;
      for (let k = 0; k < 4; k++) { r = L.girar(t, r); assert.ok(r && L.cabe(t, r)); }
    }
  }
});
test('toda pieza nueva cabe en un tablero vacío', () => {
  for (const m of Object.keys(L.MODOS)) for (let s = 0; s < 300; s++) assert.ok(L.cabe(L.tablero(), L.nueva(m, 1 + s % 12, azarFijo(s))));
});
test('el viento deja solo lo de arriba, ya abajo', () => {
  const t = L.tablero(); t[4 * W] = L.celda(1); t[10 * W] = L.celda(2);
  assert.equal(L.viento(t).length, 1); assert.deepEqual(ver(t, 1), ['b......']);
});
test('la velocidad sube sin pasar del límite de cada modo', () => {
  for (const [k, m] of Object.entries(L.MODOS)) for (let e = 1; e < 60; e++) {
    assert.ok(L.ritmo(k, e + 1) <= L.ritmo(k, e)); assert.ok(L.ritmo(k, e) >= m.minimo);
  }
});
test('los tres modos van de más fácil a más difícil', () => {
  const mediana = (m) => Array.from({ length: 15 }, (_, s) => partida(m, azarFijo(s + 1), 250).etapa).sort((a, b) => a - b)[7];
  const [t, n, r] = ['tranquilo', 'normal', 'reto'].map(mediana);
  assert.ok(t >= n && n > r && r >= 2, `${t} ${n} ${r}`);
});
