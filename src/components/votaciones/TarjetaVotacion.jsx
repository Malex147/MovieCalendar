import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  CheckSquareOffset,
  Crown,
  Plus,
  Sparkle,
  SpinnerGap,
  Trash,
  UserCircle,
  X
} from '@phosphor-icons/react';
import BotonDetalles from '../detalles/BotonDetalles';
import MensajeError from '../ui/MensajeError';
import { formatearDiaYHora } from '../../lib/fechas';
import { mismoNombre } from '../../lib/nombres';
import { etiquetaEpisodios } from '../../lib/series';
import { opcionesGanadoras, opcionesOrdenadas, totalVotantes } from '../../lib/votaciones';

/**
 * Votación de fecha: cada opción con sus votos. Todos votan las que les vengan bien;
 * quien la propuso puede añadir/quitar opciones, fijar la fecha o cancelarla.
 */
export default function TarjetaVotacion({
  votacion,
  usuarioActual,
  ahora,
  esAutor,
  acciones,
  onAnadirOpcion,
  onCancelar,
  onVerDetalles
}) {
  const [ocupado, setOcupado] = useState(null); // id de la opción (o 'fijar:id') en curso
  const [confirmandoFijar, setConfirmandoFijar] = useState(null);
  const [error, setError] = useState('');

  const { datos } = votacion;
  const opciones = opcionesOrdenadas(votacion);
  const ganadoras = opcionesGanadoras(opciones);
  const votantes = totalVotantes(opciones);
  const episodios = etiquetaEpisodios(datos);
  // Si ya pasaron todas, no se puede fijar ninguna: hay que añadir otra fecha o cancelarla
  const todasPasadas = opciones.length > 0 && opciones.every((o) => o.fechaHora <= ahora);

  const ejecutar = async (clave, accion) => {
    setOcupado(clave);
    setError('');
    try {
      await accion();
    } catch (err) {
      console.error(err);
      setError(err.message || 'No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="rounded-3xl overflow-hidden bg-zinc-900/80 border border-sky-400/25 shadow-2xl"
    >
      <div className="flex gap-3.5 p-3.5 sm:p-5">
        <BotonDetalles titulo={datos} onVerDetalles={onVerDetalles} className="shrink-0 self-start rounded-2xl">
          <img src={datos.poster} alt={datos.titulo} className="w-16 sm:w-20 aspect-[2/3] object-cover rounded-2xl ring-1 ring-white/15" />
        </BotonDetalles>

        <div className="flex-1 min-w-0">
          <p className="inline-flex items-center gap-1 font-mono-ticket text-[10px] uppercase tracking-wider text-sky-300">
            <CheckSquareOffset weight="bold" className="w-3.5 h-3.5" /> Votando fecha
          </p>
          <h2 className="font-editorial text-xl sm:text-2xl text-white leading-tight line-clamp-2">
            <BotonDetalles titulo={datos} onVerDetalles={onVerDetalles} className="hover:underline underline-offset-4 decoration-1">
              {datos.titulo}
            </BotonDetalles>
          </h2>
          {episodios && <p className="font-mono-ticket text-[11px] font-bold text-fuchsia-300">{episodios}</p>}
          <p className="flex items-center gap-1.5 mt-1 text-[11px] text-zinc-400">
            <UserCircle weight="duotone" className="w-4 h-4 text-rose-400 shrink-0" />
            Propone <strong className="text-zinc-200">{votacion.autor}</strong>
            <span className="text-zinc-600">·</span>
            {votantes} {votantes === 1 ? 'persona ha votado' : 'personas han votado'}
          </p>
          {datos.nota && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-amber-200/90 max-w-full">
              <Sparkle weight="fill" className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{datos.nota}</span>
            </p>
          )}
        </div>
      </div>

      <ul className="px-3.5 sm:px-5 pb-3 space-y-2 list-none">
        {opciones.map((opcion) => {
          const yoVoto = opcion.votantes.some((n) => mismoNombre(n, usuarioActual));
          const pasada = opcion.fechaHora <= ahora;
          const ganadora = ganadoras.includes(opcion.id);
          const confirmando = confirmandoFijar === opcion.id;

          return (
            <li
              key={opcion.id}
              className={`rounded-2xl border p-2.5 transition-colors ${
                ganadora ? 'border-sky-400/50 bg-sky-400/10' : 'border-white/10 bg-zinc-950/60'
              } ${pasada ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => ejecutar(opcion.id, () => acciones.alternarVoto(votacion, opcion.id))}
                  disabled={pasada || ocupado !== null}
                  aria-pressed={yoVoto}
                  aria-label={`${yoVoto ? 'Quitar mi voto de' : 'Me viene bien'} ${formatearDiaYHora(opcion.fechaHora)}`}
                  className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-lg border transition cursor-pointer disabled:cursor-not-allowed ${
                    yoVoto ? 'bg-sky-400 border-sky-400 text-zinc-950' : 'border-white/20 text-transparent hover:border-sky-400/60'
                  }`}
                >
                  {ocupado === opcion.id ? (
                    <SpinnerGap className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                  ) : (
                    <Check weight="bold" className="w-4 h-4" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="flex items-center gap-1.5 text-sm text-white font-semibold">
                    <span className="inline-block first-letter:uppercase">{formatearDiaYHora(opcion.fechaHora)}</span>
                    {ganadora && <Crown weight="fill" className="w-3.5 h-3.5 text-amber-300" aria-label="Más votada" />}
                    {pasada && <span className="font-mono-ticket text-[10px] text-zinc-500 font-normal">pasada</span>}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate" title={opcion.votantes.join(', ')}>
                    {opcion.total === 0 ? 'Nadie todavía' : opcion.votantes.join(', ')}
                  </p>
                </div>

                <span className="font-mono-ticket text-sm font-bold text-sky-200 shrink-0">{opcion.total}</span>

                {esAutor && !confirmando && (
                  <div className="flex items-center gap-1 shrink-0">
                    {!pasada && (
                      <button
                        type="button"
                        onClick={() => setConfirmandoFijar(opcion.id)}
                        disabled={ocupado !== null}
                        className="font-mono-ticket text-[11px] font-bold px-2.5 py-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-zinc-950 hover:opacity-95 transition cursor-pointer disabled:opacity-50"
                      >
                        Fijar
                      </button>
                    )}
                    {opciones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => ejecutar(`quitar:${opcion.id}`, () => acciones.borrarOpcion(votacion, opcion.id))}
                        disabled={ocupado !== null}
                        aria-label={`Quitar la opción ${formatearDiaYHora(opcion.fechaHora)}`}
                        className="p-1.5 rounded-full text-zinc-500 hover:text-rose-400 hover:bg-white/5 transition cursor-pointer"
                      >
                        <X weight="bold" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Confirmación de fijar: se crea la sesión con quienes votaron esta opción */}
              {confirmando && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                  <p className="text-xs text-zinc-300">
                    ¿Fijar esta fecha?{' '}
                    {opcion.total > 0 && <span className="text-zinc-400">Quedarán apuntados quienes la votaron.</span>}
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmandoFijar(null)}
                      className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => ejecutar(`fijar:${opcion.id}`, () => acciones.fijar(votacion, opcion.id))}
                      disabled={ocupado !== null}
                      className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-400 text-zinc-950 hover:bg-emerald-300 cursor-pointer disabled:opacity-60"
                    >
                      {ocupado === `fijar:${opcion.id}` && <SpinnerGap className="w-3.5 h-3.5 animate-spin" />}
                      Sí, fijar
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {todasPasadas && (
        <p className="mx-3.5 sm:mx-5 mb-3 px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-100">
          {esAutor
            ? 'Todas las fechas propuestas ya han pasado. Añade otra fecha o cancela la votación.'
            : `Todas las fechas propuestas ya han pasado. ${votacion.autor} tiene que añadir otra o cancelarla.`}
        </p>
      )}

      <MensajeError className="mx-3.5 sm:mx-5 mb-3">{error}</MensajeError>

      {esAutor && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-5 py-3 border-t border-white/10 bg-black/20">
          <button
            type="button"
            onClick={() => onAnadirOpcion(votacion)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-dashed border-sky-400/50 text-sky-200 hover:bg-sky-400/10 transition cursor-pointer"
          >
            <Plus weight="bold" className="w-3.5 h-3.5" /> Añadir fecha
          </button>
          <button
            type="button"
            onClick={() => onCancelar(votacion)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full text-zinc-400 hover:text-rose-300 hover:bg-white/5 transition cursor-pointer"
          >
            <Trash weight="bold" className="w-3.5 h-3.5" /> Cancelar votación
          </button>
        </div>
      )}
    </motion.article>
  );
}
