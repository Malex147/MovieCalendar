import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarPlus, CheckCircle, Pause, Play, SpinnerGap, Television, X } from '@phosphor-icons/react';
import BotonDetalles from '../detalles/BotonDetalles';
import ModalConfirmacion from '../ui/ModalConfirmacion';
import MensajeError from '../ui/MensajeError';
import { useInfoSerie } from '../../hooks/useInfoSerie';
import { episodioSiguiente, etiquetaEpisodios } from '../../lib/series';
import { formatearDia, formatearDiaYHora } from '../../lib/fechas';

const TEXTOS_DEJAR = {
  titulo: '¿Dejar de seguirla?',
  subtitulo: 'Saldrá de "Series en curso". Lo visto se queda en el historial y, si programáis otra sesión, volverá.',
  cancelar: 'Seguir viéndola',
  confirmar: 'Sí, dejarla',
  procesando: 'Guardando...',
  error: 'No se pudo guardar. Inténtalo de nuevo.'
};

/** Sección de "Por ver" con las series que el grupo está siguiendo. */
export default function SeriesEnCurso({ series, acciones, error, onProgramar, onVerDetalles }) {
  const [serieADejar, setSerieADejar] = useState(null);
  if (series.length === 0 && !error) return null;

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-editorial text-2xl text-white">
        <Television weight="duotone" className="w-6 h-6 text-fuchsia-400" />
        Series en curso
        <span className="font-mono-ticket text-xs text-zinc-500">{series.length}</span>
      </h2>
      <MensajeError>{error}</MensajeError>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {series.map((serie) => (
          <TarjetaSerie
            key={serie.tmdbId}
            serie={serie}
            acciones={acciones}
            onDejar={setSerieADejar}
            onProgramar={onProgramar}
            onVerDetalles={onVerDetalles}
          />
        ))}
      </div>

      <ModalConfirmacion
        elemento={serieADejar && { ...serieADejar, id: serieADejar.tmdbId }}
        onCerrar={() => setSerieADejar(null)}
        onConfirmar={() => acciones.dejar(serieADejar)}
        textos={TEXTOS_DEJAR}
        detalle={(s) => (s.ultimoVisto ? `Vais por T${s.ultimoVisto.temporada} · E${s.ultimoVisto.episodio}` : 'Aún sin empezar')}
      />
    </section>
  );
}

function TarjetaSerie({ serie, acciones, onDejar, onProgramar, onVerDetalles }) {
  const { temporadas, proximoEpisodio, estado: estadoTmdb, cargando } = useInfoSerie(serie.tmdbId);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  const { ultimoVisto, programadas } = serie;
  const pausada = serie.estado === 'pausa';
  const siguiente = episodioSiguiente(ultimoVisto, temporadas);
  const terminadaTmdb = !cargando && temporadas.length > 0 && ultimoVisto && !siguiente;
  const temporadaActual = temporadas.find((t) => t.numero === (ultimoVisto?.temporada ?? siguiente?.temporada));
  const vistosTemporada = ultimoVisto && temporadaActual?.numero === ultimoVisto.temporada ? ultimoVisto.episodio : 0;

  const ejecutar = async (accion) => {
    setOcupado(true);
    setError('');
    try {
      await accion(serie);
    } catch (err) {
      setError(err.message || 'No se pudo guardar.');
    } finally {
      setOcupado(false);
    }
  };

  const botonSecundario =
    'inline-flex items-center gap-1 font-mono-ticket text-[11px] text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-full transition cursor-pointer disabled:opacity-50';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3.5 p-3.5 rounded-3xl bg-zinc-900/60 border border-fuchsia-400/15 ${pausada ? 'opacity-70' : ''}`}
    >
      <BotonDetalles titulo={serie} onVerDetalles={onVerDetalles} className="shrink-0 self-start rounded-xl">
        <img src={serie.poster} alt={serie.titulo} className="w-20 aspect-[2/3] object-cover rounded-xl ring-1 ring-white/10" />
      </BotonDetalles>

      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <BotonDetalles titulo={serie} onVerDetalles={onVerDetalles} className="block max-w-full hover:underline">
              <span className="font-editorial text-xl text-white leading-tight line-clamp-2">{serie.titulo}</span>
            </BotonDetalles>
            <p className="font-mono-ticket text-[10px] text-zinc-500">
              {serie.anio}
              {estadoTmdb && ` · ${estadoTmdb}`}
              {pausada && <span className="text-amber-300"> · En pausa</span>}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDejar(serie)}
            title="Dejar de seguir"
            aria-label={`Dejar de seguir ${serie.titulo}`}
            className="p-1.5 rounded-full text-zinc-500 hover:text-rose-300 hover:bg-white/5 transition cursor-pointer shrink-0"
          >
            <X weight="bold" className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Progreso de la temporada actual */}
        <div>
          <div className="flex items-center justify-between font-mono-ticket text-[11px] text-zinc-400 mb-1">
            <span>{ultimoVisto ? `Último visto: T${ultimoVisto.temporada} · E${ultimoVisto.episodio}` : 'Aún sin empezar'}</span>
            {temporadaActual && (
              <span className="text-zinc-500">
                T{temporadaActual.numero} · {vistosTemporada}/{temporadaActual.episodios}
              </span>
            )}
          </div>
          {cargando ? (
            <SpinnerGap className="w-3.5 h-3.5 animate-spin text-zinc-500" />
          ) : (
            temporadaActual && (
              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-fuchsia-400"
                  style={{ width: `${(vistosTemporada / temporadaActual.episodios) * 100}%` }}
                />
              </div>
            )
          )}
          {temporadas.length > 1 && temporadaActual && (
            <p className="font-mono-ticket text-[10px] text-zinc-500 mt-1">
              Temporada {temporadaActual.numero} de {temporadas[temporadas.length - 1].numero}
            </p>
          )}
        </div>

        {/* Qué viene */}
        <div className="text-[11px] text-zinc-300 space-y-0.5">
          {programadas.map((s) => (
            <p key={s.id}>
              <span className="text-zinc-500">Programado:</span> {formatearDiaYHora(s.fechaHora)} ·{' '}
              <span className="font-mono-ticket text-fuchsia-300">{etiquetaEpisodios(s)}</span>
            </p>
          ))}
          {programadas.length === 0 && siguiente && (
            <p>
              <span className="text-zinc-500">Siguiente:</span>{' '}
              <span className="font-mono-ticket text-fuchsia-300">
                T{siguiente.temporada} · E{siguiente.episodio}
              </span>
            </p>
          )}
          {terminadaTmdb &&
            (proximoEpisodio ? (
              <p>
                <span className="text-zinc-500">Al día. Próximo episodio:</span> {formatearDia(proximoEpisodio.fecha)} (T
                {proximoEpisodio.temporada} · E{proximoEpisodio.episodio})
              </p>
            ) : (
              <p className="flex items-center gap-1 text-emerald-300">
                <CheckCircle weight="fill" className="w-3.5 h-3.5" /> ¡Habéis visto todos los episodios!
              </p>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {terminadaTmdb && !proximoEpisodio && programadas.length === 0 ? (
            <button type="button" disabled={ocupado} onClick={() => ejecutar(acciones.dejar)} className={botonSecundario}>
              <CheckCircle weight="bold" className="w-3.5 h-3.5 text-emerald-400" /> Archivar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onProgramar(serie)}
              className="inline-flex items-center gap-1 font-mono-ticket text-[11px] font-bold bg-fuchsia-400 hover:bg-fuchsia-300 text-zinc-950 px-3 py-1.5 rounded-full transition cursor-pointer"
            >
              <CalendarPlus weight="bold" className="w-3.5 h-3.5" /> Programar siguientes
            </button>
          )}
          <button
            type="button"
            disabled={ocupado}
            onClick={() => ejecutar(pausada ? acciones.reanudar : acciones.pausar)}
            className={botonSecundario}
          >
            {pausada ? <Play weight="fill" className="w-3 h-3" /> : <Pause weight="fill" className="w-3 h-3" />}
            {pausada ? 'Reanudar' : 'Pausar'}
          </button>
        </div>
        {error && <p className="text-[10px] text-rose-300">{error}</p>}
      </div>
    </motion.article>
  );
}
