// Acceso a TMDB: búsqueda de títulos y ficha completa (detalles, plataformas, saga).
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGEN = 'https://image.tmdb.org/t/p';
const POSTER_VACIO = 'https://placehold.co/342x513/18181b/a1a1aa?text=Sin+Poster';
const IDIOMA = 'es-ES';
/** País para "dónde verla" (catálogos de plataformas en España). */
const REGION = 'ES';

export const LONGITUD_MIN_BUSQUEDA = 2;
const MAX_RESULTADOS = 6;
const MAX_REPARTO = 8;

const urlImagen = (ruta, tamano = 'w342') => (ruta ? `${IMAGEN}/${tamano}${ruta}` : null);
const anioDe = (fecha) => (fecha ? fecha.split('-')[0] : 'Sin año');
const tipoTmdb = (tipo) => (tipo === 'Serie' ? 'tv' : 'movie');

/** GET a la API de TMDB con la clave y el idioma. Lanza un Error legible si falla. */
const pedir = async (ruta, parametros = {}, { signal } = {}) => {
  const params = new URLSearchParams({ api_key: API_KEY, language: IDIOMA, ...parametros });
  const respuesta = await fetch(`${BASE_URL}${ruta}?${params}`, { signal });
  if (!respuesta.ok) throw new Error(`TMDB respondió con un error (${respuesta.status}).`);
  return respuesta.json();
};

// --- Búsqueda ---

const aTitulo = (item) => {
  const esPelicula = item.media_type === 'movie';
  return {
    tmdbId: item.id,
    titulo: esPelicula ? item.title : item.name,
    tipo: esPelicula ? 'Película' : 'Serie',
    anio: anioDe(esPelicula ? item.release_date : item.first_air_date),
    poster: urlImagen(item.poster_path) ?? POSTER_VACIO
  };
};

/**
 * Busca películas y series por título (en español). Devuelve como máximo 6 resultados.
 * Lanza un Error si TMDB no responde, para que la interfaz pueda mostrarlo.
 */
export const buscarTitulos = async (consulta, { signal } = {}) => {
  if (!consulta || consulta.trim().length < LONGITUD_MIN_BUSQUEDA) return [];
  const { results = [] } = await pedir(
    '/search/multi',
    { query: consulta.trim(), include_adult: 'false' },
    { signal }
  );
  return results
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, MAX_RESULTADOS)
    .map(aTitulo);
};

// --- Ficha completa ---

const ESTADOS_SERIE = {
  'Returning Series': 'En emisión',
  Ended: 'Finalizada',
  Canceled: 'Cancelada',
  'In Production': 'En producción',
  Planned: 'Anunciada',
  Pilot: 'Piloto'
};

const aPlataformas = (proveedores = []) =>
  [...new Map(proveedores.map((p) => [p.provider_id, p])).values()] // sin repetidos
    .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99))
    .map((p) => ({ id: p.provider_id, nombre: p.provider_name, logo: urlImagen(p.logo_path, 'w92') }));

/** Dónde verla en España: suscripción, alquiler y compra (datos de JustWatch vía TMDB). */
const aDondeVer = (respuesta) => {
  const region = respuesta?.results?.[REGION];
  if (!region) return null;
  return {
    enlace: region.link,
    suscripcion: aPlataformas([...(region.flatrate || []), ...(region.free || []), ...(region.ads || [])]),
    alquiler: aPlataformas(region.rent),
    compra: aPlataformas(region.buy)
  };
};

/** Primer tráiler (o teaser) de YouTube; prefiere el doblado al español. */
const aTrailer = (videosEs = [], videosEn = []) => {
  const deYoutube = (lista) => lista.filter((v) => v.site === 'YouTube');
  const elegir = (lista) =>
    deYoutube(lista).find((v) => v.type === 'Trailer') || deYoutube(lista).find((v) => v.type === 'Teaser');
  const video = elegir(videosEs) || elegir(videosEn);
  return video ? `https://www.youtube.com/watch?v=${video.key}` : null;
};

/** Ficha normalizada de una película o serie. */
const aDetalles = (datos, tipo, { sinopsisAlternativa, videosEn }) => {
  const esSerie = tipo === 'Serie';
  const reparto = (datos.credits?.cast || []).slice(0, MAX_REPARTO).map((p) => ({
    nombre: p.name,
    personaje: p.character,
    foto: urlImagen(p.profile_path, 'w185')
  }));
  const direccion = esSerie
    ? (datos.created_by || []).map((p) => p.name)
    : (datos.credits?.crew || []).filter((p) => p.job === 'Director').map((p) => p.name);
  const proximo = datos.next_episode_to_air;

  return {
    tmdbId: datos.id,
    tipo,
    titulo: esSerie ? datos.name : datos.title,
    tituloOriginal: esSerie ? datos.original_name : datos.original_title,
    anio: anioDe(esSerie ? datos.first_air_date : datos.release_date),
    poster: urlImagen(datos.poster_path) ?? POSTER_VACIO,
    fondo: urlImagen(datos.backdrop_path, 'w780'),
    lema: datos.tagline || '',
    sinopsis: datos.overview || sinopsisAlternativa || '',
    duracion: esSerie ? datos.episode_run_time?.[0] ?? null : datos.runtime || null,
    generos: (datos.genres || []).map((g) => g.name),
    valoracion: datos.vote_count > 0 ? Math.round(datos.vote_average * 10) / 10 : null,
    votos: datos.vote_count || 0,
    dondeVer: aDondeVer(datos['watch/providers']),
    trailer: aTrailer(datos.videos?.results, videosEn),
    reparto,
    direccion,
    // Solo películas
    coleccion: datos.belongs_to_collection
      ? { id: datos.belongs_to_collection.id, nombre: datos.belongs_to_collection.name }
      : null,
    // Solo series
    temporadas: esSerie ? datos.number_of_seasons : null,
    episodios: esSerie ? datos.number_of_episodes : null,
    estado: esSerie ? ESTADOS_SERIE[datos.status] ?? datos.status : null,
    proximoEpisodio: proximo
      ? { fecha: proximo.air_date, temporada: proximo.season_number, episodio: proximo.episode_number, nombre: proximo.name }
      : null
  };
};

const cacheDetalles = new Map();
const cacheColecciones = new Map();

/**
 * Ficha completa de un título ({ tmdbId, tipo }). Se guarda en memoria para no
 * repetir peticiones al volver a abrirla.
 */
export const obtenerDetalles = async ({ tmdbId, tipo }, { signal } = {}) => {
  const clave = `${tipo}-${tmdbId}`;
  if (cacheDetalles.has(clave)) return cacheDetalles.get(clave);

  const ruta = `/${tipoTmdb(tipo)}/${tmdbId}`;
  const datos = await pedir(ruta, { append_to_response: 'credits,videos,watch/providers' }, { signal });

  // Sin sinopsis o tráiler en español: se usa la versión en inglés
  let alternativa = {};
  if (!datos.overview || !(datos.videos?.results || []).length) {
    const ingles = await pedir(ruta, { language: 'en-US', append_to_response: 'videos' }, { signal });
    alternativa = { sinopsisAlternativa: ingles.overview, videosEn: ingles.videos?.results };
  }

  const detalles = aDetalles(datos, tipo, alternativa);
  cacheDetalles.set(clave, detalles);
  return detalles;
};

// Géneros de series que TMDB junta en uno: se separan para que cuadren con los de películas
const GENEROS_COMBINADOS = {
  10759: ['Acción', 'Aventura'],
  10765: ['Ciencia ficción', 'Fantasía'],
  10768: ['Bélica', 'Política']
};

/**
 * Lo mínimo para las estadísticas: duración en minutos (de la película o de un episodio)
 * y géneros. Una sola petición, sin reparto ni vídeos.
 */
export const obtenerFichaBasica = async ({ tmdbId, tipo }, { signal } = {}) => {
  const datos = await pedir(`/${tipoTmdb(tipo)}/${tmdbId}`, {}, { signal });
  const generos = (datos.genres || []).flatMap((g) => GENEROS_COMBINADOS[g.id] ?? [g.name]);
  return {
    // Muchas series nuevas no traen `episode_run_time`: se usa la del último episodio emitido
    duracion:
      tipo === 'Serie'
        ? datos.episode_run_time?.[0] || datos.last_episode_to_air?.runtime || null
        : datos.runtime || null,
    generos: [...new Set(generos)]
  };
};

const cacheSeries = new Map();

/**
 * Lo necesario para seguir una serie: temporadas con su número de episodios
 * ([{ numero, nombre, episodios }], sin especiales), estado ("En emisión"...) y
 * el próximo episodio que se emitirá ({ fecha, temporada, episodio } o null).
 */
export const obtenerInfoSerie = async (tmdbId, { signal } = {}) => {
  if (cacheSeries.has(tmdbId)) return cacheSeries.get(tmdbId);
  const datos = await pedir(`/tv/${tmdbId}`, {}, { signal });
  const proximo = datos.next_episode_to_air;
  const info = {
    temporadas: (datos.seasons || [])
      .filter((t) => t.season_number > 0 && t.episode_count > 0)
      .map((t) => ({ numero: t.season_number, nombre: t.name, episodios: t.episode_count }))
      .sort((a, b) => a.numero - b.numero),
    estado: ESTADOS_SERIE[datos.status] ?? datos.status ?? null,
    proximoEpisodio: proximo
      ? { fecha: proximo.air_date, temporada: proximo.season_number, episodio: proximo.episode_number }
      : null
  };
  cacheSeries.set(tmdbId, info);
  return info;
};

/** Películas de una saga (colección de TMDB), en orden de estreno; las no estrenadas al final. */
export const obtenerColeccion = async (id, { signal } = {}) => {
  if (cacheColecciones.has(id)) return cacheColecciones.get(id);

  const datos = await pedir(`/collection/${id}`, {}, { signal });
  const coleccion = {
    id: datos.id,
    nombre: datos.name,
    partes: (datos.parts || [])
      .map((p) => ({
        tmdbId: p.id,
        tipo: 'Película',
        titulo: p.title,
        anio: anioDe(p.release_date),
        estreno: p.release_date || '',
        poster: urlImagen(p.poster_path) ?? POSTER_VACIO
      }))
      .sort((a, b) => (a.estreno || '9999').localeCompare(b.estreno || '9999'))
  };
  cacheColecciones.set(id, coleccion);
  return coleccion;
};
