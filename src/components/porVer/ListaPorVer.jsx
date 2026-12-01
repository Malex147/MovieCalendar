import { useState } from 'react';
import { Reorder } from 'framer-motion';
import { BookmarkSimple, FolderSimplePlus, Plus } from '@phosphor-icons/react';
import CarpetaPorVer from './CarpetaPorVer';
import SeriesEnCurso from './SeriesEnCurso';
import GrupoPorVer from './GrupoPorVer';
import ModalNombreCarpeta from './ModalNombreCarpeta';
import ModalMoverCarpeta from './ModalMoverCarpeta';
import EstadoVacio from '../ui/EstadoVacio';
import MensajeError from '../ui/MensajeError';
import ModalConfirmacion from '../ui/ModalConfirmacion';
import { ordenarCarpetas } from '../../services/carpetas';
import { CLAVE_SIN_CARPETA } from '../../services/porVer';
import { useCarpetasPlegadas } from '../../hooks/useCarpetasPlegadas';
import { useTableroPorVer } from '../../hooks/useTableroPorVer';

const textosBorrarCarpeta = (n) => ({
  titulo: '¿Borrar esta carpeta?',
  subtitulo:
    n > 0
      ? `${n === 1 ? 'Su título pasará' : `Sus ${n} títulos pasarán`} a «Sin carpeta»; no se borra ninguno.`
      : 'Está vacía.',
  cancelar: 'Mantener',
  confirmar: 'Sí, borrar',
  procesando: 'Borrando...',
  error: 'No se pudo borrar la carpeta. Inténtalo de nuevo.'
});

/**
 * Vista "Por ver": arriba las series que el grupo está siguiendo y debajo los títulos
 * sin fecha, organizados en carpetas desplegables (se ordenan arrastrando).
 * `series`: { enCurso, acciones, error, onProgramar } para "Series en curso".
 */
export default function ListaPorVer({
  pendientes,
  carpetas,
  acciones,
  usuarioActual,
  onAnadir,
  onProgramar,
  onQuitar,
  onVerDetalles,
  series
}) {
  const { estaPlegada, alternar } = useCarpetasPlegadas();
  const [modalNombre, setModalNombre] = useState(null); // null | { modo: 'crear' } | { modo: 'renombrar', carpeta }
  const [carpetaABorrar, setCarpetaABorrar] = useState(null);
  const [pendienteAMover, setPendienteAMover] = useState(null);

  const carpetasOrdenadas = ordenarCarpetas(carpetas);
  const tablero = useTableroPorVer(pendientes, carpetas, acciones.guardarDisposicion);
  const { disposicion, porId, arrastrando } = tablero;

  // Props comunes a todas las tarjetas
  const propsTarjeta = {
    porId,
    usuarioActual,
    onAlternarInteres: acciones.alternarInteres,
    onMarcarVisto: acciones.marcarVisto,
    onMover: setPendienteAMover,
    onProgramar,
    onQuitar,
    onVerDetalles,
    onEmpezarArrastre: tablero.empezarArrastre,
    onSoltar: tablero.soltar
  };

  /** Props de la carpeta `clave` (id de carpeta o CLAVE_SIN_CARPETA). */
  const propsCarpeta = (clave) => ({
    ids: disposicion[clave] || [],
    recienLlegados: tablero.recienLlegados(clave),
    plegada: estaPlegada(clave),
    arrastrando,
    onAlternar: () => alternar(clave),
    onReordenar: (ids) => tablero.reordenar(clave, ids),
    ...propsTarjeta
  });

  const idsSinCarpeta = disposicion[CLAVE_SIN_CARPETA];

  const guardarNombre = (nombre, { modo, carpeta }) =>
    modo === 'crear' ? acciones.nuevaCarpeta(nombre) : acciones.cambiarNombreCarpeta(carpeta.id, nombre);

  const hayCarpetas = carpetas.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-400">
          {pendientes.length} {pendientes.length === 1 ? 'título' : 'títulos'}
          {pendientes.length > 1 &&
            (hayCarpetas ? ' · arrastra por el asa para ordenar o cambiar de carpeta' : ' · arrastra por el asa para ordenarlos')}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalNombre({ modo: 'crear' })}
            className="inline-flex items-center gap-1.5 font-mono-ticket text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 px-3.5 py-2 rounded-full transition cursor-pointer"
          >
            <FolderSimplePlus weight="bold" className="w-3.5 h-3.5 text-amber-400" />
            Nueva carpeta
          </button>
          <button
            type="button"
            onClick={() => onAnadir(null)}
            className="inline-flex items-center gap-1.5 font-mono-ticket text-xs font-bold bg-white hover:bg-zinc-200 text-zinc-950 px-4 py-2 rounded-full transition cursor-pointer"
          >
            <Plus weight="bold" className="w-3.5 h-3.5" />
            Añadir
          </button>
        </div>
      </div>

      {series && (
        <SeriesEnCurso
          series={series.enCurso}
          acciones={series.acciones}
          error={series.error}
          onProgramar={series.onProgramar}
          onVerDetalles={onVerDetalles}
        />
      )}

      {pendientes.length === 0 && !hayCarpetas ? (
        <EstadoVacio
          icono={BookmarkSimple}
          titulo="Nada pendiente"
          texto="Apunta aquí las pelis y series que os apetece ver y organízalas en carpetas (sagas, géneros...). Cuando sepáis el día, las programáis en un clic."
          textoBoton="Añadir la primera"
          onAccion={() => onAnadir(null)}
        />
      ) : (
        <>
          <MensajeError>{tablero.error}</MensajeError>

          {/* El tablero permite arrastrar títulos de una carpeta a otra */}
          <Reorder.Board>
            {hayCarpetas ? (
              <div className="space-y-5">
                {carpetasOrdenadas.map((carpeta) => (
                  <CarpetaPorVer
                    key={carpeta.id}
                    carpeta={carpeta}
                    onAnadir={() => onAnadir(carpeta.id)}
                    onRenombrar={(c) => setModalNombre({ modo: 'renombrar', carpeta: c })}
                    onBorrar={setCarpetaABorrar}
                    {...propsCarpeta(carpeta.id)}
                  />
                ))}
                {/* "Sin carpeta" aparece si tiene algo o mientras se arrastra (para poder sacar títulos de las carpetas) */}
                {(idsSinCarpeta.length > 0 || arrastrando) && (
                  <CarpetaPorVer onAnadir={() => onAnadir(null)} {...propsCarpeta(CLAVE_SIN_CARPETA)} />
                )}
              </div>
            ) : (
              // Sin carpetas: la cuadrícula tal cual, sin cabeceras
              <GrupoPorVer
                ids={idsSinCarpeta}
                onReordenar={(ids) => tablero.reordenar(CLAVE_SIN_CARPETA, ids)}
                {...propsTarjeta}
              />
            )}
          </Reorder.Board>
        </>
      )}

      <ModalNombreCarpeta estado={modalNombre} onCerrar={() => setModalNombre(null)} onGuardar={guardarNombre} />

      <ModalMoverCarpeta
        pendiente={pendienteAMover}
        carpetas={carpetasOrdenadas}
        onCerrar={() => setPendienteAMover(null)}
        onMover={acciones.mover}
      />

      <ModalConfirmacion
        elemento={carpetaABorrar}
        onCerrar={() => setCarpetaABorrar(null)}
        onConfirmar={acciones.borrarCarpeta}
        textos={textosBorrarCarpeta(carpetaABorrar ? (disposicion[carpetaABorrar.id] || []).length : 0)}
      />
    </div>
  );
}
