import { motion } from 'framer-motion';
import {
  ChartBar,
  Clock,
  FilmStrip,
  GearSix,
  Heart,
  Megaphone,
  PencilSimple,
  Star,
  StarHalf,
  Ticket,
  UsersThree
} from '@phosphor-icons/react';
import RepartoNotas from './RepartoNotas';
import NotificacionesAjuste from '../ajustes/NotificacionesAjuste';
import CalendarioAjuste from '../ajustes/CalendarioAjuste';
import BotonDetalles from '../detalles/BotonDetalles';
import { Estrellas } from '../ui/Estrellas';
import Ranking, { RankingGeneros } from '../ui/Ranking';
import DetalleTiempo from '../estadisticas/DetalleTiempo';
import { calcularEstadisticasPersonales } from '../../lib/estadisticas';
import { formatearNota } from '../../lib/valoraciones';
import { formatearDia, formatearDuracion } from '../../lib/fechas';

/** Tu perfil: estadísticas personales sobre lo ya visto y los ajustes de la cuenta. */
export default function PaginaPerfil({ usuario, vistas, series = [], onCambiarNombre, onIrAVistas, onVerDetalles }) {
  const stats = calcularEstadisticasPersonales(vistas, usuario.nombre, series);
  const desglose = [
    stats.peliculas > 0 && `${stats.peliculas} ${stats.peliculas === 1 ? 'película' : 'películas'}`,
    stats.series > 0 && `${stats.series} ${stats.series === 1 ? 'serie' : 'series'}`
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <Bloque className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center font-editorial text-3xl text-zinc-950 shrink-0">
          {usuario.nombre.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-editorial text-3xl text-white truncate">{usuario.nombre}</p>
          <p className="font-mono-ticket text-[10px] uppercase tracking-widest text-zinc-500">Miembro de la sala</p>
        </div>
        <button
          type="button"
          onClick={onCambiarNombre}
          className="inline-flex items-center gap-1.5 font-mono-ticket text-xs text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-full border border-white/10 transition cursor-pointer shrink-0"
        >
          <PencilSimple weight="bold" className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Cambiar nombre</span>
        </button>
      </Bloque>

      {/* Cifras */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Cifra Icono={Ticket} etiqueta="Sesiones vistas" valor={stats.asistidas} detalle={desglose || 'Aún ninguna'} />
        <Cifra Icono={Megaphone} etiqueta="Propuestas por ti" valor={stats.propuestas} detalle="Sesiones que organizaste" />
        <Cifra
          Icono={Star}
          etiqueta="Tu nota media"
          valor={stats.media === null ? '—' : formatearNota(stats.media)}
          detalle={
            stats.media === null ? (
              'Sin valoraciones'
            ) : (
              <>
                <Estrellas nota={stats.media} className="w-3 h-3" />
                <TipoCritico tipo={stats.tipoCritico} media={stats.media} mediaGrupo={stats.mediaGrupo} />
              </>
            )
          }
        />
        <Cifra
          Icono={StarHalf}
          etiqueta="Por valorar"
          valor={stats.sinValorar}
          detalle={
            stats.sinValorar > 0 ? (
              <button type="button" onClick={onIrAVistas} className="text-amber-300 hover:underline cursor-pointer">
                Ir a Ya vistas →
              </button>
            ) : (
              'Todo al día'
            )
          }
        />
        <Cifra
          Icono={Clock}
          etiqueta="Tiempo viendo"
          valor={stats.tiempo.minutos > 0 ? formatearDuracion(stats.tiempo.minutos) : '—'}
          detalle={<DetalleTiempo tiempo={stats.tiempo} />}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Reparto de notas */}
        <Bloque className="md:col-span-2">
          <Titulo Icono={ChartBar}>Tus notas</Titulo>
          {stats.valoradas === 0 ? (
            <Vacio>Cuando valores lo que has visto, aquí verás cuántas veces das cada nota.</Vacio>
          ) : (
            <>
              <p className="text-xs text-zinc-400 mb-8">
                {stats.valoradas} {stats.valoradas === 1 ? 'valoración' : 'valoraciones'}
              </p>
              <RepartoNotas reparto={stats.reparto} />
            </>
          )}
        </Bloque>

        {/* Favorita */}
        <Bloque>
          <Titulo Icono={Heart}>Tu favorita</Titulo>
          {stats.favorita ? (
            <div className="flex gap-3">
              <BotonDetalles titulo={stats.favorita.elemento} onVerDetalles={onVerDetalles} className="shrink-0 self-start rounded-xl">
                <img
                  src={stats.favorita.elemento.poster}
                  alt={stats.favorita.elemento.etiqueta}
                  className="w-20 aspect-[2/3] object-cover rounded-xl ring-1 ring-white/10"
                />
              </BotonDetalles>
              <div className="min-w-0 space-y-1.5">
                <BotonDetalles titulo={stats.favorita.elemento} onVerDetalles={onVerDetalles} className="block hover:underline">
                  <span className="font-editorial text-xl text-white leading-tight line-clamp-3">
                    {stats.favorita.elemento.etiqueta}
                  </span>
                </BotonDetalles>
                <p className="font-mono-ticket text-[10px] text-zinc-500">
                  Vista el {formatearDia(stats.favorita.elemento.fechaHora)}
                </p>
                <Estrellas nota={stats.favorita.nota} className="w-3.5 h-3.5" />
              </div>
            </div>
          ) : (
            <Vacio>Tu nota más alta aparecerá aquí.</Vacio>
          )}
        </Bloque>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Compañeros */}
        <Bloque>
          <Titulo Icono={UsersThree}>Con quién vas más</Titulo>
          {stats.companeros.length === 0 ? (
            <Vacio>Cuando coincidas con alguien en una sesión, aparecerá aquí.</Vacio>
          ) : (
            <Companeros companeros={stats.companeros} totalSesiones={stats.asistidas} />
          )}
        </Bloque>

        {/* Géneros */}
        <Bloque>
          <Titulo Icono={FilmStrip}>Tus géneros</Titulo>
          {stats.asistidas === 0 ? (
            <Vacio>Cuando veas algo con el grupo, aquí saldrán tus géneros más vistos.</Vacio>
          ) : (
            <RankingGeneros generos={stats.generos} />
          )}
        </Bloque>
      </div>

      {/* Ajustes */}
      <Bloque>
        <Titulo Icono={GearSix}>Ajustes</Titulo>
        <NotificacionesAjuste />
        <CalendarioAjuste usuario={usuario} className="mt-5" />
      </Bloque>
    </div>
  );
}

const MAX_COMPANEROS = 5;

/** Ranking de con quién coincides, con una barra del % de tus sesiones en que fue. */
function Companeros({ companeros, totalSesiones }) {
  const visibles = companeros.slice(0, MAX_COMPANEROS);
  const resto = companeros.length - visibles.length;
  const filas = visibles.map(({ nombre, veces }) => ({
    clave: nombre,
    etiqueta: nombre,
    veces,
    porcentaje: Math.round((veces / totalSesiones) * 100)
  }));

  return (
    <>
      <Ranking filas={filas} />
      <p className="text-[11px] text-zinc-500 mt-3">
        Veces que coincidisteis · % de tus {totalSesiones} {totalSesiones === 1 ? 'sesión' : 'sesiones'}
        {resto > 0 && ` · y ${resto} ${resto === 1 ? 'persona' : 'personas'} más`}
      </p>
    </>
  );
}

const TEXTOS_CRITICO = {
  benevolente: { texto: 'Eres benevolente', color: 'text-emerald-300' },
  enLaMedia: { texto: 'Estás en la media del grupo', color: 'text-zinc-300' },
  critico: { texto: 'Eres muy exigente', color: 'text-rose-300' }
};

/** Cómo puntúas comparado con la media de las medias del grupo. */
function TipoCritico({ tipo, media, mediaGrupo }) {
  if (!tipo) return null;
  const { texto, color } = TEXTOS_CRITICO[tipo];
  const diferencia = media - mediaGrupo;
  const signo = diferencia > 0 ? '+' : diferencia < 0 ? '−' : '±';
  return (
    <p className="mt-1 leading-snug">
      <span className={`font-semibold ${color}`}>{texto}</span>
      <span className="block">
        {signo}
        {formatearNota(Math.abs(diferencia))} vs. grupo ({formatearNota(mediaGrupo)})
      </span>
    </p>
  );
}

function Bloque({ className = '', children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-3xl bg-zinc-900/50 border border-white/10 p-4 sm:p-5 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function Titulo({ Icono, children }) {
  return (
    <h2 className="flex items-center gap-1.5 font-mono-ticket text-[11px] uppercase tracking-widest text-zinc-400 mb-3">
      <Icono weight="fill" className="w-4 h-4 text-amber-400" />
      {children}
    </h2>
  );
}

function Vacio({ children }) {
  return <p className="text-sm text-zinc-500">{children}</p>;
}

function Cifra({ Icono, etiqueta, valor, detalle, className = '' }) {
  return (
    <Bloque className={`space-y-1 ${className}`}>
      <p className="flex items-center gap-1.5 font-mono-ticket text-[10px] uppercase tracking-wider text-zinc-400">
        <Icono weight="fill" className="w-3.5 h-3.5 text-amber-400" />
        {etiqueta}
      </p>
      <p className="font-editorial text-4xl text-white leading-none">{valor}</p>
      <div className="text-[11px] text-zinc-500">{detalle}</div>
    </Bloque>
  );
}
