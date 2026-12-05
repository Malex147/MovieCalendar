// Código común de las Netlify Functions (notificar, recordatorios y calendario):
// conexión a Firestore y envío de notificaciones push. Vive fuera de netlify/functions
// para que Netlify no lo publique como una función más.
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';
import { COLECCIONES } from '../../src/lib/colecciones.js';
import { normalizarNombre } from '../../src/lib/nombres.js';
import { formatearDia, formatearHora } from '../../src/lib/fechas.js';

const VARIABLES_NECESARIAS = ['FIREBASE_SERVICE_ACCOUNT', 'VAPID_PRIVATE_KEY', 'VITE_VAPID_PUBLIC_KEY'];
const TTL_SEGUNDOS = 60 * 60 * 24;
export const TODOS = null; // destinatarios: todos los usuarios suscritos

export class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

export const respuesta = (status, cuerpo) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

/** "sábado 6 dic a las 22:00" */
export const cuando = (fechaHora) =>
  `${formatearDia(fechaHora, { weekday: 'long', day: 'numeric', month: 'short' })} a las ${formatearHora(fechaHora)}`;

const comprobarVariables = (nombres) => {
  const faltan = nombres.filter((nombre) => !process.env[nombre]);
  if (faltan.length > 0) {
    console.error('Faltan variables de entorno:', faltan.join(', '));
    throw new ErrorHttp(500, 'Servidor no configurado');
  }
};

/** Solo Firebase Admin (p. ej. para el calendario). Devuelve Firestore. */
export const iniciarFirestore = () => {
  comprobarVariables(['FIREBASE_SERVICE_ACCOUNT']);
  if (!getApps().length) {
    initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  }
  return getFirestore();
};

/** Comprueba la configuración e inicia Firebase Admin y Web Push. Devuelve Firestore. */
export const iniciarServicios = (variablesExtra = []) => {
  comprobarVariables([...VARIABLES_NECESARIAS, ...variablesExtra]);
  const db = iniciarFirestore();
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || process.env.URL || 'https://moviecalendar.netlify.app',
    process.env.VITE_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  return db;
};

/** Pasa los nombres de los asistentes a UIDs usando usuarios/{slug}. */
export const uidsDeAsistentes = async (db, asistentes = []) => {
  const slugs = [...new Set(asistentes.map(normalizarNombre).filter(Boolean))];
  if (slugs.length === 0) return new Set();

  const docs = await db.getAll(...slugs.map((slug) => db.collection(COLECCIONES.USUARIOS).doc(slug)));
  return new Set(docs.filter((d) => d.exists).map((d) => d.get('uid')));
};

/**
 * Envía el aviso a cada dispositivo suscrito de los destinatarios (nunca a `uidExcluido`,
 * p. ej. quien hizo el cambio) y borra las suscripciones caducadas.
 */
export const enviar = async (db, { mensaje, destinatarios }, uidExcluido = null) => {
  const suscripciones = await db.collection(COLECCIONES.SUSCRIPCIONES_PUSH).get();
  const objetivo = suscripciones.docs.filter((d) => {
    const uid = d.get('uid');
    return uid !== uidExcluido && (destinatarios === TODOS || destinatarios.has(uid));
  });

  const payload = JSON.stringify({ ...mensaje, url: '/' });
  const resultados = await Promise.allSettled(
    objetivo.map((d) => webpush.sendNotification(d.get('suscripcion'), payload, { TTL: TTL_SEGUNDOS }))
  );

  // 404/410: el dispositivo desinstaló la app o retiró el permiso
  const borrados = [];
  resultados.forEach((r, i) => {
    if (r.status === 'fulfilled') return;
    const codigo = r.reason?.statusCode;
    if (codigo === 404 || codigo === 410) borrados.push(objetivo[i].ref.delete());
    else console.warn('Fallo enviando push:', codigo, r.reason?.body || r.reason?.message);
  });
  await Promise.all(borrados);

  return {
    enviadas: resultados.filter((r) => r.status === 'fulfilled').length,
    caducadas: borrados.length
  };
};
