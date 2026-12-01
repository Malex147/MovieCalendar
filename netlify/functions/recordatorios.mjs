// Netlify Scheduled Function: cada 5 minutos avisa a los apuntados de las sesiones
// a las que acaba de llegarles la hora ("¡Empieza X!").
//
// Las sesiones guardan la hora local del grupo sin zona ("YYYY-MM-DDTHH:mm"); el servidor
// va en UTC, así que "ahora" se calcula en ZONA_HORARIA (por defecto Europe/Madrid).
// Cada sesión se marca con `recordatorioEnviado: true` para no avisar dos veces; al
// cambiarle la fecha se borra la marca (services/sesiones.js → actualizarSesion).
//
// Solo se ejecuta en el sitio publicado (no con `npm run dev`).
import { COLECCIONES } from '../../src/lib/colecciones.js';
import { fechaHoraEnZona, formatearHora } from '../../src/lib/fechas.js';
import { etiquetaEpisodios } from '../../src/lib/series.js';
import { enviar, iniciarServicios, respuesta, uidsDeAsistentes } from '../lib/push.mjs';

export const config = { schedule: '*/5 * * * *' };

const ZONA_HORARIA = process.env.ZONA_HORARIA || 'Europe/Madrid';
// Margen hacia atrás: si una ejecución se retrasa o falla, la siguiente aún la recoge,
// pero no se avisa de sesiones que empezaron hace rato.
const MARGEN_MINUTOS = 20;

/** Si se marcó como vista a mano antes de empezar (ya la visteis), no tiene sentido avisar. */
const debeAvisar = (sesion) =>
  !sesion.recordatorioEnviado && !(sesion.vista === true && !sesion.vistaAutomatica) && sesion.asistentes?.length > 0;

const mensajeDe = (id, sesion) => {
  const episodios = etiquetaEpisodios(sesion);
  return {
    title: `🍿 ¡Empieza ${sesion.titulo}!${episodios ? ` (${episodios})` : ''}`,
    body: `Son las ${formatearHora(sesion.fechaHora)}: la sesión empieza ya.${sesion.nota ? ` ${sesion.nota}.` : ''} ¡A por las palomitas!`,
    icon: sesion.poster,
    tag: `recordatorio-${id}`
  };
};

export default async () => {
  try {
    const db = iniciarServicios();
    const ahora = new Date();
    const hasta = fechaHoraEnZona(ahora, ZONA_HORARIA);
    const desde = fechaHoraEnZona(new Date(ahora.getTime() - MARGEN_MINUTOS * 60 * 1000), ZONA_HORARIA);

    const snapshot = await db
      .collection(COLECCIONES.SESIONES)
      .where('fechaHora', '>=', desde)
      .where('fechaHora', '<=', hasta)
      .get();
    const pendientes = snapshot.docs.filter((d) => debeAvisar(d.data()));
    if (pendientes.length === 0) return respuesta(200, { avisadas: 0, desde, hasta });

    // Primero se marcan, para que una ejecución solapada no avise otra vez
    const batch = db.batch();
    pendientes.forEach((d) => batch.update(d.ref, { recordatorioEnviado: true }));
    await batch.commit();

    const resultados = [];
    for (const docSesion of pendientes) {
      const sesion = docSesion.data();
      const destinatarios = await uidsDeAsistentes(db, sesion.asistentes);
      const envio = await enviar(db, { mensaje: mensajeDe(docSesion.id, sesion), destinatarios });
      resultados.push({ sesion: sesion.titulo, ...envio });
    }

    console.log('Recordatorios enviados:', JSON.stringify(resultados));
    return respuesta(200, { avisadas: pendientes.length, resultados });
  } catch (err) {
    console.error('Error enviando recordatorios:', err);
    return respuesta(500, { error: err.message });
  }
};
