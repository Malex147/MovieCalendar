import { useEffect, useRef } from 'react';
import { obtenerFichaBasica } from '../services/tmdb';
import { guardarFichaBasica } from '../services/sesiones';

/**
 * Completa las sesiones (pendientes y vistas) sin duración ni géneros: los pide a TMDB
 * (uno a uno) y los deja guardados en Firestore, así cada título se consulta una sola vez
 * para todo el grupo. Si varias personas lo hacen a la vez escriben lo mismo: no pasa nada.
 */
export function useFichasSesiones(sesiones, activo = true) {
  const intentadas = useRef(new Set()); // no repetir en esta sesión de la app, ni si falla
  const clave = sesiones
    .filter((s) => s.tmdbId && !Array.isArray(s.generos))
    .map((s) => s.id)
    .join(',');

  useEffect(() => {
    if (!activo || !clave) return undefined;
    const pendientes = sesiones.filter((s) => clave.split(',').includes(s.id) && !intentadas.current.has(s.id));
    if (pendientes.length === 0) return undefined;

    const controlador = new AbortController();
    (async () => {
      for (const sesion of pendientes) {
        if (controlador.signal.aborted) return;
        intentadas.current.add(sesion.id);
        try {
          const ficha = await obtenerFichaBasica(sesion, { signal: controlador.signal });
          await guardarFichaBasica(sesion.id, ficha);
        } catch (err) {
          if (err.name === 'AbortError') {
            intentadas.current.delete(sesion.id);
            return;
          }
          console.warn(`No se pudo completar la ficha de «${sesion.titulo}»:`, err);
        }
      }
    })();
    return () => controlador.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` resume qué falta
  }, [clave, activo]);
}
