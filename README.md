# Lluviaformas

Juego web de formas que caen: junta 4 iguales o llena una fila para despejar el cielo.
Tres dificultades, música generada por código, instalable y jugable sin conexión.
JavaScript puro, sin dependencias, anuncios que interrumpan ni rastreo.

- `juego/`: el juego, tal como se publica. No hay compilación.
- `tests/`: pruebas (`node --test tests/*.test.js`) y simulación de la dificultad (`node tests/simular.js`).
- `netlify.toml`: indica a Netlify qué carpeta publicar.

**Jugar en local o servirlo desde una Raspberry Pi:** `python3 -m http.server 8080 --directory juego` y abrir `http://localhost:8080` (o la IP de la Raspberry). No funciona abriendo `index.html` con doble clic.

**Instalarlo como app** requiere HTTPS, como en Netlify.

**Cambiar el juego:**
- Velocidad, vientos, rocas y número de formas: `MODOS`, en `juego/logica.js`.
- Enlace del pie: `NOVELA`, en `juego/pie.js`.
- Si añades un archivo, ponlo también en la lista de `juego/sw.js`.

El progreso se guarda en el navegador de cada dispositivo.

Piezas gráficas: Puzzle Pack II de [Kenney](https://www.kenney.nl), licencia CC0.
