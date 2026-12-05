// Calendario: el archivo iCalendar (.ics) de cada usuario y los enlaces a Google Calendar.
// Funciones puras, compartidas con la Netlify Function que sirve el calendario.
//
// Las sesiones guardan la hora local del grupo sin zona ("YYYY-MM-DDTHH:mm"); en el .ics
// y en Google se indica la zona (Europe/Madrid) para que cada calendario la muestre bien.
import { finSesion } from './titulos.js';
import { etiquetaEpisodios } from './series.js';

export const ZONA_HORARIA = 'Europe/Madrid';

/** "2026-12-05T22:00" → "20261205T220000" */
const aFechaIcs = (fechaHora) => `${fechaHora.replace(/[-:]/g, '')}00`;

/** Título del evento: "🎬 Dune" / "📺 The Bear · T1 · E3–E5". */
export const tituloEvento = (sesion) => {
  const episodios = etiquetaEpisodios(sesion);
  return `${sesion.tipo === 'Serie' ? '📺' : '🎬'} ${sesion.titulo}${episodios ? ` · ${episodios}` : ''}`;
};

/** Descripción del evento: nota, quién propone y quién va. */
export const descripcionEvento = (sesion, urlApp) =>
  [
    sesion.nota && `📍 ${sesion.nota}`,
    sesion.autor && `Propone: ${sesion.autor}`,
    sesion.asistentes?.length && `Vais: ${sesion.asistentes.join(', ')}`,
    urlApp && `Zorzine: ${urlApp}`
  ]
    .filter(Boolean)
    .join('\n');

// --- Google Calendar ---

/** Enlace que abre Google Calendar con el evento de una sesión ya rellenado ("Añadir a Google Calendar"). */
export const enlaceEventoGoogle = (sesion, urlApp) => {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: tituloEvento(sesion),
    dates: `${aFechaIcs(sesion.fechaHora)}/${aFechaIcs(finSesion(sesion))}`,
    ctz: ZONA_HORARIA,
    details: descripcionEvento(sesion, urlApp)
  });
  return `https://calendar.google.com/calendar/render?${params}`;
};

/** Enlace que abre Google Calendar para suscribirse a un calendario por URL. */
export const enlaceSuscripcionGoogle = (urlCalendario) =>
  `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(urlCalendario.replace(/^https?:/, 'webcal:'))}`;

// --- Archivo .ics ---

/** Escapa texto para iCalendar (RFC 5545). */
const escapar = (texto = '') =>
  String(texto).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Parte las líneas largas (máx. 75 octetos) como pide el estándar. */
const plegar = (linea) => {
  const partes = [];
  let actual = '';
  let bytes = 0;
  for (const caracter of linea) {
    const tam = new TextEncoder().encode(caracter).length;
    if (bytes + tam > (partes.length === 0 ? 75 : 74)) {
      partes.push(actual);
      actual = '';
      bytes = 0;
    }
    actual += caracter;
    bytes += tam;
  }
  partes.push(actual);
  return partes.join('\r\n ');
};

// Horario de Europe/Madrid (CET/CEST) para que cualquier calendario interprete bien las horas
const ZONA_MADRID = [
  'BEGIN:VTIMEZONE',
  `TZID:${ZONA_HORARIA}`,
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE'
];

/**
 * Calendario iCalendar con las sesiones dadas (`{ id, ...sesion }`).
 * `ahora`: Date para el sello DTSTAMP. `urlApp`: enlace a la app en cada evento.
 */
export const generarIcs = (sesiones, { ahora = new Date(), urlApp = '', nombre = 'Zorzine' } = {}) => {
  const sello = ahora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const eventos = sesiones.flatMap((sesion) => [
    'BEGIN:VEVENT',
    `UID:${sesion.id}@zorzine`,
    `DTSTAMP:${sello}`,
    `DTSTART;TZID=${ZONA_HORARIA}:${aFechaIcs(sesion.fechaHora)}`,
    `DTEND;TZID=${ZONA_HORARIA}:${aFechaIcs(finSesion(sesion))}`,
    `SUMMARY:${escapar(tituloEvento(sesion))}`,
    `DESCRIPTION:${escapar(descripcionEvento(sesion, urlApp))}`,
    ...(sesion.nota ? [`LOCATION:${escapar(sesion.nota)}`] : []),
    ...(urlApp ? [`URL:${urlApp}`] : []),
    'END:VEVENT'
  ]);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zorzine//Cartelera//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapar(nombre)}`,
    `X-WR-TIMEZONE:${ZONA_HORARIA}`,
    // Cada cuánto pedir actualizaciones (Apple/Outlook lo respetan; Google decide él)
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...ZONA_MADRID,
    ...eventos,
    'END:VCALENDAR'
  ]
    .map(plegar)
    .join('\r\n')
    .concat('\r\n');
};
