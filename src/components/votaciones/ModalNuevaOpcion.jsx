import { useState } from 'react';
import { CalendarPlus } from '@phosphor-icons/react';
import Modal, { BotonCerrar, CabeceraModal } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import CalendarioMensual from '../formulario/CalendarioMensual';
import SelectorHora from '../formulario/SelectorHora';
import { BOTON_PRINCIPAL, BOTON_SECUNDARIO } from '../ui/estilos';
import { formatearDiaYHora, hoyISO, unirFechaHora } from '../../lib/fechas';
import { useUltimoValor } from '../../hooks/useUltimoValor';

/** Añadir otra fecha a una votación. Se abre cuando `votacion` no es null. */
export default function ModalNuevaOpcion({ votacion, onCerrar, onAnadir }) {
  const visible = useUltimoValor(votacion);

  return (
    <Modal abierto={Boolean(votacion)} onCerrar={onCerrar} className="max-w-sm p-6 max-h-[92vh] overflow-y-auto">
      {visible && <Contenido votacion={visible} onCerrar={onCerrar} onAnadir={onAnadir} />}
    </Modal>
  );
}

function Contenido({ votacion, onCerrar, onAnadir }) {
  const [dia, setDia] = useState(hoyISO());
  const [hora, setHora] = useState({ hora: '22', minuto: '00' });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const fechaHora = unirFechaHora(dia, hora.hora, hora.minuto);

  const anadir = async () => {
    setGuardando(true);
    setError('');
    try {
      await onAnadir(votacion, fechaHora);
      onCerrar();
    } catch (err) {
      setError(err.message || 'No se pudo añadir la fecha.');
      setGuardando(false);
    }
  };

  return (
    <>
      <BotonCerrar onClick={onCerrar} />
      <CabeceraModal
        icono={CalendarPlus}
        colorIcono="bg-sky-400/15 border-sky-400/30 text-sky-300"
        titulo="Añadir fecha"
        subtitulo={`Otra opción para «${votacion.datos.titulo}».`}
      />
      <CalendarioMensual valor={dia} onElegir={setDia} />
      <SelectorHora
        hora={hora.hora}
        minuto={hora.minuto}
        onCambiar={(cambios) => setHora((actual) => ({ ...actual, ...cambios }))}
        onListo={anadir}
      />
      <MensajeError className="mt-3">{error}</MensajeError>
      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <button type="button" onClick={onCerrar} disabled={guardando} className={BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button
          type="button"
          onClick={anadir}
          disabled={guardando}
          className={`text-xs py-2.5 px-3 rounded-xl disabled:opacity-50 ${BOTON_PRINCIPAL}`}
        >
          {guardando ? (
            'Añadiendo...'
          ) : (
            <span className="inline-block first-letter:uppercase">{formatearDiaYHora(fechaHora)}</span>
          )}
        </button>
      </div>
    </>
  );
}
