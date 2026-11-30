import { useState } from 'react';
import { FolderSimplePlus, PencilSimple } from '@phosphor-icons/react';
import Modal, { BotonCerrar, CabeceraModal } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import { BOTON_PRINCIPAL, BOTON_SECUNDARIO, CAMPO_TEXTO, ETIQUETA_CAMPO } from '../ui/estilos';
import { LONGITUD_MAX_NOMBRE_CARPETA } from '../../services/carpetas';
import { useUltimoValor } from '../../hooks/useUltimoValor';

/**
 * Crear o renombrar una carpeta.
 * `estado`: null (cerrado), { modo: 'crear' } o { modo: 'renombrar', carpeta }.
 */
export default function ModalNombreCarpeta({ estado, onCerrar, onGuardar }) {
  const visible = useUltimoValor(estado);

  return (
    <Modal abierto={Boolean(estado)} onCerrar={onCerrar}>
      {visible && <Formulario estado={visible} onCerrar={onCerrar} onGuardar={onGuardar} />}
    </Modal>
  );
}

// Se monta al abrir, así que siempre empieza con el nombre actual (o vacío)
function Formulario({ estado, onCerrar, onGuardar }) {
  const renombrando = estado.modo === 'renombrar';
  const [nombre, setNombre] = useState(renombrando ? estado.carpeta.nombre : '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');
    try {
      await onGuardar(nombre, estado);
      onCerrar();
    } catch (err) {
      setError(err.message || 'No se pudo guardar la carpeta.');
      setGuardando(false);
    }
  };

  return (
    <>
      <BotonCerrar onClick={onCerrar} />
      <CabeceraModal
        icono={renombrando ? PencilSimple : FolderSimplePlus}
        colorIcono="bg-amber-400/15 border-amber-400/30 text-amber-300"
        titulo={renombrando ? 'Renombrar carpeta' : 'Nueva carpeta'}
        subtitulo="Por ejemplo: una saga, un género o «Para Halloween»."
      />

      <form onSubmit={guardar} className="mt-5 space-y-4">
        <label className="block">
          <span className={ETIQUETA_CAMPO}>Nombre</span>
          <input
            type="text"
            required
            autoFocus
            maxLength={LONGITUD_MAX_NOMBRE_CARPETA}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Saga Star Wars"
            className={`${CAMPO_TEXTO} focus:border-amber-400 px-4`}
          />
        </label>

        <MensajeError>{error}</MensajeError>

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onCerrar} disabled={guardando} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando || !nombre.trim()}
            className={`text-xs py-2.5 px-4 rounded-xl disabled:opacity-35 ${BOTON_PRINCIPAL}`}
          >
            {guardando ? 'Guardando...' : renombrando ? 'Guardar' : 'Crear carpeta'}
          </button>
        </div>
      </form>
    </>
  );
}
