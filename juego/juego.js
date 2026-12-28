import * as L from './logica.js';
import * as FX from './efectos.js';
import * as S from './sonido.js';
const { W, H, MODOS } = L;
const FORMAS = ['corazon', 'estrella', 'gema', 'triangulo', 'circulo', 'cuadrado'];
const CIELOS = ['#1d2350', '#17294f', '#2b1f4f', '#3b1d47', '#40203a', '#1b3344', '#123a3a'];
const $ = (s) => document.querySelector(s);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Guardado: solo en este dispositivo ---
let datos = { modo: 'normal', sonido: true, musica: true };
try { datos = { ...datos, ...JSON.parse(localStorage.getItem('lluviaformas')) }; } catch { /* sin guardado */ }
if (!MODOS[datos.modo]) datos.modo = 'normal';
const records = () => (datos.records ??= {});
const guardar = () => { try { localStorage.setItem('lluviaformas', JSON.stringify(datos)); } catch { /* sin guardado */ } };

const nota = (...a) => { if (datos.sonido) S.nota(...a); };
const ESCALA = [262, 294, 349, 392, 440, 523, 587, 698];
const sonar = {
  gira: () => nota(523, 0, 0.06, 'sine', 0.06),
  posa: () => nota(131, 0, 0.12, 'sine', 0.16),
  quita: (n) => { const k = Math.min(n, 5); nota(ESCALA[k]); nota(ESCALA[k + 2], 0.07); },
  fila: () => [349, 440, 523, 698].forEach((f, i) => nota(f, i * 0.05, 0.25)),
  etapa: () => [349, 523, 440, 698].forEach((f, i) => nota(f, i * 0.12, 0.3)),
  viento: () => [698, 587, 523, 440, 349].forEach((f, i) => nota(f, i * 0.06, 0.3, 'sine')),
};

// --- Inicio ---
function mostrarInicio() {
  E = null; clearInterval(reloj);
  $('#final').close();
  document.body.style.background = '';
  $('#juego').hidden = true; $('#inicio').hidden = false;
  $('#modos').replaceChildren(...Object.entries(MODOS).map(([clave, m]) => {
    const b = document.createElement('button');
    b.textContent = m.nombre; b.setAttribute('aria-pressed', clave === datos.modo);
    b.onclick = () => { datos.modo = clave; guardar(); mostrarInicio(); $('#modos [aria-pressed=true]').focus(); };
    return b;
  }));
  $('#detalle').textContent = MODOS[datos.modo].detalle;
  const r = records()[datos.modo];
  $('#record').textContent = r ? `Tu récord: ${r} puntos` : '';
}

// --- Partida ---
let E = null, reloj = 0;
const els = new Map(); // id de casilla -> elemento
const tab = $('#tablero');
$('#casillas').replaceChildren(...Array.from({ length: W * H }, () => document.createElement('i')));

function empezar() {
  clearInterval(reloj);
  const modo = datos.modo;
  E = { modo, t: L.tablero(), p: null, sig: L.nueva(modo, 1), puntos: 0, quitadas: 0, etapa: 1, vientos: MODOS[modo].vientos, pausa: false, ocupado: false, cae: 0, quieta: 0, antes: performance.now() };
  els.clear(); $('#piezas').replaceChildren();
  $('#inicio').hidden = true; $('#juego').hidden = false;
  $('#aviso').textContent = 'Junta 4 iguales o llena una fila.';
  document.activeElement?.blur(); // que el espacio no vuelva a pulsar «Jugar»
  cielo(); sacar(E);
  reloj = setInterval(latido, 25);
}
const cielo = () => { document.body.style.background = CIELOS[(E.etapa - 1) % CIELOS.length]; };
const imagen = (c) => { const m = new Image(); m.src = `img/${c.tipo === L.ROCA ? 'roca1' : FORMAS[c.tipo]}.png`; m.alt = ''; m.draggable = false; return m; };
function crear(c, clase) {
  const el = document.createElement('div'), d = document.createElement('div');
  el.className = `pieza ${clase}`; d.append(imagen(c)); el.append(d); $('#piezas').append(el);
  return el;
}
function poner(el, x, y, t) { el.style.setProperty('--t', `${t}s`); el.style.setProperty('--c', x); el.style.setProperty('--f', y); }

function pintarViva(e, t = 0.07) {
  for (const { x, y, celda: c } of L.casillas(e.p)) poner(els.get(c.id), x, y, t);
  L.casillas(L.fondo(e.t, e.p)).forEach(({ x, y }, k) => poner(e.sombras[k], x, y, 0));
}
function pintarMarcador() {
  $('#titulo').textContent = `Etapa ${E.etapa}`;
  $('#puntos').textContent = E.puntos; $('#vientos').textContent = E.vientos;
  $('#falta').textContent = L.POR_ETAPA - (E.quitadas % L.POR_ETAPA); $('#proxima').textContent = E.etapa + 1;
  const c = E.sig.celdas, xs = c.map((q) => q.x), ys = c.map((q) => q.y);
  const ox = 27 - (Math.min(...xs) + Math.max(...xs) + 1) * 8, oy = 16 - (Math.min(...ys) + Math.max(...ys) + 1) * 8;
  $('#siguiente').replaceChildren(...c.map((q) => { const m = imagen(q.celda); m.style.left = `${ox + q.x * 16}px`; m.style.top = `${oy + q.y * 16}px`; return m; }));
}
async function sacar(e) {
  e.ocupado = true;
  let p = e.sig;
  if (!L.cabe(e.t, p)) {
    if (!e.vientos) return terminar(e);
    e.vientos--; $('#aviso').textContent = '¡El viento despeja el cielo!'; sonar.viento();
    quitar(L.viento(e.t)); recolocar(e, 0.5); pintarMarcador();
    await espera(650);
    if (E !== e) return;
  }
  e.p = p; e.sig = L.nueva(e.modo, e.etapa);
  for (const { x, y, celda: c } of L.casillas(p)) { const el = crear(c, 'viva nace'); els.set(c.id, el); poner(el, x, y, 0); }
  e.sombras = p.celdas.map((q) => crear(q.celda, 'sombra'));
  pintarViva(e, 0); pintarMarcador();
  e.cae = e.quieta = 0; e.ocupado = false;
}
const recolocar = (e, t) => e.t.forEach((c, i) => c && poner(els.get(c.id), i % W, Math.floor(i / W), t));
function centro(i) {
  const r = tab.getBoundingClientRect(), k = r.width / W;
  return { x: r.left + (i % W + 0.5) * k, y: r.top + (Math.floor(i / W) + 0.5) * k, k, r };
}
function quitar(lista) {
  for (const { i, celda: c } of lista) {
    const el = els.get(c.id), { x, y } = centro(i);
    FX.chispas(x, y, c.tipo < 0 ? '#cfd6e6' : FX.color(c.tipo), lista.length > 14 ? 3 : 6);
    el.classList.add('fuera'); els.delete(c.id); setTimeout(() => el.remove(), 240);
  }
}
async function posar(e) {
  e.ocupado = true; sonar.posa();
  L.posar(e.t, e.p);
  for (const { celda: c } of e.p.celdas) els.get(c.id).classList.remove('viva', 'nace');
  e.sombras.forEach((s) => s.remove()); e.p = null;
  let cadena = 0;
  for (let r; (r = L.resolver(e.t));) {
    cadena++;
    const n = L.puntos(r, cadena); e.puntos += n; e.quitadas += r.quitadas.length;
    if (r.filas.length) sonar.fila(); else sonar.quita(cadena);
    for (const y of r.filas) { const { y: py, r: caja, k } = centro(y * W); FX.linea(caja.left, py, caja.right, py, '#ffd166', k * 0.5); }
    quitar(r.quitadas); flotar(r.quitadas, n);
    if (cadena > 1) $('#aviso').textContent = `¡Cadena de ${cadena}!`;
    else $('#aviso').textContent = r.filas.length ? '¡Fila completa!' : '';
    pintarMarcador(); await espera(230);
    if (E !== e) return;
    recolocar(e, 0.22); await espera(240);
    if (E !== e) return;
  }
  const etapa = L.etapaDe(e.quitadas);
  if (etapa > e.etapa) {
    e.etapa = etapa; cielo(); sonar.etapa();
    $('#aviso').textContent = `¡Etapa ${etapa}!`;
    const { r } = centro(0);
    for (let i = 0; i < 3; i++) FX.fuego(r.left + r.width * (0.2 + i * 0.3), r.top + r.height * (0.2 + Math.random() * 0.3), FX.color((etapa + i) % 6), i * 0.15);
  }
  sacar(e);
}
function flotar(lista, n) {
  const media = (f) => lista.reduce((s, q) => s + f(q.i), 0) / lista.length, s = document.createElement('span');
  s.className = 'flota'; s.textContent = `+${n}`;
  s.style.left = `${Math.min(82, Math.max(18, (media((i) => i % W) + 0.5) / W * 100))}%`;
  s.style.top = `${Math.max(16, (media((i) => Math.floor(i / W)) + 0.5) / H * 100)}%`;
  tab.append(s); setTimeout(() => s.remove(), 900);
}

const activa = () => E && E.p && !E.ocupado && !E.pausa;
function latido() {
  if (!E) return;
  const ahora = performance.now(), dt = Math.min(ahora - E.antes, 100); E.antes = ahora;
  if (!activa()) return;
  const abajo = L.mover(E.t, E.p, 0, 1);
  if (!abajo) { // apoyada: hay medio segundo para recolocarla
    E.quieta += dt; E.cae = 0;
    if (E.quieta >= 500) posar(E);
    return;
  }
  E.cae += dt;
  if (E.cae < L.ritmo(E.modo, E.etapa)) return;
  E.cae = 0; E.p = abajo; pintarViva(E);
}
const hacer = {
  lado(d) { const q = L.mover(E.t, E.p, d, 0); if (q) { E.p = q; pintarViva(E); } return !!q; },
  izquierda() { hacer.lado(-1); },
  derecha() { hacer.lado(1); },
  gira() { const q = L.girar(E.t, E.p); if (q) { E.p = q; sonar.gira(); pintarViva(E); } },
  baja() { const q = L.mover(E.t, E.p, 0, 1); if (q) { E.p = q; E.cae = 0; pintarViva(E); } },
  suelta() { E.p = L.fondo(E.t, E.p); pintarViva(E, 0.09); posar(E); },
};

// --- Cuadros: pausa y final ---
function cuadro(titulo, texto, ...botones) {
  const d = $('#final');
  d.querySelector('h2').textContent = titulo; d.querySelector('p').textContent = texto;
  d.querySelector('.botones').replaceChildren(...botones.map(([t, f]) => {
    const b = document.createElement('button'); b.textContent = t;
    b.onclick = () => { d.close(); FX.llevarA(document.body); f(); }; return b;
  }));
  if (!d.open) d.showModal();
}
function pausar() {
  if (!E || E.pausa || E.fin) return;
  E.pausa = true;
  cuadro('Pausa', 'La lluvia te espera.', ['Seguir', seguir], ['Empezar de nuevo', empezar], ['Salir', mostrarInicio]);
}
function seguir() { if (E) { E.pausa = false; E.antes = performance.now(); document.activeElement?.blur(); } }
function terminar(e) {
  e.fin = true; clearInterval(reloj);
  const antes = records()[e.modo] ?? 0, mejor = e.puntos > antes;
  if (mejor) { records()[e.modo] = e.puntos; guardar(); }
  cuadro(mejor ? '¡Nuevo récord!' : '¡Buena partida!', `${e.puntos} puntos y llegaste a la etapa ${e.etapa}.${mejor ? '' : ` Tu récord: ${antes}.`}`,
    ['Otra vez', empezar], ['Salir', mostrarInicio]);
  if (mejor) { FX.llevarA($('#final')); FX.confeti(); sonar.etapa(); }
}
$('#final').addEventListener('cancel', (ev) => ev.preventDefault());

// --- Mandos ---
addEventListener('keydown', (ev) => {
  if (!E || $('#final').open) return;
  if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Escape') { ev.preventDefault(); pausar(); return; }
  const f = { ArrowLeft: 'izquierda', ArrowRight: 'derecha', ArrowDown: 'baja', ArrowUp: 'gira', ' ': 'suelta' }[ev.key];
  // Con un botón enfocado, el espacio pulsa ese botón
  if (!f || (ev.key === ' ' && ev.target.closest?.('button'))) return;
  ev.preventDefault();
  if (activa() && !(ev.repeat && (f === 'suelta' || f === 'gira'))) hacer[f]();
});
for (const b of document.querySelectorAll('#mandos button')) {
  const f = b.dataset.hace, repite = f === 'izquierda' || f === 'derecha';
  let r = 0;
  const parar = () => { clearTimeout(r); r = 0; };
  const pulsar = (ms) => { if (activa()) hacer[f](); if (repite) r = setTimeout(pulsar, ms, 90); };
  b.addEventListener('pointerdown', () => { parar(); pulsar(280); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, parar);
  b.addEventListener('click', (ev) => { if (ev.detail === 0 && activa()) hacer[f](); }); // teclado o lector de pantalla
  b.addEventListener('contextmenu', (ev) => ev.preventDefault());
}
let toque = null;
tab.addEventListener('pointerdown', (ev) => {
  if (!activa() || !ev.isPrimary) return;
  tab.setPointerCapture(ev.pointerId);
  toque = { p: E.p.celdas[0].celda.id, x: ev.clientX, y: ev.clientY, y0: ev.clientY, t: performance.now(), movio: false };
});
tab.addEventListener('pointermove', (ev) => {
  if (!toque || !ev.isPrimary || !activa()) return;
  if (E.p.celdas[0].celda.id !== toque.p) { toque = null; return; } // el gesto era para la pieza anterior
  const k = tab.clientWidth / W, paso = k * 0.8;
  for (let dx; Math.abs(dx = ev.clientX - toque.x) >= paso;) { hacer.lado(Math.sign(dx)); toque.x += Math.sign(dx) * paso; toque.y = ev.clientY; toque.movio = true; }
  // Hacia abajo despacio baja casilla a casilla; el gesto rápido se decide al soltar
  if (performance.now() - toque.t > 220) while (ev.clientY - toque.y >= k) { hacer.baja(); toque.y += k; toque.movio = true; }
});
tab.addEventListener('pointerup', (ev) => {
  const g = toque; toque = null;
  if (!g || !ev.isPrimary || !activa() || E.p.celdas[0].celda.id !== g.p || g.movio) return;
  const k = tab.clientWidth / W, dy = ev.clientY - g.y0;
  if (dy > k && performance.now() - g.t < 350) hacer.suelta();
  else if (Math.abs(dy) < k * 0.5) hacer.gira();
});
tab.addEventListener('pointercancel', () => { toque = null; });

function interruptor(boton, clave, nombre, alCambiar) {
  const pintar = () => { boton.setAttribute('aria-pressed', datos[clave]); boton.title = `${nombre}: ${datos[clave] ? 'sí' : 'no'}`; };
  boton.onclick = () => { datos[clave] = !datos[clave]; guardar(); pintar(); alCambiar?.(); boton.blur(); };
  pintar();
}
interruptor($('#sonido'), 'sonido', 'Efectos de sonido');
interruptor($('#musica'), 'musica', 'Música', () => S.musica(datos.musica));
$('#jugar').onclick = empezar;
$('#pausa').onclick = $('#volver').onclick = pausar;
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
addEventListener('click', () => { if (datos.musica && !S.estado().sonando) S.musica(true); });
mostrarInicio();

// Jugar sin conexión. El navegador solo lo permite con HTTPS (o en localhost).
navigator.serviceWorker?.register('sw.js').catch(() => {});
