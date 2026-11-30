import { motion, AnimatePresence } from 'framer-motion';
import { CaretRight, FolderSimple, FolderOpen, PencilSimple, Plus, Trash, DownloadSimple } from '@phosphor-icons/react';
import GrupoPorVer from './GrupoPorVer';

const MAX_MINIATURAS = 5;
const BOTON_ACCION = 'p-2 rounded-full text-zinc-400 hover:bg-white/10 transition cursor-pointer';
const ZONA_SOLTAR =
  'flex items-center justify-center gap-2 min-h-[76px] text-sm text-center px-4 border-2 border-dashed rounded-2xl';

/**
 * Carpeta desplegable de "Por ver". Plegada muestra una tira de pósters; desplegada, sus títulos.
 * Sin `carpeta` representa el apartado "Sin carpeta" (no se puede renombrar ni borrar).
 * Mientras se arrastra un título, también las plegadas y las vacías aceptan que se suelte en ellas.
 */
export default function CarpetaPorVer({
  carpeta,
  ids,
  recienLlegados,
  porId,
  plegada,
  arrastrando,
  onAlternar,
  onAnadir,
  onRenombrar,
  onBorrar,
  ...propsGrupo
}) {
  const nombre = carpeta?.nombre ?? 'Sin carpeta';
  const Icono = plegada ? FolderSimple : FolderOpen;
  const idContenido = `carpeta-${carpeta?.id ?? 'sin'}`;
  const miniaturas = ids.slice(0, MAX_MINIATURAS).map((id) => porId.get(id)).filter(Boolean);

  const zonaSoltar = (
    <p className={`${ZONA_SOLTAR} border-amber-400/50 bg-amber-400/5 text-amber-200`}>
      <DownloadSimple weight="bold" className="w-4 h-4 shrink-0" />
      Suelta aquí para moverla a «{nombre}»
    </p>
  );

  return (
    <section
      className={`rounded-3xl border bg-zinc-900/40 transition-colors ${
        arrastrando ? 'border-white/20' : 'border-white/10'
      }`}
    >
      <header className="flex items-center gap-2 p-2 pr-3">
        <button
          type="button"
          onClick={onAlternar}
          aria-expanded={!plegada}
          aria-controls={idContenido}
          className="flex-1 min-w-0 flex items-center gap-3 p-2 rounded-2xl hover:bg-white/5 text-left transition cursor-pointer"
        >
          <CaretRight
            weight="bold"
            className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform ${plegada ? '' : 'rotate-90'}`}
          />
          <Icono weight="duotone" className={`w-6 h-6 shrink-0 ${carpeta ? 'text-amber-400' : 'text-zinc-500'}`} />
          <span className="min-w-0">
            <span className="block font-editorial text-2xl text-white leading-tight truncate">{nombre}</span>
            <span className="block font-mono-ticket text-[10px] uppercase tracking-wider text-zinc-500">
              {ids.length} {ids.length === 1 ? 'título' : 'títulos'}
            </span>
          </span>

          {/* Plegada: vista previa de lo que contiene */}
          {plegada && miniaturas.length > 0 && (
            <span className="hidden sm:flex -space-x-3 ml-auto pl-2" aria-hidden="true">
              {miniaturas.map((p) => (
                <img key={p.id} src={p.poster} alt="" className="w-8 h-12 object-cover rounded-md ring-2 ring-zinc-900" />
              ))}
            </span>
          )}
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onAnadir}
            title={`Añadir a «${nombre}»`}
            aria-label={`Añadir título a ${nombre}`}
            className={`${BOTON_ACCION} hover:text-white`}
          >
            <Plus weight="bold" className="w-4 h-4" />
          </button>
          {carpeta && (
            <>
              <button
                type="button"
                onClick={() => onRenombrar(carpeta)}
                title="Renombrar carpeta"
                aria-label={`Renombrar carpeta ${nombre}`}
                className={`${BOTON_ACCION} hover:text-amber-300`}
              >
                <PencilSimple weight="bold" className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onBorrar(carpeta)}
                title="Borrar carpeta"
                aria-label={`Borrar carpeta ${nombre}`}
                className={`${BOTON_ACCION} hover:text-rose-400`}
              >
                <Trash weight="bold" className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Plegada durante un arrastre: solo la zona para soltar (y lo que se suelte encima) */}
      {plegada && arrastrando && (
        <div className="px-3 pb-4 sm:px-4">
          <GrupoPorVer
            ids={ids}
            visibles={recienLlegados}
            porId={porId}
            marcador={zonaSoltar}
            compactas
            className="!grid-cols-1 min-h-[76px] content-center"
            {...propsGrupo}
          />
        </div>
      )}

      <AnimatePresence initial={false}>
        {!plegada && (
          <motion.div
            id={idContenido}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-4 sm:px-4">
              <GrupoPorVer
                ids={ids}
                porId={porId}
                marcador={
                  arrastrando ? (
                    zonaSoltar
                  ) : (
                    <p className={`${ZONA_SOLTAR} border-white/10 text-zinc-500`}>
                      Carpeta vacía. Añade títulos con + o arrastra aquí los que quieras.
                    </p>
                  )
                }
                {...propsGrupo}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
