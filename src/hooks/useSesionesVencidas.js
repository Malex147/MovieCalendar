import { useEffect, useRef } from 'react';
import { marcarVencidasComoVistas } from '../services/sesiones';
import { sesionesVencidas } from '../lib/titulos';

/**
 * Guarda como vistas las sesiones a las que ya les ha llegado su hora.
 * La interfaz ya las trata como vistas al instante (ver estaVista); esto lo deja escrito
 * en Firestore para que el historial sea el mismo para todos. Si varias personas
 * tienen la app abierta, escriben lo mismo: no pasa nada.
 */
export function useSesionesVencidas(sesiones, ahora, activo = true) {
  const enviadas = useRef(new Set()); // no repetir la escritura de la misma sesión
  const clave = sesionesVencidas(sesiones, ahora)
    .map((s) => s.id)
    .join(',');

  useEffect(() => {
    if (!activo || !clave) return;
    const pendientes = clave.split(',').filter((id) => !enviadas.current.has(id));
    if (pendientes.length === 0) return;

    pendientes.forEach((id) => enviadas.current.add(id));
    marcarVencidasComoVistas(pendientes).catch((err) => {
      console.warn('No se pudieron pasar a vistas las sesiones vencidas:', err);
      pendientes.forEach((id) => enviadas.current.delete(id)); // reintentar en la próxima vuelta
    });
  }, [clave, activo]);
}
