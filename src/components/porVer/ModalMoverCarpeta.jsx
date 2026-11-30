import { useState } from 'react';
import { FolderSimple } from '@phosphor-icons/react';
import Modal, { BotonCerrar, CabeceraModal } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import SelectorCarpeta from './SelectorCarpeta';
import { useUltimoValor } from '../../hooks/useUltimoValor';

/** Elegir a qué carpeta mover un título. Se abre cuando `pendiente` no es null. */
export default function ModalMoverCarpeta({ pendiente, carpetas, onCerrar, onMover }) {
  const visible = useUltimoValor(pendiente);

  return (
    <Modal abierto={Boolean(pendiente)} onCerrar={onCerrar}>
      {visible && <Contenido pendiente={visible} carpetas={carpetas} onCerrar={onCerrar} onMover={onMover} />}
    </Modal>
  );
}

function Contenido({ pendiente, carpetas, onCerrar, onMover }) {
  const [moviendo, setMoviendo] = useState(false);
  const [error, setError] = useState('');

  const mover = async (carpetaId) => {
    setMoviendo(true);
    setError('');
    try {
      await onMover(pendiente, carpetaId);
      onCerrar();
    } catch (err) {
      console.error(err);
      setError('No se pudo mover. Inténtalo de nuevo.');
      setMoviendo(false);
    }
  };

  return (
    <>
      <BotonCerrar onClick={onCerrar} />
      <CabeceraModal
        icono={FolderSimple}
        colorIcono="bg-amber-400/15 border-amber-400/30 text-amber-300"
        titulo="Mover a carpeta"
        subtitulo={`¿Dónde guardamos «${pendiente.titulo}»?`}
      />
      <div className="mt-5">
        <SelectorCarpeta carpetas={carpetas} valor={pendiente.carpetaId} onElegir={mover} deshabilitado={moviendo} />
      </div>
      {carpetas.length === 0 && (
        <p className="mt-3 text-xs text-zinc-500">Aún no hay carpetas: créalas con «Nueva carpeta».</p>
      )}
      <MensajeError className="mt-4">{error}</MensajeError>
    </>
  );
}
