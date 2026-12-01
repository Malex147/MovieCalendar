// Netlify Function: envía notificaciones push cuando cambia la cartelera.
//
// POST /.netlify/functions/notificar   (Authorization: Bearer <ID token de Firebase>)
//   { tipo: 'nueva', sesionId }                       → avisa a todos menos a quien la crea
//   { tipo: 'cambio', sesionId, cambios: string[] }   → avisa a los apuntados menos a quien edita
//   { tipo: 'eliminada', sesion: { titulo, fechaHora, asistentes } } → avisa a los apuntados
//   { tipo: 'votacion', votacionId }                   → avisa a todos de que voten la fecha
//
// Variables de entorno (Netlify → Environment variables):
//   VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, FIREBASE_SERVICE_ACCOUNT (JSON de la cuenta de servicio)
//   VAPID_SUBJECT (opcional; por defecto la URL del sitio)

// Nota: NO se usa 'firebase-admin/auth'. Carga una librería (jose) que el runtime de
// Netlify Functions no puede cargar y tumbaba la función entera. El token se verifica
// con la API REST de Firebase Auth (ver verificarUsuario).
import { COLECCIONES } from '../../src/lib/colecciones.js';
import { formatearDiaYHora } from '../../src/lib/fechas.js';
import { opcionesOrdenadas } from '../../src/lib/votaciones.js';
import { etiquetaEpisodios } from '../../src/lib/series.js';
import { ErrorHttp, TODOS, cuando, enviar, iniciarServicios, respuesta, uidsDeAsistentes } from '../lib/push.mjs';

const URL_VERIFICAR_TOKEN = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';
const MAX_CAMBIOS = 4;

/**
 * Solo usuarios con sesión iniciada pueden disparar avisos.
 * Firebase Auth valida el ID token y devuelve el usuario; si el token es falso o ha caducado, falla.
 * Devuelve { uid, name }.
 */
const verificarUsuario = async (req) => {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) throw new ErrorHttp(401, 'No autorizado');

  const respuestaAuth = await fetch(`${URL_VERIFICAR_TOKEN}?key=${process.env.VITE_FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Por si la clave de API está restringida a la web de la app
      Referer: process.env.URL || 'https://moviecalendar.netlify.app'
    },
    body: JSON.stringify({ idToken: token })
  });

  if (!respuestaAuth.ok) {
    const detalle = await respuestaAuth.text().catch(() => '');
    console.warn('Token rechazado por Firebase Auth:', respuestaAuth.status, detalle.slice(0, 200));
    throw new ErrorHttp(401, 'No autorizado');
  }

  const { users = [] } = await respuestaAuth.json();
  if (!users[0]) throw new ErrorHttp(401, 'No autorizado');
  return { uid: users[0].localId, name: users[0].displayName };
};

const leerEvento = async (req) => {
  try {
    return await req.json();
  } catch {
    throw new ErrorHttp(400, 'JSON no válido');
  }
};

const leerSesion = async (db, sesionId) => {
  const snap = await db.collection(COLECCIONES.SESIONES).doc(String(sesionId || '')).get();
  if (!snap.exists) throw new ErrorHttp(404, 'Sesión no encontrada');
  return { id: snap.id, ...snap.data() };
};

// --- Construcción del aviso según el tipo de evento ---
// Cada constructor devuelve { mensaje, destinatarios } o null si no hay nada que avisar.

const CONSTRUCTORES = {
  nueva: async (db, evento, autor) => {
    const sesion = await leerSesion(db, evento.sesionId);
    return {
      mensaje: {
        title: `🎬 Nueva sesión: ${sesion.titulo}${etiquetaEpisodios(sesion) ? ` (${etiquetaEpisodios(sesion)})` : ''}`,
        body: `${sesion.autor || autor} propone verla el ${cuando(sesion.fechaHora)}. ¿Te apuntas?`,
        icon: sesion.poster,
        tag: `sesion-${sesion.id}`
      },
      destinatarios: TODOS
    };
  },

  cambio: async (db, evento, autor) => {
    const cambios = Array.isArray(evento.cambios) ? evento.cambios.slice(0, MAX_CAMBIOS).map(String) : [];
    if (cambios.length === 0) return null;

    const sesion = await leerSesion(db, evento.sesionId);
    return {
      mensaje: {
        title: `✏️ Cambios en ${sesion.titulo}`,
        body: `${autor} ha modificado la sesión: ${cambios.join(' · ')}`,
        icon: sesion.poster,
        tag: `sesion-${sesion.id}`
      },
      destinatarios: await uidsDeAsistentes(db, sesion.asistentes)
    };
  },

  eliminada: async (db, evento, autor) => {
    if (!evento.sesion) throw new ErrorHttp(400, 'Falta la sesión anulada');
    const { titulo = 'una sesión', fechaHora = '', asistentes = [] } = evento.sesion;
    return {
      mensaje: {
        title: `🚫 Sesión anulada: ${titulo}`,
        body: `${autor} ha anulado la sesión del ${cuando(fechaHora)}.`
      },
      destinatarios: await uidsDeAsistentes(db, asistentes)
    };
  },

  votacion: async (db, evento, autor) => {
    const snap = await db.collection(COLECCIONES.VOTACIONES).doc(String(evento.votacionId || '')).get();
    if (!snap.exists) throw new ErrorHttp(404, 'Votación no encontrada');
    const votacion = snap.data();
    const opciones = opcionesOrdenadas(votacion);
    return {
      mensaje: {
        title: `🗳️ ¿Cuándo vemos ${votacion.datos.titulo}?`,
        body: `${votacion.autor || autor} propone ${opciones.length} fechas (${opciones
          .slice(0, 3)
          .map((o) => formatearDiaYHora(o.fechaHora))
          .join(' · ')}${opciones.length > 3 ? '...' : ''}). Vota las que te vengan bien.`,
        icon: votacion.datos.poster,
        tag: `votacion-${snap.id}`
      },
      destinatarios: TODOS
    };
  }
};

export default async (req) => {
  if (req.method !== 'POST') return respuesta(405, { error: 'Método no permitido' });

  try {
    const db = iniciarServicios(['VITE_FIREBASE_API_KEY']);
    const usuario = await verificarUsuario(req);
    const evento = await leerEvento(req);

    const construir = CONSTRUCTORES[evento?.tipo];
    if (!construir) throw new ErrorHttp(400, 'Evento no válido');

    const aviso = await construir(db, evento, usuario.name || 'Alguien');
    if (!aviso) return respuesta(200, { enviadas: 0 });

    return respuesta(200, await enviar(db, aviso, usuario.uid));
  } catch (err) {
    if (err instanceof ErrorHttp) return respuesta(err.status, { error: err.message });
    console.error('Error inesperado en notificar:', err);
    return respuesta(500, { error: 'Error interno' });
  }
};
