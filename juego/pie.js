// Pie de la pantalla de inicio: enlace a la novela y botón de instalar.
// El enlace solo aparece cuando hay texto y dirección.
export const NOVELA = {
  texto: 'También del Autor',
  url: 'https://eladvenimientodelasombra.es/',
};
const $ = (s) => document.querySelector(s);

const novela = $('#novela');
novela.hidden = !(NOVELA.texto && NOVELA.url.startsWith('https://'));
novela.href = NOVELA.url;
novela.textContent = NOVELA.texto;

// --- Instalar ---
const boton = $('#instalar'), aviso = $('#aviso-instalar'), si = $('#instalar-si'), pasos = $('#instalar-pasos');
const yaEsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let peticion = null; // Chrome y Edge la entregan cuando se puede instalar

// Sin HTTPS (por ejemplo, desde la Raspberry) no se puede instalar
boton.hidden = yaEsApp || !isSecureContext;

function preparar() {
  si.hidden = !peticion;
  pasos.hidden = !!peticion;
  pasos.textContent = esApple
    ? 'Para instalarlo: toca Compartir y luego «Añadir a pantalla de inicio».'
    : 'Para instalarlo: abre el menú del navegador y busca «Instalar» o «Añadir a pantalla de inicio». Si no aparece, prueba con Chrome.';
}
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); peticion = ev; boton.hidden = false; preparar(); });
addEventListener('appinstalled', () => { peticion = null; boton.hidden = true; aviso.close(); });
boton.onclick = () => { preparar(); aviso.showModal(); };
$('#instalar-no').onclick = () => aviso.close();
si.onclick = async () => {
  const p = peticion;
  peticion = null; // cada petición sirve una sola vez
  aviso.close();
  await p?.prompt();
};
