import { motion } from 'framer-motion';
import { Television, FilmSlate, UserCircle, Sparkle, UsersThree } from '@phosphor-icons/react';
import BotonAsistencia from './BotonAsistencia';
import AccionesSesion from './AccionesSesion';
import BotonDetalles from '../detalles/BotonDetalles';
import { estaApuntado, mismoNombre } from '../../lib/nombres';
import { formatearDia, formatearDuracion, formatearHora } from '../../lib/fechas';
import { etiquetaEpisodios } from '../../lib/series';

/** Punto rojo que parpadea, como el piloto de "en directo". */
function PilotoEnDirecto() {
  return (
    <span className="relative flex w-2 h-2 shrink-0" aria-hidden="true">
      <span className="absolute inline-flex w-full h-full rounded-full bg-rose-400 opacity-75 animate-ping" />
      <span className="relative inline-flex w-2 h-2 rounded-full bg-rose-500" />
    </span>
  );
}

/**
 * Tarjeta estilo entrada de cine ("pase de sala") para la vista de lista.
 * `emision` ({ fin, progreso, minutosRestantes }) si se está viendo ahora mismo.
 */
export default function SessionCard({
  sesion,
  usuarioActual,
  onToggleAsistencia,
  onEliminar,
  onMarcarVista,
  onAnadirCalendario,
  onEditar,
  onVerDetalles,
  emision = null,
  index = 0
}) {
  const diaSemana = formatearDia(sesion.fechaHora, { weekday: 'short' }).toUpperCase();
  const diaNumero = formatearDia(sesion.fechaHora, { day: '2-digit', month: 'short' }).toUpperCase();
  const hora = formatearHora(sesion.fechaHora);

  const esSerie = sesion.tipo === 'Serie';
  const episodios = etiquetaEpisodios(sesion);
  const asistentes = sesion.asistentes || [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      className={`group relative flex flex-col sm:flex-row rounded-3xl overflow-hidden bg-zinc-900/80 border transition-colors shadow-2xl ${
        emision
          ? 'border-rose-500/60 ring-1 ring-rose-500/30 shadow-rose-500/10'
          : 'border-white/10 hover:border-white/25'
      }`}
    >
      {/* En emisión: barra de progreso en el borde inferior */}
      {emision && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1 bg-white/5 z-10"
          role="progressbar"
          aria-label="Progreso de la sesión"
          aria-valuenow={Math.round(emision.progreso * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-[width] duration-1000"
            style={{ width: `${Math.max(2, emision.progreso * 100)}%` }}
          />
        </div>
      )}
      <img
        src={sesion.poster}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-15 blur-2xl scale-125 pointer-events-none group-hover:opacity-25 transition-opacity"
      />

      {/* Parte principal */}
      <div className="relative flex-1 flex gap-3.5 sm:gap-5 p-3.5 sm:p-5">
        <div className="relative shrink-0 self-start">
          <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="block rounded-2xl">
            <img
              src={sesion.poster}
              alt={sesion.titulo}
              className="w-20 sm:w-28 h-30 sm:h-40 object-cover rounded-2xl shadow-xl ring-1 ring-white/15 group-hover:scale-[1.03] transition-transform duration-300"
            />
          </BotonDetalles>
          <span
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 font-mono-ticket text-[9px] sm:text-[10px] font-semibold uppercase px-2 sm:px-2.5 py-0.5 rounded-full shadow-md backdrop-blur-md ${
              esSerie
                ? 'bg-fuchsia-950/90 text-fuchsia-300 border border-fuchsia-400/30'
                : 'bg-amber-950/90 text-amber-300 border border-amber-400/30'
            }`}
          >
            {esSerie ? <Television weight="fill" className="w-3 h-3" /> : <FilmSlate weight="fill" className="w-3 h-3" />}
            {sesion.tipo}
          </span>
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            {emision && (
              <p className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mb-1.5 font-mono-ticket text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-rose-200 bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 rounded-full">
                <PilotoEnDirecto />
                En emisión
                <span className="font-normal normal-case tracking-normal text-rose-200/80">
                  · termina a las {formatearHora(emision.fin)} (quedan {formatearDuracion(emision.minutosRestantes) || '1 min'})
                </span>
              </p>
            )}
            <p className="font-mono-ticket text-[10px] sm:text-[11px] text-zinc-400 mb-1">
              {sesion.anio || 'ESTRENO'}
            </p>

            <h2 className="font-editorial text-xl sm:text-3xl text-white leading-tight line-clamp-2">
              <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="hover:underline underline-offset-4 decoration-1">
                {sesion.titulo}
              </BotonDetalles>
            </h2>

            {episodios && (
              <p className="mt-1.5">
                <span className="inline-flex items-center font-mono-ticket text-[11px] sm:text-xs font-bold text-fuchsia-200 bg-fuchsia-500/15 border border-fuchsia-400/30 px-2 py-0.5 rounded-full">{episodios}</span>
              </p>
            )}

            {sesion.nota && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-amber-200/90 bg-amber-400/10 border border-amber-400/20 px-2.5 sm:px-3 py-1 rounded-full max-w-full">
                <Sparkle weight="fill" className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{sesion.nota}</span>
              </div>
            )}

            {sesion.autor && (
              <div className="flex items-center gap-1.5 mt-2 text-[11px] sm:text-xs text-zinc-400">
                <UserCircle weight="duotone" className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">
                  Propone: <strong className="text-zinc-200 font-semibold">{sesion.autor}</strong>
                </span>
              </div>
            )}

            {sesion.editadoPor && (
              <p className="font-mono-ticket text-[10px] text-zinc-500 mt-1">
                Editado por {sesion.editadoPor}
              </p>
            )}
          </div>

          {/* Asistentes */}
          <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 font-mono-ticket text-[10px] uppercase text-zinc-400 mr-0.5">
                <UsersThree weight="duotone" className="w-3.5 h-3.5 text-emerald-400" />
                {asistentes.length}
              </span>

              {asistentes.length === 0 ? (
                <span className="text-[11px] text-zinc-500 italic">Nadie aún</span>
              ) : (
                asistentes.map((persona) => (
                  <span
                    key={persona}
                    className={`font-mono-ticket text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full border ${
                      mismoNombre(persona, usuarioActual)
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200 font-semibold'
                        : 'bg-white/5 border-white/10 text-zinc-300'
                    }`}
                  >
                    {persona}
                  </span>
                ))
              )}
            </div>

            <BotonAsistencia
              apuntado={estaApuntado(asistentes, usuarioActual)}
              onClick={() => onToggleAsistencia(sesion)}
            />
          </div>
        </div>
      </div>

      {/* Línea perforada */}
      <div className="relative flex sm:flex-col items-center justify-between px-4 sm:px-0 sm:py-4">
        <div className="w-5 h-5 rounded-full bg-[#08080a] -ml-6 sm:ml-0 sm:-mt-6 border border-white/10" />
        <div className="flex-1 border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-white/15 w-full sm:w-0" />
        <div className="w-5 h-5 rounded-full bg-[#08080a] -mr-6 sm:mr-0 sm:-mb-6 border border-white/10" />
      </div>

      {/* Talón: derecha en PC, abajo en móvil */}
      <div className="relative sm:w-36 bg-black/30 px-4 py-3 sm:p-5 flex sm:flex-col items-center justify-between sm:justify-center text-left sm:text-center">
        <div className="flex sm:block items-baseline gap-2.5">
          <span className="font-mono-ticket text-[11px] tracking-widest text-rose-400 font-semibold block">
            {emision ? 'AHORA' : diaSemana}
          </span>
          <span className="font-mono-ticket text-xs text-zinc-300 block sm:mt-0.5">{diaNumero}</span>
          <span className="font-mono-ticket text-xl sm:text-3xl font-bold text-white tracking-tight block sm:mt-1">
            {hora}
          </span>
        </div>

        <AccionesSesion
          sesion={sesion}
          onAnadirCalendario={onAnadirCalendario}
          onMarcarVista={onMarcarVista}
          onEditar={onEditar}
          onEliminar={onEliminar}
          className="sm:mt-4"
        />
      </div>
    </motion.article>
  );
}
