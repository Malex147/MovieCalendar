import { useEffect, useState } from 'react';
import { ahoraFechaHora } from '../lib/fechas';

const CADA_MS = 30 * 1000;

/** Momento actual ("YYYY-MM-DDTHH:mm"), actualizado cada 30 s y al volver a la app. */
export function useAhora() {
  const [ahora, setAhora] = useState(ahoraFechaHora);

  useEffect(() => {
    const actualizar = () => setAhora(ahoraFechaHora());
    const intervalo = setInterval(actualizar, CADA_MS);
    // En el móvil el temporizador se pausa en segundo plano: al volver, actualizar ya
    document.addEventListener('visibilitychange', actualizar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', actualizar);
    };
  }, []);

  return ahora;
}
