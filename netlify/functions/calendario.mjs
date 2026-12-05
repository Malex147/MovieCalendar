// Netlify Function: calendario privado de cada usuario en formato iCalendar.
//
//   GET /calendario/<token>.ics
//
// Contiene las sesiones a las que está apuntado (las de los últimos 90 días y las futuras).
// Google Calendar, Apple Calendar y Outlook se suscriben a esta URL y la consultan solos
// cada cierto tiempo (Google, cada varias horas). El token es secreto: quien lo tenga ve el
// calendario de esa persona; al desvincular se borra y la URL deja de funcionar.
//
// `calendarios/{uid}` = { token, creadoEn }. El nombre se busca en `usuarios` por uid, así
// sigue funcionando aunque la persona cambie de nombre.
import { COLECCIONES } from '../../src/lib/colecciones.js';
import { estaApuntado } from '../../src/lib/nombres.js';
import { fechaHoraEnZona } from '../../src/lib/fechas.js';
import { ZONA_HORARIA, generarIcs } from '../../src/lib/calendario.js';
import { ErrorHttp, iniciarFirestore, respuesta } from '../lib/push.mjs';

export const config = { path: '/calendario/:archivo' };

const DIAS_DE_HISTORIAL = 90;
const FORMATO_TOKEN = /^[a-f0-9]{32}$/;

export default async (req, context) => {
  try {
    const token = String(context.params?.archivo || '').replace(/\.ics$/i, '');
    if (!FORMATO_TOKEN.test(token)) throw new ErrorHttp(404, 'Calendario no encontrado');

    const db = iniciarFirestore();
    const vinculo = await db.collection(COLECCIONES.CALENDARIOS).where('token', '==', token).limit(1).get();
    if (vinculo.empty) throw new ErrorHttp(404, 'Calendario no encontrado');
    const uid = vinculo.docs[0].id;

    const usuario = await db.collection(COLECCIONES.USUARIOS).where('uid', '==', uid).limit(1).get();
    if (usuario.empty) throw new ErrorHttp(404, 'Calendario no encontrado');
    const nombre = usuario.docs[0].get('nombre');

    const desde = fechaHoraEnZona(new Date(Date.now() - DIAS_DE_HISTORIAL * 24 * 60 * 60 * 1000), ZONA_HORARIA);
    const sesiones = await db.collection(COLECCIONES.SESIONES).where('fechaHora', '>=', desde).get();
    const suyas = sesiones.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((s) => s.fechaHora && estaApuntado(s.asistentes, nombre));

    const urlApp = process.env.URL || new URL(req.url).origin;
    return new Response(generarIcs(suyas, { urlApp }), {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="zorzine.ics"',
        'Cache-Control': 'private, max-age=300'
      }
    });
  } catch (err) {
    if (err instanceof ErrorHttp) return respuesta(err.status, { error: err.message });
    console.error('Error generando el calendario:', err);
    return respuesta(500, { error: 'Error interno' });
  }
};
