// Genera todos los iconos de la app a partir de UNA imagen: marca/icono.(png|jpg|webp|svg).
//
//   npm run iconos        (también se ejecuta solo antes de `npm run dev` y de `npm run build`)
//
// Para cambiar el icono: sustituye marca/icono.png (mejor cuadrada, 1024×1024 o más).
// Si no es cuadrada, se completa con el color de su borde (o transparente si lo tiene).
// Salen en public/icons/: icono de la app (Android/PC), versión "maskable" (Android recorta
// la forma), icono de iPhone, favicon y el logo de la cabecera.
//
// Además pone una versión (?v=…) en los enlaces a los iconos (index.html, manifiesto y
// src/lib/iconos-version.js) para que navegadores y móviles no sigan usando los antiguos.
//
// Si no hay imagen o sharp no está disponible, se conservan los iconos que ya existen.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDIDATAS = ['icono.png', 'icono.jpg', 'icono.jpeg', 'icono.webp', 'icono.svg'].map((f) =>
  path.join(RAIZ, 'marca', f)
);
const DESTINO = path.join(RAIZ, 'public', 'icons');
const FONDO_APP = '#08080a'; // fondo de la app (theme/background del manifiesto)
const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };

const origen = CANDIDATAS.find((f) => existsSync(f));
if (!origen) {
  console.warn('[iconos] No hay marca/icono.png: se mantienen los iconos actuales.');
  process.exit(0);
}

let sharp;
try {
  ({ default: sharp } = await import('sharp'));
} catch {
  console.warn('[iconos] sharp no está disponible: se mantienen los iconos actuales.');
  process.exit(0);
}

const imagen = () => sharp(origen, { density: 600 });
const { width, height, hasAlpha } = await imagen().metadata();

/** Color de relleno: transparente si la imagen lo tiene; si no, el de su esquina superior izquierda. */
const colorDeBorde = async () => {
  if (hasAlpha) return TRANSPARENTE;
  const { data } = await imagen().extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  return { r: data[0], g: data[1], b: data[2], alpha: 1 };
};
const RELLENO = await colorDeBorde();

/** La imagen hecha cuadrada (completando con RELLENO) a `tam`×`tam`. */
const cuadrada = (tam) => imagen().resize(tam, tam, { fit: 'contain', background: RELLENO });

/** Cuadrado `tam`×`tam` con la imagen ocupando `escala` del lado, centrada sobre `fondo`. */
const conMargen = async (tam, escala, fondo) => {
  const lado = Math.round(tam * escala);
  const dentro = await cuadrada(lado).png().toBuffer();
  return sharp({ create: { width: tam, height: tam, channels: 4, background: fondo } })
    .composite([{ input: dentro, gravity: 'center' }])
    .png();
};

// Si la imagen no es transparente, su propio fondo sirve para rellenar la zona que Android recorta
const fondoMaskable = hasAlpha ? FONDO_APP : RELLENO;

const salidas = [
  // Icono normal (Android, PC, pantalla de carga de la app instalada)
  ['icon-192.png', () => cuadrada(192).png()],
  ['icon-512.png', () => cuadrada(512).png()],
  // Android recorta el icono en círculo/gota: la imagen va al 80% (zona segura)
  ['icon-maskable-512.png', () => conMargen(512, 0.8, fondoMaskable)],
  // iPhone no admite transparencia y redondea él las esquinas
  ['apple-touch-icon.png', () => cuadrada(180).flatten({ background: FONDO_APP }).png()],
  // Pestaña del navegador y logo de la cabecera de la app
  ['favicon-32.png', () => cuadrada(32).png()],
  ['logo.png', () => cuadrada(256).png()]
];

mkdirSync(DESTINO, { recursive: true });
for (const [nombre, crear] of salidas) {
  await (await crear()).toFile(path.join(DESTINO, nombre));
}

// --- Versión de los iconos, para saltarse las cachés ---
const version = createHash('sha1').update(readFileSync(origen)).digest('hex').slice(0, 8);
const conVersion = (texto) => texto.replace(/(\/icons\/[a-z0-9-]+\.png)(\?v=[a-f0-9]+)?/g, `$1?v=${version}`);

for (const archivo of ['index.html', path.join('public', 'manifest.webmanifest')]) {
  const ruta = path.join(RAIZ, archivo);
  const antes = readFileSync(ruta, 'utf8');
  const despues = conVersion(antes);
  if (despues !== antes) writeFileSync(ruta, despues);
}
writeFileSync(
  path.join(RAIZ, 'src', 'lib', 'iconos-version.js'),
  `// Generado por scripts/generar-iconos.mjs: cambia al cambiar marca/icono.png.\nexport const VERSION_ICONOS = '${version}';\n`
);

console.log(
  `[iconos] ${salidas.length} iconos generados desde ${path.relative(RAIZ, origen)} (${width}×${height}, versión ${version})`
);
