// Seguimiento de series del grupo. Funciones puras (las usa también el servidor).
//
// Una sesión de serie puede indicar qué episodios cubre: `temporada`, `episodioDesde` y
// `episodioHasta` (números). El progreso no se guarda: es el episodio más avanzado de las
// sesiones ya vistas. Si se repiten o se saltan episodios, cuenta solo el más avanzado.

/** `temporadas`: [{ numero, episodios }] de TMDB, sin especiales (temporada 0). */

export const tieneEpisodios = (sesion) =>
  sesion?.tipo === 'Serie' &&
  Number.isInteger(sesion.temporada) &&
  Number.isInteger(sesion.episodioDesde) &&
  Number.isInteger(sesion.episodioHasta);

/** "T1 · E5–E7" / "T1 · E5", o '' si la sesión no indica episodios. */
export const etiquetaEpisodios = (sesion) => {
  if (!tieneEpisodios(sesion)) return '';
  const { temporada, episodioDesde: desde, episodioHasta: hasta } = sesion;
  return `T${temporada} · E${desde}${hasta > desde ? `–E${hasta}` : ''}`;
};

/** Episodios que cubre una sesión (0 si no los indica). */
export const numeroEpisodios = (sesion) =>
  tieneEpisodios(sesion) ? sesion.episodioHasta - sesion.episodioDesde + 1 : 0;

const esPosterior = (a, b) => a.temporada > b.temporada || (a.temporada === b.temporada && a.episodio > b.episodio);

/**
 * El episodio más avanzado de una serie entre `sesiones` (p. ej. las ya vistas):
 * { temporada, episodio } o null si ninguna indica episodios.
 */
export const episodioMasAvanzado = (sesiones, tmdbId) =>
  sesiones
    .filter((s) => s.tmdbId === tmdbId && tieneEpisodios(s))
    .map((s) => ({ temporada: s.temporada, episodio: s.episodioHasta }))
    .reduce((max, actual) => (!max || esPosterior(actual, max) ? actual : max), null);

/**
 * El episodio que va después de `ultimo` según las temporadas de TMDB.
 * Sin `ultimo`, el primero de la serie. Si `ultimo` es el final de la serie, null.
 * Sin datos de TMDB (`temporadas` vacío) se supone que sigue en la misma temporada.
 */
export const episodioSiguiente = (ultimo, temporadas = []) => {
  const ordenadas = [...temporadas].filter((t) => t.episodios > 0).sort((a, b) => a.numero - b.numero);
  if (!ultimo) return { temporada: ordenadas[0]?.numero ?? 1, episodio: 1 };

  const actual = ordenadas.find((t) => t.numero === ultimo.temporada);
  if (!actual || ultimo.episodio < actual.episodios) {
    return { temporada: ultimo.temporada, episodio: ultimo.episodio + 1 };
  }
  const siguiente = ordenadas.find((t) => t.numero > ultimo.temporada);
  return siguiente ? { temporada: siguiente.numero, episodio: 1 } : null;
};

/** Orden de los estados en "Series en curso": primero las que se están viendo. */
const ORDEN_ESTADO = { viendo: 0, pausa: 1 };

/**
 * Series que el grupo está siguiendo: las que tienen alguna sesión con episodios
 * (vista o programada) y no se han dado por terminadas en `series/{tmdbId}`.
 * Cada una: { tmdbId, titulo, anio, poster, estado, ultimoVisto, programadas, ultimaActividad }.
 * Si se programa una sesión nueva de una serie terminada, vuelve a aparecer.
 */
export const seriesEnCurso = ({ activas = [], vistas = [] }, series = []) => {
  const docs = new Map(series.map((s) => [String(s.tmdbId ?? s.id), s]));
  const porSerie = new Map();
  [...activas, ...vistas].filter(tieneEpisodios).forEach((s) => {
    if (!porSerie.has(s.tmdbId)) porSerie.set(s.tmdbId, []);
    porSerie.get(s.tmdbId).push(s);
  });

  return [...porSerie.entries()]
    .map(([tmdbId, sesiones]) => {
      const ordenadas = [...sesiones].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
      const reciente = ordenadas[ordenadas.length - 1];
      const programadas = activas
        .filter((s) => s.tmdbId === tmdbId && tieneEpisodios(s))
        .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
      const doc = docs.get(String(tmdbId));
      const estado = doc?.estado === 'pausa' || doc?.estado === 'terminada' ? doc.estado : 'viendo';
      return {
        tmdbId,
        tipo: 'Serie',
        titulo: reciente.titulo,
        anio: reciente.anio,
        poster: reciente.poster,
        // Una serie terminada con algo programado sigue en curso
        estado: estado === 'terminada' && programadas.length > 0 ? 'viendo' : estado,
        ultimoVisto: episodioMasAvanzado(vistas, tmdbId),
        programadas,
        ultimaActividad: reciente.fechaHora
      };
    })
    .filter((s) => s.estado !== 'terminada')
    .sort(
      (a, b) => ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado] || b.ultimaActividad.localeCompare(a.ultimaActividad)
    );
};
