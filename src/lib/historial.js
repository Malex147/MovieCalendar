// "Ya vistas" como lista de elementos: cada película (o sesión sin episodios) es uno,
// y las sesiones de una misma temporada de serie se juntan en uno solo.
// Funciones puras.
import { normalizarNombre } from './nombres.js';
import { tieneEpisodios } from './series.js';

const claveTemporada = (temporada) => `T${temporada}`;

/** Une listas de asistentes sin repetir a nadie (aunque cambie la grafía). */
const unirAsistentes = (sesiones) => {
  const porSlug = new Map();
  sesiones.forEach((s) => (s.asistentes || []).forEach((p) => porSlug.set(normalizarNombre(p), p)));
  return [...porSlug.values()];
};

/** Episodios distintos de una temporada que cubren sus sesiones. */
const episodiosCubiertos = (sesiones) => {
  const episodios = new Set();
  sesiones.forEach((s) => {
    for (let e = s.episodioDesde; e <= s.episodioHasta; e += 1) episodios.add(e);
  });
  return episodios.size;
};

/**
 * Elementos del historial a partir de las sesiones vistas y los documentos de `series`.
 *
 * - Sesión suelta: la propia sesión con `{ clave, esTemporada: false, etiqueta, sesiones: [sesion] }`.
 * - Temporada: `{ clave, esTemporada: true, etiqueta: "Dark · T1", tmdbId, tipo, titulo, anio, poster,
 *   temporada, sesiones (por fecha), fechaHora (la última), fechaInicio, asistentes (todos),
 *   valoraciones (de series/{tmdbId}), episodioMax, episodiosVistos, generos }`.
 *
 * Los dos tipos se valoran igual (`valoraciones`) y tienen `asistentes` y `fechaHora`.
 */
export const agruparHistorial = (vistas, series = []) => {
  const sueltas = [];
  const temporadas = new Map();

  vistas.forEach((sesion) => {
    if (!tieneEpisodios(sesion)) {
      sueltas.push({ ...sesion, clave: sesion.id, esTemporada: false, etiqueta: sesion.titulo, sesiones: [sesion] });
      return;
    }
    const clave = `${sesion.tmdbId}-${claveTemporada(sesion.temporada)}`;
    if (!temporadas.has(clave)) temporadas.set(clave, []);
    temporadas.get(clave).push(sesion);
  });

  const docsSeries = new Map(series.map((s) => [String(s.tmdbId ?? s.id), s]));

  const deTemporadas = [...temporadas.entries()].map(([clave, sesiones]) => {
    const ordenadas = [...sesiones].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
    const ultima = ordenadas[ordenadas.length - 1];
    const { tmdbId, titulo, tipo, anio, poster, temporada } = ultima;
    return {
      clave,
      esTemporada: true,
      etiqueta: `${titulo} · T${temporada}`,
      tmdbId,
      titulo,
      tipo,
      anio,
      poster,
      temporada,
      sesiones: ordenadas,
      fechaHora: ultima.fechaHora,
      fechaInicio: ordenadas[0].fechaHora,
      asistentes: unirAsistentes(ordenadas),
      valoraciones: docsSeries.get(String(tmdbId))?.valoraciones?.[claveTemporada(temporada)] || {},
      episodioMax: Math.max(...ordenadas.map((s) => s.episodioHasta)),
      episodiosVistos: episodiosCubiertos(ordenadas),
      generos: ordenadas.find((s) => Array.isArray(s.generos))?.generos
    };
  });

  return [...sueltas, ...deTemporadas].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
};
