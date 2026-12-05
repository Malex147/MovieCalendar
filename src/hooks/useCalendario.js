import { useEffect, useState } from 'react';
import {
  borrarVinculo,
  enlaceGoogleDeToken,
  guardarVinculo,
  nuevoToken,
  suscribirAVinculo,
  urlCalendario
} from '../services/calendario';

const CLAVE_AVISO = 'salaPrivada.avisoCalendario';

/** Si este dispositivo ya respondió al aviso inicial del calendario. */
export const avisoCalendarioRespondido = () => {
  try {
    return Boolean(localStorage.getItem(CLAVE_AVISO));
  } catch {
    return false;
  }
};

export const marcarAvisoCalendarioRespondido = () => {
  try {
    localStorage.setItem(CLAVE_AVISO, 'respondido');
  } catch {
    // sin almacenamiento: se volverá a preguntar, no es grave
  }
};

/**
 * Estado de la vinculación del calendario del usuario y acciones.
 * estado: 'cargando' | 'vinculado' | 'desvinculado' | 'error'
 */
export function useCalendario(usuario) {
  const [vinculo, setVinculo] = useState({ uid: null, token: null, error: '' });

  useEffect(
    () =>
      suscribirAVinculo(
        usuario.uid,
        (token) => setVinculo({ uid: usuario.uid, token, error: '' }),
        (error) => setVinculo({ uid: usuario.uid, token: null, error: error.message })
      ),
    [usuario.uid]
  );

  const listo = vinculo.uid === usuario.uid;
  const estado = !listo ? 'cargando' : vinculo.error ? 'error' : vinculo.token ? 'vinculado' : 'desvinculado';

  /**
   * Vincula y abre Google Calendar para suscribirse. La ventana se abre antes de guardar
   * (dentro del clic) para que el navegador no la bloquee; Google pide la URL más tarde.
   */
  const vincular = async () => {
    const token = vinculo.token || nuevoToken();
    window.open(enlaceGoogleDeToken(token), '_blank', 'noopener');
    marcarAvisoCalendarioRespondido();
    if (!vinculo.token) await guardarVinculo(usuario.uid, token);
  };

  /** Desvincula: el enlace deja de funcionar (el calendario hay que quitarlo también en Google). */
  const desvincular = () => borrarVinculo(usuario.uid);

  return {
    estado,
    error: vinculo.error,
    url: vinculo.token ? urlCalendario(vinculo.token) : null,
    vincular,
    desvincular
  };
}
