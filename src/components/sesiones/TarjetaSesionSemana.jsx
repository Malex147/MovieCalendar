import { motion } from 'framer-motion';
import { Clock, Eye, UsersThree } from '@phosphor-icons/react';
import BotonAsistencia from './BotonAsistencia';
import AccionesSesion from './AccionesSesion';
import BotonDetalles from '../detalles/BotonDetalles';
import { estaApuntado } from '../../lib/nombres';
import { formatearHora } from '../../lib/fechas';
import { etiquetaEpisodios } from '../../lib/series';

/**
 * Sesión dentro de la parrilla semanal: tarjeta horizontal en móvil, póster vertical en PC.
 * Si ya está `vista`, se muestra atenuada y sin acciones (se gestiona desde "Ya vistas").
 */
export default function TarjetaSesionSemana({
  sesion,
  vista = false,
  usuarioActual,
  onToggleAsistencia,
  onEditar,
  onEliminar,
  onMarcarVista,
  onVerDetalles
}) {
  const hora = formatearHora(sesion.fechaHora);
  const episodios = etiquetaEpisodios(sesion);
  const asistentes = sesion.asistentes || [];
  const apuntado = estaApuntado(asistentes, usuarioActual);
  const alternar = () => onToggleAsistencia(sesion);

  return (
    <motion.div
      layout
      className={`group relative rounded-2xl overflow-hidden bg-zinc-950 border border-white/10 shadow-lg ${
        vista ? 'opacity-60 hover:opacity-90 transition-opacity' : ''
      }`}
    >
      {/* Móvil (< md) */}
      <div className="flex md:hidden items-center gap-3 p-2.5">
        <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="shrink-0 rounded-xl">
          <img
            src={sesion.poster}
            alt={sesion.titulo}
            className="w-14 h-20 object-cover rounded-xl ring-1 ring-white/10"
          />
        </BotonDetalles>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-mono-ticket text-[10px] font-bold bg-amber-400/15 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/25">
              <Clock weight="fill" className="w-3 h-3" />
              {hora}
            </span>
            {vista ? (
              <EtiquetaVista />
            ) : (
              <AccionesSesion
                sesion={sesion}
                onMarcarVista={onMarcarVista}
                onEditar={onEditar}
                onEliminar={onEliminar}
                variante="compacto"
              />
            )}
          </div>

          <p className="text-sm font-bold text-white truncate mt-1.5">
            <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="max-w-full truncate hover:underline">
              {sesion.titulo}
            </BotonDetalles>
          </p>
          {episodios && <p className="font-mono-ticket text-[10px] font-bold text-fuchsia-300 mt-0.5">{episodios}</p>}

          <div className="flex items-center justify-between gap-2 mt-2">
            <span className="inline-flex items-center gap-1 font-mono-ticket text-[10px] text-zinc-400">
              <UsersThree weight="fill" className="w-3.5 h-3.5 text-emerald-400" />
              {asistentes.length} {asistentes.length === 1 ? 'persona' : 'personas'}
            </span>
            {!vista && <BotonAsistencia apuntado={apuntado} onClick={alternar} variante="compacto" />}
          </div>
        </div>
      </div>

      {/* PC (md+) */}
      <div className="hidden md:block relative aspect-[2/3] w-full overflow-hidden">
        {/* Todo el póster abre la ficha; lo que va encima son botones propios */}
        <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="absolute inset-0 w-full h-full">
          <img
            src={sesion.poster}
            alt={sesion.titulo}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/35 to-transparent" />
        </BotonDetalles>

        <span className="absolute top-2 left-2 inline-flex items-center gap-1 font-mono-ticket text-[10px] font-bold bg-black/75 backdrop-blur-md text-amber-300 px-2 py-0.5 rounded-full border border-white/10">
          <Clock weight="fill" className="w-3 h-3" />
          {hora}
        </span>

        {vista ? (
          <EtiquetaVista className="absolute top-2 right-2" />
        ) : (
          <AccionesSesion
            sesion={sesion}
            onMarcarVista={onMarcarVista}
            onEditar={onEditar}
            onEliminar={onEliminar}
            variante="superpuesto"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition"
          />
        )}

        {/* El texto deja pasar el clic al póster; solo la fila de botones lo captura */}
        <div className="absolute bottom-2 left-2.5 right-2.5 pointer-events-none">
          <p className="text-xs font-bold text-white line-clamp-2 leading-tight">{sesion.titulo}</p>
          {episodios && <p className="font-mono-ticket text-[10px] font-bold text-fuchsia-300 mt-0.5">{episodios}</p>}

          <div className="flex items-center justify-between gap-1 mt-1.5 pointer-events-auto">
            <span
              className="inline-flex items-center gap-1 font-mono-ticket text-[10px] text-zinc-300"
              title={asistentes.join(', ') || 'Nadie aún'}
            >
              <UsersThree weight="fill" className="w-3 h-3 text-emerald-400" />
              {asistentes.length}
            </span>
            {!vista && <BotonAsistencia apuntado={apuntado} onClick={alternar} variante="mini" />}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function EtiquetaVista({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono-ticket text-[10px] font-bold bg-black/75 text-zinc-300 px-2 py-0.5 rounded-full border border-white/15 ${className}`}
    >
      <Eye weight="bold" className="w-3 h-3" />
      Vista
    </span>
  );
}
