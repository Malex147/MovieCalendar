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
   * Vincula y abre Google Calendar para suscribirse. La pestaña se abre en blanco dentro
   * del clic (para que el navegador no la bloquee) y solo se lleva a Google cuando el token
   * ya está guardado: si no se guarda, se cierra y Google nunca ve una URL que no funciona.
   */
  const vincular = async () => {
    const token = vinculo.token || nuevoToken();
    const ventana = window.open('', '_blank');
    if (ventana) ventana.opener = null; // como 'noopener', pero conservando la referencia
    try {
      if (!vinculo.token) await guardarVinculo(usuario.uid, token);
    } catch (err) {
      ventana?.close();
      throw err;
    }
    marcarAvisoCalendarioRespondido();
    const enlace = enlaceGoogleDeToken(token);
    if (ventana) ventana.location.href = enlace;
    else window.open(enlace, '_blank', 'noopener'); // si se bloqueó la pestaña en blanco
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
