// Reglas puras sobre títulos y sesiones: cuándo una sesión cuenta como vista
// y si un título ya está en la cartelera o en "Por ver".
import { formatearDiaYHora } from './fechas.js';

/** Clave única de un título de TMDB (una peli y una serie pueden compartir id). */
export const claveTitulo = ({ tipo, tmdbId }) => `${tipo === 'Serie' ? 'serie' : 'pelicula'}-${tmdbId}`;

/**
 * Una sesión cuenta como vista si se marcó a mano o si ya ha llegado su hora.
 * `vista: false` significa que alguien la desmarcó: entonces no se marca sola.
 * `ahora` en el formato de las sesiones ("YYYY-MM-DDTHH:mm"), que se compara como texto.
 */
export const estaVista = (sesion, ahora) =>
  sesion.vista === true || (sesion.vista == null && Boolean(sesion.fechaHora) && sesion.fechaHora <= ahora);

/** Sesiones a las que ha llegado su hora pero aún no están guardadas como vistas. */
export const sesionesVencidas = (sesiones, ahora) =>
  sesiones.filter((s) => s.vista == null && s.fechaHora && s.fechaHora <= ahora);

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
