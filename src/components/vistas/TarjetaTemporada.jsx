import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowCounterClockwise, CaretDown, Trash, UsersThree } from '@phosphor-icons/react';
import BotonDetalles from '../detalles/BotonDetalles';
import ValoracionSesion from './ValoracionSesion';
import { useInfoSerie } from '../../hooks/useInfoSerie';
import { mismoNombre } from '../../lib/nombres';
import { formatearDia } from '../../lib/fechas';
import { etiquetaEpisodios } from '../../lib/series';

/**
 * Una temporada de serie en "Ya vistas": junta todas sus sesiones en una tarjeta que se
 * valora entera. Las sesiones se pueden desplegar para desmarcarlas o borrarlas una a una.
 */
export default function TarjetaTemporada({ temporada, usuarioActual, onDesmarcar, onBorrar, onVerDetalles, onValorar }) {
  const [abierta, setAbierta] = useState(false);
  const { temporadas } = useInfoSerie(temporada.tmdbId);
  const total = temporadas.find((t) => t.numero === temporada.temporada)?.episodios;
  const completa = total !== undefined && temporada.episodioMax >= total;
  const { sesiones, asistentes } = temporada;

  const fechas =
    sesiones.length > 1
      ? `${formatearDia(temporada.fechaInicio)} – ${formatearDia(temporada.fechaHora)}`
      : formatearDia(temporada.fechaHora);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group relative rounded-2xl overflow-hidden bg-zinc-950 border border-fuchsia-400/20 shadow-lg"
    >
      <div className="relative aspect-[2/3]">
        <BotonDetalles titulo={temporada} onVerDetalles={onVerDetalles} className="absolute inset-0 w-full h-full">
          <img
            src={temporada.poster}
            alt={temporada.titulo}
            className="w-full h-full object-cover saturate-[.85] group-hover:saturate-100 transition"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
        </BotonDetalles>

        <span
          className={`pointer-events-none absolute top-2 left-2 font-mono-ticket text-[10px] font-bold px-2 py-0.5 rounded-full ${
            completa ? 'bg-emerald-400 text-zinc-950' : 'bg-fuchsia-400 text-zinc-950'
          }`}
        >
          T{temporada.temporada} · {completa ? 'COMPLETA' : 'EN CURSO'}
        </span>

        <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5">
          <p className="text-sm font-bold text-white line-clamp-2 leading-tight">{temporada.titulo}</p>
          <p className="font-mono-ticket text-[10px] text-fuchsia-300 font-bold mt-0.5">
            Temporada {temporada.temporada} · {total ? `E${temporada.episodioMax} de ${total}` : `hasta E${temporada.episodioMax}`}
          </p>
          <p className="font-mono-ticket text-[10px] text-zinc-400 mt-0.5">{fechas}</p>
          {asistentes.length > 0 && (
            <p className="flex items-start gap-1 mt-1.5 text-[10px] text-zinc-300" title={asistentes.join(', ')}>
              <UsersThree weight="fill" className="w-3 h-3 text-emerald-400 shrink-0 mt-px" />
              <span className="line-clamp-2">
                {asistentes.map((persona, i) => (
                  <span key={persona} className={mismoNombre(persona, usuarioActual) ? 'text-emerald-300 font-semibold' : ''}>
                    {i > 0 && ', '}
                    {persona}
                  </span>
                ))}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Sesiones de la temporada */}
      <div className="border-t border-white/10">
        <button
          type="button"
          onClick={() => setAbierta((a) => !a)}
          aria-expanded={abierta}
          className="w-full flex items-center justify-between px-2.5 py-1.5 font-mono-ticket text-[10px] text-zinc-400 hover:text-white transition cursor-pointer"
        >
          {sesiones.length} {sesiones.length === 1 ? 'sesión' : 'sesiones'}
          <CaretDown weight="bold" className={`w-3 h-3 transition-transform ${abierta ? 'rotate-180' : ''}`} />
        </button>
        {abierta && (
          <ul className="px-2.5 pb-2 space-y-1">
            {sesiones.map((sesion) => (
              <li key={sesion.id} className="flex items-center justify-between gap-1 text-[10px] text-zinc-300">
                <span className="min-w-0 truncate">
                  {formatearDia(sesion.fechaHora)} ·{' '}
                  <span className="font-mono-ticket text-fuchsia-300">{etiquetaEpisodios(sesion).split(' · ')[1]}</span>
                </span>
                <span className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => onDesmarcar(sesion)}
                    title="No la hemos visto: volver a la cartelera"
                    aria-label={`Desmarcar la sesión del ${formatearDia(sesion.fechaHora)}`}
                    className="p-1 rounded-full text-zinc-400 hover:text-amber-300 transition cursor-pointer"
                  >
                    <ArrowCounterClockwise weight="bold" className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onBorrar(sesion)}
                    title="Borrar del historial"
                    aria-label={`Borrar la sesión del ${formatearDia(sesion.fechaHora)}`}
                    className="p-1 rounded-full text-zinc-400 hover:text-rose-400 transition cursor-pointer"
                  >
                    <Trash weight="bold" className="w-3 h-3" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ValoracionSesion sesion={temporada} usuarioActual={usuarioActual} onValorar={onValorar} />
    </motion.article>
  );
}
