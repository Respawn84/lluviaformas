// Efectos y música generados al momento: no hay archivos de audio.
let ctx, musicaVol, encendida = false, reloj = 0, paso = 0, proximo = 0, grado = 4;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function contexto() {
  if (!ctx) {
    ctx = new AudioContext();
    musicaVol = ctx.createGain(); musicaVol.gain.value = 0.5; musicaVol.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tocar(frec, t, dura, vol, onda, salida, ataque = 0.005) {
  const o = ctx.createOscillator(), v = ctx.createGain();
  o.type = onda; o.frequency.value = frec;
  v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + ataque);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(v).connect(salida); o.start(t); o.stop(t + dura + 0.02);
}
export function nota(frec, retraso = 0, dura = 0.16, onda = 'triangle', vol = 0.14) {
  try { const c = contexto(); tocar(frec, c.currentTime + retraso, dura, vol, onda, c.destination); } catch { /* sin audio */ }
}

// --- Música: la melodía se improvisa paseando por una escala pentatónica,
// sobre cuatro acordes tranquilos. Nunca suena dos veces igual. ---
const ESCALA = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86];
const ACORDES = [[53, 60, 69], [50, 57, 65], [46, 53, 62], [48, 55, 64]];
const CORCHEA = 0.27;
function componer(t) {
  const compas = Math.floor(paso / 8), pulso = paso % 8, acorde = ACORDES[compas % 4];
  if (pulso === 0) for (const n of acorde) tocar(hz(n), t, CORCHEA * 8, 0.05, 'sine', musicaVol, 0.4);
  if (pulso % 4 === 2) tocar(hz(acorde[1] + 12), t, 0.5, 0.035, 'triangle', musicaVol);
  const respira = compas % 4 === 3 && pulso > 3; // un silencio al cerrar cada frase
  if (!respira && Math.random() < (pulso % 2 ? 0.35 : 0.75)) {
    grado = Math.max(0, Math.min(ESCALA.length - 1, grado + Math.floor(Math.random() * 5) - 2));
    tocar(hz(ESCALA[grado]), t, 0.8, 0.09, 'triangle', musicaVol);
  }
  paso++;
}
function programar() {
  if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.05;
  while (proximo < ctx.currentTime + 0.3) { componer(proximo); proximo += CORCHEA; }
}
export function musica(si) {
  encendida = si; clearInterval(reloj); reloj = 0;
  if (!si || document.hidden) return;
  try { contexto(); programar(); reloj = setInterval(programar, 100); } catch { /* sin audio */ }
}
// Calla al cambiar de pestaña o bloquear la tablet.
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { clearInterval(reloj); ctx.suspend(); } else { ctx.resume(); musica(encendida); }
});
export const estado = () => ({ audio: ctx?.state, paso, sonando: reloj !== 0 });
