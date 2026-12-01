import { motion } from 'framer-motion';
import { ChartBar, Clock, Crown, FilmStrip, ThumbsDown, UsersThree } from '@phosphor-icons/react';
import EstadoVacio from '../ui/EstadoVacio';
import BotonDetalles from '../detalles/BotonDetalles';
import { Estrellas } from '../ui/Estrellas';
import { RankingGeneros } from '../ui/Ranking';
import DetalleTiempo from './DetalleTiempo';
import { calcularEstadisticas } from '../../lib/estadisticas';
import { formatearNota } from '../../lib/valoraciones';
import { formatearDia, formatearDuracion } from '../../lib/fechas';

/** Estadísticas del grupo sobre lo ya visto. */
export default function PanelEstadisticas({ vistas, series = [], onVerDetalles }) {
  if (vistas.length === 0) {
    return (
      <EstadoVacio
        icono={ChartBar}
        titulo="Aún no hay datos"
        texto="Cuando veáis vuestra primera peli o serie juntos, aquí aparecerán las estadísticas del grupo."
      />
    );
  }

  const { totalVistas, totalValoradas, mejor, peor, masAsistida, tiempo, generos } = calcularEstadisticas(vistas, series);
  const sinValorar = 'Valoradla en "Ya vistas" para que aparezca aquí.';

  return (
    <div className="space-y-6">
      <p className="text-xs text-zinc-400">
        {totalVistas} {totalVistas === 1 ? 'título visto' : 'títulos vistos'} · {totalValoradas}{' '}
        {totalValoradas === 1 ? 'valorado' : 'valorados'}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TarjetaDestacada
          etiqueta="Mejor valorada"
          Icono={Crown}
          color="text-amber-300"
          sesion={mejor?.elemento}
          vacio={sinValorar}
          onVerDetalles={onVerDetalles}
        >
          {mejor && <Nota media={mejor.media} total={mejor.total} />}
        </TarjetaDestacada>

        <TarjetaDestacada
          etiqueta="Peor valorada"
          Icono={ThumbsDown}
          color="text-rose-300"
          sesion={peor?.elemento}
          vacio={totalValoradas === 1 ? 'Hace falta valorar al menos dos para compararlas.' : sinValorar}
          onVerDetalles={onVerDetalles}
        >
          {peor && <Nota media={peor.media} total={peor.total} />}
        </TarjetaDestacada>

        <TarjetaDestacada
          etiqueta="Más asistentes"
          Icono={UsersThree}
          color="text-emerald-300"
          sesion={masAsistida?.elemento}
          vacio="Nadie se apuntó a las sesiones vistas."
          onVerDetalles={onVerDetalles}
        >
          {masAsistida && (
            <p className="font-mono-ticket text-xs text-zinc-300" title={masAsistida.elemento.asistentes.join(', ')}>
              <span className="text-emerald-300 font-bold">{masAsistida.asistentes}</span>{' '}
              {masAsistida.asistentes === 1 ? 'persona' : 'personas'}
            </p>
          )}
        </TarjetaDestacada>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Panel Icono={Clock} titulo="Tiempo total viendo">
          <p className="font-editorial text-4xl text-white leading-none">
            {tiempo.minutos > 0 ? formatearDuracion(tiempo.minutos) : '—'}
          </p>
          <p className="text-[11px] text-zinc-500 mt-2">
            <DetalleTiempo tiempo={tiempo} />
          </p>
        </Panel>

        <Panel Icono={FilmStrip} titulo="Géneros más vistos" className="md:col-span-2">
          <RankingGeneros generos={generos} />
        </Panel>
      </div>
    </div>
  );
}

function Panel({ Icono, titulo, className = '', children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-3xl bg-zinc-900/50 border border-white/10 p-4 sm:p-5 ${className}`}
    >
      <h2 className="flex items-center gap-1.5 font-mono-ticket text-[11px] uppercase tracking-widest text-zinc-400 mb-3">
        <Icono weight="fill" className="w-4 h-4 text-amber-400" />
        {titulo}
      </h2>
      {children}
    </motion.section>
  );
}

function Nota({ media, total }) {
  return (
    <div className="flex items-center gap-2">
      <Estrellas nota={media} className="w-4 h-4" />
      <span className="font-mono-ticket text-xs text-zinc-300">
        {formatearNota(media)} <span className="text-zinc-500">· {total} {total === 1 ? 'voto' : 'votos'}</span>
      </span>
    </div>
  );
}

function TarjetaDestacada({ etiqueta, Icono, color, sesion, vacio, onVerDetalles, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-zinc-900/50 border border-white/10 p-4 flex gap-4"
    >
      <div className="flex-1 min-w-0 space-y-2">
        <p className={`flex items-center gap-1.5 font-mono-ticket text-[11px] uppercase tracking-widest ${color}`}>
          <Icono weight="fill" className="w-4 h-4" />
          {etiqueta}
        </p>
        {sesion ? (
          <>
            <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="block hover:underline">
              <span className="font-editorial text-2xl text-white leading-tight line-clamp-2">{sesion.etiqueta ?? sesion.titulo}</span>
            </BotonDetalles>
            <p className="font-mono-ticket text-[10px] text-zinc-500">
              {sesion.tipo} · {sesion.anio} · vista el {formatearDia(sesion.fechaHora)}
            </p>
            {children}
          </>
        ) : (
          <p className="text-sm text-zinc-500">{vacio}</p>
        )}
      </div>

      {sesion && (
        <BotonDetalles titulo={sesion} onVerDetalles={onVerDetalles} className="order-first shrink-0 self-start rounded-2xl">
          <img
            src={sesion.poster}
            alt={sesion.titulo}
            className="w-20 sm:w-24 aspect-[2/3] object-cover rounded-2xl ring-1 ring-white/10"
          />
        </BotonDetalles>
      )}
    </motion.section>
  );
}
