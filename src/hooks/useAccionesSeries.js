import { cambiarEstadoSerie, quitarValoracionTemporada, valorarTemporada } from '../services/series';
import { estaApuntado } from '../lib/nombres';
import { esNotaValida } from '../lib/valoraciones';

/**
 * Acciones sobre el seguimiento de series. `series`: documentos de `series/{tmdbId}`.
 * `serie` en cada acción: { tmdbId, titulo, anio, poster } (vale un elemento de seriesEnCurso).
 */
export function useAccionesSeries(usuario, series = []) {
  const estadoGuardado = (tmdbId) => series.find((s) => String(s.tmdbId ?? s.id) === String(tmdbId))?.estado;

  const pausar = (serie) => cambiarEstadoSerie(serie, 'pausa');
  const reanudar = (serie) => cambiarEstadoSerie(serie, 'viendo');
  /** Deja de salir en "Series en curso" (vuelve si se programa otra sesión). */
  const dejar = (serie) => cambiarEstadoSerie(serie, 'terminada');

  /** Al programar una sesión de una serie pausada o terminada, vuelve a "viendo". */
  const reactivar = async (serie) => {
    const estado = estadoGuardado(serie.tmdbId);
    if (estado && estado !== 'viendo') await cambiarEstadoSerie(serie, 'viendo');
  };

  /** `temporada`: elemento de agruparHistorial. Solo valora quien fue a alguna sesión. `nota` null = quitar. */
  const valorar = async (temporada, nota) => {
    if (!estaApuntado(temporada.asistentes, usuario.nombre)) {
      throw new Error('Solo puede valorarla quien vio algún episodio con el grupo.');
    }
    if (nota === null) return quitarValoracionTemporada(temporada.tmdbId, temporada.temporada, usuario.nombre);
    if (!esNotaValida(nota)) throw new Error('La nota debe ir de 0 a 5, en medias estrellas.');
    return valorarTemporada(temporada, temporada.temporada, usuario.nombre, nota);
  };

  return { pausar, reanudar, dejar, reactivar, valorar };
}
