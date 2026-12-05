// Reglas puras sobre títulos y sesiones: cuándo una sesión cuenta como vista
// y si un título ya está en la cartelera o en "Por ver".
import { formatearDiaYHora, minutosEntre, sumarMinutos } from './fechas.js';
import { numeroEpisodios } from './series.js';

/** Clave única de un título de TMDB (una peli y una serie pueden compartir id). */
export const claveTitulo = ({ tipo, tmdbId }) => `${tipo === 'Serie' ? 'serie' : 'pelicula'}-${tmdbId}`;

// Si TMDB aún no ha dado la duración (se guarda sola en la sesión, ver useFichasSesiones)
const DURACION_PELICULA_POR_DEFECTO = 120;
const DURACION_EPISODIO_POR_DEFECTO = 45;

/**
 * Minutos que dura una sesión: la película entera o, en series, la duración de un episodio
 * por los episodios que cubre (uno si no los indica).
 */
export const duracionSesion = (sesion) => {
  const conocida = typeof sesion.duracion === 'number' && sesion.duracion > 0 ? sesion.duracion : null;
  if (sesion.tipo !== 'Serie') return conocida ?? DURACION_PELICULA_POR_DEFECTO;
  return (conocida ?? DURACION_EPISODIO_POR_DEFECTO) * Math.max(1, numeroEpisodios(sesion));
};

/** Cuándo termina una sesión ("YYYY-MM-DDTHH:mm"). */
export const finSesion = (sesion) => sumarMinutos(sesion.fechaHora, duracionSesion(sesion));

/**
 * Una sesión cuenta como vista si se marcó a mano o si ya ha terminado (inicio + duración).
 * `vista: false` significa que alguien la desmarcó: entonces no se marca sola.
 * `ahora` en el formato de las sesiones ("YYYY-MM-DDTHH:mm"), que se compara como texto.
 */
export const estaVista = (sesion, ahora) =>
  sesion.vista === true || (sesion.vista == null && Boolean(sesion.fechaHora) && finSesion(sesion) <= ahora);

/**
 * Si se está viendo ahora mismo: ya empezó y aún no ha terminado (y no se marcó como vista a mano).
 * Devuelve { fin, progreso (0–1), minutosRestantes } o null.
 */
export const emisionDe = (sesion, ahora) => {
  if (!sesion.fechaHora || sesion.vista === true || sesion.fechaHora > ahora) return null;
  const fin = finSesion(sesion);
  if (fin <= ahora) return null;
  const total = duracionSesion(sesion);
  const pasados = minutosEntre(sesion.fechaHora, ahora);
  return { fin, progreso: Math.min(1, pasados / total), minutosRestantes: total - pasados };
};

/** Sesiones que ya han terminado pero aún no están guardadas como vistas. */
export const sesionesVencidas = (sesiones, ahora) =>
  sesiones.filter((s) => s.vista == null && s.fechaHora && finSesion(s) <= ahora);

/**
 * Busca si un título ya está programado (sesión pendiente; las series no cuentan),
 * en una votación de fecha abierta o en "Por ver".
 * `excluir` permite ignorar el propio elemento (al editar una sesión, al programar desde
 * Por ver o al fijar la fecha de una votación).
 * Devuelve { donde: 'sesion' | 'votacion' | 'porVer', elemento } o null.
 */
export const buscarDuplicado = (titulo, { sesiones = [], pendientes = [], votaciones = [] }, excluir = {}) => {
  if (!titulo) return null;
  const clave = claveTitulo(titulo);

  // Una serie sí puede tener varias sesiones pendientes (cada una con sus episodios)
  const sesion =
    titulo.tipo !== 'Serie' && sesiones.find((s) => s.id !== excluir.sesionId && claveTitulo(s) === clave);
  if (sesion) return { donde: 'sesion', elemento: sesion };

  const votacion =
    titulo.tipo !== 'Serie' && votaciones.find((v) => v.id !== excluir.votacionId && claveTitulo(v.datos) === clave);
  if (votacion) return { donde: 'votacion', elemento: votacion };

  const pendiente = pendientes.find((p) => p.id !== excluir.pendienteId && claveTitulo(p) === clave);
  if (pendiente) return { donde: 'porVer', elemento: pendiente };

  return null;
};

/**
 * En qué punto está un título para el grupo: 'programada', 'votacion', 'porVer', 'vista' o null.
 * Devuelve { estado, elemento } (la sesión, la votación o el pendiente) o null.
 */
export const estadoDeTitulo = (titulo, { activas = [], pendientes = [], vistas = [], votaciones = [] }) => {
  const clave = claveTitulo(titulo);
  const igual = (x) => claveTitulo(x) === clave;
  const sesion = activas.find(igual);
  if (sesion) return { estado: 'programada', elemento: sesion };
  const votacion = votaciones.find((v) => igual(v.datos));
  if (votacion) return { estado: 'votacion', elemento: votacion };
  const pendiente = pendientes.find(igual);
  if (pendiente) return { estado: 'porVer', elemento: pendiente };
  const vista = vistas.find(igual);
  if (vista) return { estado: 'vista', elemento: vista };
  return null;
};

/** Etiqueta corta para marcar el título en el buscador. */
export const etiquetaDuplicado = (duplicado) =>
  ({
    sesion: () => `Programada ${formatearDiaYHora(duplicado.elemento.fechaHora)}`,
    votacion: () => 'Votando fecha',
    porVer: () => 'Ya en Por ver'
  })[duplicado.donde]();

/** Mensaje de error completo. */
export const mensajeDuplicado = (titulo, duplicado) =>
  ({
    sesion: () =>
      `«${titulo.titulo}» ya está programada (${formatearDiaYHora(duplicado.elemento.fechaHora)}). Edita esa sesión en lugar de crear otra.`,
    votacion: () => `«${titulo.titulo}» ya tiene una votación de fecha abierta. Vota allí o fija la fecha.`,
    porVer: () => `«${titulo.titulo}» ya está en Por ver. Prográmala desde allí con el botón «Programar».`
  })[duplicado.donde]();
