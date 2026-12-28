import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const raiz = new URL('../juego/', import.meta.url);
const leer = (f) => readFileSync(new URL(f, raiz), 'utf8');
test('la copia sin conexión incluye todos los archivos del juego', () => {
  const lista = [...leer('sw.js').split('const ARCHIVOS')[1].split('];')[0].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
  const fuera = ['sw.js', '_headers', 'img/LICENCIA-KENNEY.txt'];
  const disco = readdirSync(raiz, { recursive: true }).filter((f) => /\.|_headers/.test(f) && !f.includes('.DS_Store') && !fuera.includes(f));
  assert.deepEqual(lista.sort(), disco.sort());
});
test('el manifiesto apunta a iconos que existen', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  for (const i of m.icons) {
    const b = readFileSync(new URL(i.src, raiz));
    assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes);
  }
  assert.ok(existsSync(new URL('_headers', raiz)));
});
