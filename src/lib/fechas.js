// Utilidades puras de fechas. Se comparten con la Netlify Function.
//
// Las sesiones guardan `fechaHora` como hora local sin zona: "YYYY-MM-DDTHH:mm".
// Para formatearla igual en el navegador y en el servidor (que corre en UTC),
// se interpreta siempre como UTC y se formatea con timeZone: 'UTC'.

const LOCALE = 'es-ES';

const dosCifras = (n) => String(n).padStart(2, '0');

/** Date local → "YYYY-MM-DD" */
export const aDiaISO = (fecha) =>
  `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`;

export const hoyISO = () => aDiaISO(new Date());

/** "YYYY-MM-DDTHH:mm" → { dia: "YYYY-MM-DD", hora: "HH", minuto: "mm" } */
export const separarFechaHora = (fechaHora = '') => {
  const [dia = '', horaMinuto = ''] = fechaHora.split('T');
  const [hora = '', minuto = ''] = horaMinuto.split(':');
  return { dia, hora, minuto };
};

export const unirFechaHora = (dia, hora, minuto) => `${dia}T${hora}:${minuto}`;

/**
 * Un instante como "YYYY-MM-DDTHH:mm" en una zona horaria concreta. Lo usa el servidor
 * (que va en UTC) para compararlo con las fechas de las sesiones, guardadas en hora local.
 */
export const fechaHoraEnZona = (fecha, zona) => {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zona,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(fecha)
      .map((p) => [p.type, p.value])
  );
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
};

/**
 * Suma minutos a un "YYYY-MM-DDTHH:mm" y devuelve otro igual (cambia de día si hace falta).
 * Se calcula sin zona horaria, como texto de calendario: no le afecta el cambio de hora.
 */
export const sumarMinutos = (fechaHora, minutos) =>
  new Date(new Date(`${fechaHora}:00Z`).getTime() + minutos * 60 * 1000).toISOString().slice(0, 16);

/** Minutos entre dos "YYYY-MM-DDTHH:mm" (b − a). */
export const minutosEntre = (a, b) =>
  Math.round((new Date(`${b}:00Z`).getTime() - new Date(`${a}:00Z`).getTime()) / 60000);

/** Momento actual en el formato de las sesiones: "YYYY-MM-DDTHH:mm" (hora local). */
export const ahoraFechaHora = () => {
  const ahora = new Date();
  return unirFechaHora(aDiaISO(ahora), dosCifras(ahora.getHours()), dosCifras(ahora.getMinutes()));
};

/** Minutos → "2 h 35 min" / "45 min". */
export const formatearDuracion = (minutos) => {
  if (!minutos) return '';
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (!horas) return `${resto} min`;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
};

/** "noviembre de 2026" a partir de "YYYY-MM-DD…" */
export const formatearMes = (fechaHora = '') => formatearDia(fechaHora, { month: 'long', year: 'numeric' });

/** "YYYY-MM-DDTHH:mm" → "HH:mm" */
export const formatearHora = (fechaHora = '') => fechaHora.slice(11, 16);

/** Formatea el día de un "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm" con las opciones de Intl dadas. */
export const formatearDia = (fechaHora = '', opciones = { day: 'numeric', month: 'short' }) => {
  const fecha = new Date(`${fechaHora.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString(LOCALE, { ...opciones, timeZone: 'UTC' });
};

/** "dom, 22 nov, 21:30" */
export const formatearDiaYHora = (fechaHora) =>
  `${formatearDia(fechaHora, { weekday: 'short', day: 'numeric', month: 'short' })}, ${formatearHora(fechaHora)}`;

// --- Calendario (fechas locales) ---

export const sumarDias = (fecha, dias) => {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
};

export const lunesDeSemana = (fechaBase) => {
  const fecha = new Date(fechaBase);
  const diaSemana = fecha.getDay();
  fecha.setDate(fecha.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana));
  fecha.setHours(0, 0, 0, 0);
  return fecha;
};

export const primeroDeMes = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), 1);

/** Celdas de un mes empezando en lunes; `null` para los huecos iniciales. */
export const celdasDelMes = (mes) => {
  const anio = mes.getFullYear();
  const numMes = mes.getMonth();
  const huecos = (new Date(anio, numMes, 1).getDay() + 6) % 7;
  const diasEnMes = new Date(anio, numMes + 1, 0).getDate();

  return [
    ...Array.from({ length: huecos }, () => null),
    ...Array.from({ length: diasEnMes }, (_, i) => new Date(anio, numMes, i + 1))
  ];
};
