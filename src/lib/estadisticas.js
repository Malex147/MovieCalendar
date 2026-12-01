// Estadísticas del grupo y personales a partir de las sesiones ya vistas. Funciones puras.
// Lo que se valora y se compara son los "elementos" del historial (lib/historial.js):
// cada película y cada temporada de serie. Asistencia, compañeros y tiempo van por sesiones.
import { NOTA_MAXIMA, PASO_NOTA, miValoracion, resumenValoraciones } from './valoraciones.js';
import { estaApuntado, mismoNombre, normalizarNombre } from './nombres.js';
import { agruparHistorial } from './historial.js';
import { numeroEpisodios, tieneEpisodios } from './series.js';

/** El elemento con mayor `valor`; en empate, el que gane `desempate` (positivo = gana a). */
const elMejor = (elementos, valor, desempate) =>
  elementos.reduce((mejor, actual) => {
    if (!mejor) return actual;
    const diferencia = valor(actual) - valor(mejor);
    if (diferencia !== 0) return diferencia > 0 ? actual : mejor;
    return desempate(actual, mejor) > 0 ? actual : mejor;
  }, null);

const masReciente = (a, b) => a.elemento.fechaHora.localeCompare(b.elemento.fechaHora);
const masVotos = (a, b) => a.total - b.total || masReciente(a, b);

/** Diferencia con la media del grupo a partir de la cual se es "benevolente" o "crítico". */
export const MARGEN_TIPO_CRITICO = 0.5;

/** Media de las medias de cada elemento valorado (película o temporada), o null si no hay ninguno. */
export const mediaDeMedias = (elementos) => {
  const medias = elementos.map((e) => resumenValoraciones(e).media).filter((m) => m !== null);
  return medias.length > 0 ? medias.reduce((suma, m) => suma + m, 0) / medias.length : null;
};

/** 'benevolente' | 'enLaMedia' | 'critico' según cuánto se aleja tu media de la del grupo. */
export const tipoDeCritico = (miMedia, mediaGrupo) => {
  if (miMedia === null || mediaGrupo === null) return null;
  const diferencia = miMedia - mediaGrupo;
  if (diferencia > MARGEN_TIPO_CRITICO) return 'benevolente';
  if (diferencia < -MARGEN_TIPO_CRITICO) return 'critico';
  return 'enLaMedia';
};

const conDuracion = (s) => typeof s.duracion === 'number' && s.duracion > 0;

/**
 * Minutos totales: películas y episodios de series (sesiones que indican episodios; en
 * series `duracion` es la de un episodio). Las sesiones de series sin episodios no cuentan.
 * `sinDuracion`: sesiones que cuentan pero aún no se han completado con los datos de TMDB.
 */
export const tiempoViendo = (sesiones) => {
  const peliculas = sesiones.filter((s) => s.tipo === 'Película');
  const deSeries = sesiones.filter(tieneEpisodios);
  const peliculasConDuracion = peliculas.filter(conDuracion);
  const seriesConDuracion = deSeries.filter(conDuracion);
  return {
    minutos:
      peliculasConDuracion.reduce((suma, s) => suma + s.duracion, 0) +
      seriesConDuracion.reduce((suma, s) => suma + s.duracion * numeroEpisodios(s), 0),
    peliculas: peliculasConDuracion.length,
    episodios: seriesConDuracion.reduce((suma, s) => suma + numeroEpisodios(s), 0),
    // Las que aún no se han consultado en TMDB (si TMDB no tiene la duración, no se cuenta)
    sinDuracion: [...peliculas, ...deSeries].filter((s) => !Array.isArray(s.generos)).length
  };
};

/**
 * Géneros de más a menos vistos (cada elemento cuenta una vez por género: una temporada
 * entera cuenta como uno; en empate, alfabético). `conGeneros`: los que ya tienen géneros.
 */
export const generosMasVistos = (sesiones) => {
  const conGeneros = sesiones.filter((s) => Array.isArray(s.generos));
  const veces = new Map();
  conGeneros.forEach((s) => new Set(s.generos).forEach((g) => veces.set(g, (veces.get(g) ?? 0) + 1)));
  return {
    conGeneros: conGeneros.length,
    pendientes: sesiones.length - conGeneros.length,
    ranking: [...veces.entries()]
      .map(([genero, n]) => ({ genero, veces: n }))
      .sort((a, b) => b.veces - a.veces || a.genero.localeCompare(b.genero, 'es'))
  };
};

/**
 * Mejor y peor valorada (por media del grupo) y la de más asistentes, entre películas y
 * temporadas (`series`: documentos de series/{tmdbId}, con las valoraciones por temporada).
 * En empate gana la que tenga más votos y, si siguen igual, la más reciente.
 * La peor solo se da si hay al menos dos valoradas (si no, sería la misma que la mejor).
 * Cada resultado: { elemento, ... } (ver agruparHistorial).
 */
export const calcularEstadisticas = (vistas, series = []) => {
  const elementos = agruparHistorial(vistas, series);
  const valoradas = elementos
    .map((elemento) => ({ elemento, ...resumenValoraciones(elemento) }))
    .filter((v) => v.media !== null);

  const mejor = elMejor(valoradas, (v) => v.media, masVotos);
  const peor = valoradas.length > 1 ? elMejor(valoradas, (v) => -v.media, masVotos) : null;

  const conAsistentes = elementos
    .map((elemento) => ({ elemento, asistentes: (elemento.asistentes || []).length }))
    .filter((v) => v.asistentes > 0);
  const masAsistida = elMejor(conAsistentes, (v) => v.asistentes, masReciente);

  return {
    totalVistas: elementos.length,
    totalValoradas: valoradas.length,
    mejor,
    peor,
    masAsistida,
    tiempo: tiempoViendo(vistas),
    generos: generosMasVistos(elementos)
  };
};

/**
 * Con quién has coincidido en las sesiones a las que fuiste, de más a menos veces
 * (en empate, por orden alfabético). Cuenta a cada persona una vez por sesión,
 * aunque su nombre aparezca con otra grafía ("alex" / "Álex").
 */
const contarCompaneros = (asistidas, nombre) => {
  const porPersona = new Map(); // slug → { nombre, veces }
  asistidas.forEach((sesion) => {
    const enEsta = new Map();
    (sesion.asistentes || [])
      .filter((persona) => !mismoNombre(persona, nombre))
      .forEach((persona) => enEsta.set(normalizarNombre(persona), persona));

    enEsta.forEach((persona, slug) => {
      const actual = porPersona.get(slug);
      // Se muestra con la grafía de su sesión más reciente
      porPersona.set(slug, { nombre: persona, veces: (actual?.veces ?? 0) + 1 });
    });
  });
  return [...porPersona.values()].sort((a, b) => b.veces - a.veces || a.nombre.localeCompare(b.nombre, 'es'));
};

/** Todas las notas posibles: 0, 0,5, 1... 5. */
export const NOTAS_POSIBLES = Array.from({ length: NOTA_MAXIMA / PASO_NOTA + 1 }, (_, i) => i * PASO_NOTA);

/**
 * Estadísticas de una persona sobre lo ya visto:
 * a cuántas sesiones fue (y cuántas eran películas o series), cuántas propuso, sus notas
 * de películas y temporadas (media, reparto por nota, favorita) y lo que le falta por valorar.
 */
export const calcularEstadisticasPersonales = (vistas, nombre, series = []) => {
  const asistidas = vistas.filter((s) => estaApuntado(s.asistentes, nombre));
  const propuestas = vistas.filter((s) => mismoNombre(s.autor || s.creadoPor || '', nombre));
  const elementos = agruparHistorial(vistas, series);
  const misElementos = elementos.filter((e) => estaApuntado(e.asistentes, nombre));

  const valoradas = misElementos
    .map((elemento) => ({ elemento, nota: miValoracion(elemento, nombre)?.nota }))
    .filter((v) => typeof v.nota === 'number');

  const reparto = NOTAS_POSIBLES.map((nota) => ({
    nota,
    cantidad: valoradas.filter((v) => v.nota === nota).length
  }));
  const media = valoradas.length > 0 ? valoradas.reduce((suma, v) => suma + v.nota, 0) / valoradas.length : null;
  const favorita = elMejor(valoradas, (v) => v.nota, masReciente);

  const mediaGrupo = mediaDeMedias(elementos);

  return {
    companeros: contarCompaneros(asistidas, nombre),
    mediaGrupo,
    tipoCritico: tipoDeCritico(media, mediaGrupo),
    tiempo: tiempoViendo(asistidas),
    generos: generosMasVistos(misElementos),
    asistidas: asistidas.length,
    peliculas: asistidas.filter((s) => s.tipo === 'Película').length,
    series: asistidas.filter((s) => s.tipo === 'Serie').length,
    propuestas: propuestas.length,
    valoradas: valoradas.length,
    sinValorar: misElementos.length - valoradas.length,
    media,
    reparto,
    favorita
  };
};
