import { useEffect, useState } from 'react';
import { obtenerColeccion, obtenerDetalles } from '../services/tmdb';
import { claveTitulo } from '../lib/titulos';

/**
 * Ficha de TMDB de un título ({ tmdbId, tipo }) y, si pertenece a una saga, su colección.
 * Mientras carga devuelve los datos de la clave anterior como no válidos (`cargando: true`).
 */
export function useDetallesTitulo(titulo) {
  const clave = titulo ? claveTitulo(titulo) : null;
  const [estado, setEstado] = useState({ clave: null, detalles: null, coleccion: null, error: '' });

  useEffect(() => {
    if (!titulo?.tmdbId) return undefined;
    const controlador = new AbortController();
    const { signal } = controlador;

    (async () => {
      try {
        const detalles = await obtenerDetalles(titulo, { signal });
        // La saga es secundaria: si falla, la ficha se muestra igual
        const coleccion = detalles.coleccion
          ? await obtenerColeccion(detalles.coleccion.id, { signal }).catch(() => null)
          : null;
        setEstado({ clave, detalles, coleccion, error: '' });
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Error cargando la ficha de TMDB:', err);
        setEstado({ clave, detalles: null, coleccion: null, error: 'No se pudo cargar la ficha. Inténtalo de nuevo.' });
      }
    })();

    return () => controlador.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` identifica el título
  }, [clave]);

  const listo = estado.clave === clave;
  return {
    detalles: listo ? estado.detalles : null,
    coleccion: listo ? estado.coleccion : null,
    error: listo ? estado.error : '',
    cargando: Boolean(clave) && !listo
  };
}
