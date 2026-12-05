import { useState } from 'react';
import { CalendarPlus, SpinnerGap } from '@phosphor-icons/react';
import Modal, { CabeceraModal } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import { BOTON_PRINCIPAL, BOTON_SECUNDARIO } from '../ui/estilos';
import {
  avisoCalendarioRespondido,
  marcarAvisoCalendarioRespondido,
  useCalendario
} from '../../hooks/useCalendario';

/**
 * La primera vez (en cada dispositivo) ofrece vincular Google Calendar, como el aviso de
 * notificaciones. No sale si ya está vinculado. Solo se muestra cuando `activo` (p. ej. tras
 * cerrar el aviso de notificaciones, para no enseñar dos popups a la vez).
 */
export default function AvisoCalendario({ usuario, activo }) {
  const { estado, vincular } = useCalendario(usuario);
  const [respondido, setRespondido] = useState(avisoCalendarioRespondido);
  const [vinculando, setVinculando] = useState(false);
  const [error, setError] = useState('');

  const abierto = activo && !respondido && estado === 'desvinculado';

  const cerrar = () => {
    marcarAvisoCalendarioRespondido();
    setRespondido(true);
  };

  const aceptar = async () => {
    setVinculando(true);
    setError('');
    try {
      await vincular();
      cerrar();
    } catch (err) {
      console.error(err);
      setError('No se pudo vincular. Puedes hacerlo luego desde tu perfil.');
      setVinculando(false);
    }
  };

  return (
    <Modal abierto={abierto} onCerrar={cerrar}>
      <CabeceraModal
        icono={CalendarPlus}
        colorIcono="bg-sky-400/15 border-sky-400/30 text-sky-300"
        titulo="¿Lo llevamos a tu calendario?"
        subtitulo="Vincula tu Google Calendar y las sesiones a las que te apuntes aparecerán ahí solas. Puedes desvincularlo cuando quieras desde tu perfil."
      />
      <MensajeError className="mt-4">{error}</MensajeError>
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button type="button" onClick={cerrar} disabled={vinculando} className={BOTON_SECUNDARIO}>
          Ahora no
        </button>
        <button
          type="button"
          onClick={aceptar}
          disabled={vinculando}
          className={`text-xs py-2.5 px-4 rounded-xl disabled:opacity-50 ${BOTON_PRINCIPAL}`}
        >
          {vinculando && <SpinnerGap className="w-3.5 h-3.5 animate-spin" />}
          <span>Vincular</span>
        </button>
      </div>
    </Modal>
  );
}
