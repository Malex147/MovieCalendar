import { useEffect, useState } from 'react';
import { obtenerInfoSerie } from '../services/tmdb';

const VACIO = { temporadas: [], estado: null, proximoEpisodio: null };

/**
 * Temporadas ({ numero, nombre, episodios }), estado y próximo episodio de una serie de TMDB.
 * Sin `tmdbId`, nada. Si TMDB falla, las temporadas quedan vacías y `error` lo indica.
 */
export function useInfoSerie(tmdbId) {
  const [estado, setEstado] = useState({ id: null, info: VACIO, error: '' });

  useEffect(() => {
    if (!tmdbId) return undefined;
    const controlador = new AbortController();
    obtenerInfoSerie(tmdbId, { signal: controlador.signal })
      .then((info) => setEstado({ id: tmdbId, info, error: '' }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setEstado({ id: tmdbId, info: VACIO, error: 'No se pudieron cargar las temporadas de TMDB.' });
      });
    return () => controlador.abort();
  }, [tmdbId]);

  const listo = estado.id === tmdbId;
  return {
    ...(listo ? estado.info : VACIO),
    error: listo ? estado.error : '',
    cargando: Boolean(tmdbId) && !listo
  };
}
