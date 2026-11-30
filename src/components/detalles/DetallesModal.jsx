import { FilmSlate, PlayCircle, SpinnerGap, Star, Television } from '@phosphor-icons/react';
import Modal, { BotonCerrar } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import EstadoTitulo from './EstadoTitulo';
import DondeVer from './DondeVer';
import SagaTitulo from './SagaTitulo';
import { useDetallesTitulo } from '../../hooks/useDetallesTitulo';
import { useUltimoValor } from '../../hooks/useUltimoValor';
import { formatearDia, formatearDuracion } from '../../lib/fechas';

/**
 * Ficha de un título con los datos de TMDB.
 * `titulo`: null (cerrado) o { tmdbId, tipo, titulo, poster } (lo que ya se sabe, para pintar al instante).
 * `estadoDe(titulo)`: dónde está para el grupo. `onAnadirPorVer(titulo, carpetaId)`: añadir a Por ver.
 */
export default function DetallesModal({ titulo, onCerrar, onVerDetalles, estadoDe, onAnadirPorVer }) {
  const visible = useUltimoValor(titulo);

  return (
    <Modal abierto={Boolean(titulo)} onCerrar={onCerrar} className="max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
      {visible && (
        <Ficha
          key={`${visible.tipo}-${visible.tmdbId}`}
          inicial={visible}
          onCerrar={onCerrar}
          onVerDetalles={onVerDetalles}
          estadoDe={estadoDe}
          onAnadirPorVer={onAnadirPorVer}
        />
      )}
    </Modal>
  );
}

function Seccion({ titulo, children }) {
  return (
    <section>
      <h3 className="font-mono-ticket text-[11px] uppercase tracking-wider text-zinc-400 mb-2">{titulo}</h3>
      {children}
    </section>
  );
}

function Ficha({ inicial, onCerrar, onVerDetalles, estadoDe, onAnadirPorVer }) {
  const { detalles, coleccion, cargando, error } = useDetallesTitulo(inicial);
  const datos = detalles ?? inicial;
  const esSerie = datos.tipo === 'Serie';
  const estado = estadoDe(datos);
  // Lo que se añada desde la saga va a la misma carpeta que este título (si está en Por ver)
  const carpetaDeEste = estado?.estado === 'porVer' ? estado.elemento.carpetaId ?? null : null;
  const anadir = (t) => onAnadirPorVer(t, carpetaDeEste);

  const meta = [
    esSerie ? 'Serie' : 'Película',
    datos.anio,
    detalles?.duracion && `${formatearDuracion(detalles.duracion)}${esSerie ? ' por episodio' : ''}`,
    esSerie && detalles?.temporadas && `${detalles.temporadas} ${detalles.temporadas === 1 ? 'temporada' : 'temporadas'}`
  ].filter(Boolean);

  return (
    <>
      {/* Cabecera con imagen de fondo */}
      <div className="relative h-36 sm:h-52 shrink-0 bg-gradient-to-br from-rose-500/30 to-amber-500/20">
        {detalles?.fondo && <img src={detalles.fondo} alt="" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/40 to-transparent" />
        <BotonCerrar onClick={onCerrar} className="absolute top-3 right-3 !bg-black/60" />
      </div>

      <div className="overflow-y-auto px-5 sm:px-6 pb-6 -mt-16 relative space-y-6">
        <div className="flex gap-4">
          <img
            src={datos.poster}
            alt=""
            className="w-24 sm:w-32 aspect-[2/3] object-cover rounded-2xl shadow-2xl ring-1 ring-white/15 shrink-0"
          />
          <div className="min-w-0 pt-14 sm:pt-16 space-y-2">
            <h2 className="font-editorial text-3xl sm:text-4xl text-white leading-none">{datos.titulo}</h2>
            {detalles?.tituloOriginal && detalles.tituloOriginal !== detalles.titulo && (
              <p className="text-xs text-zinc-500 italic">{detalles.tituloOriginal}</p>
            )}
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-ticket text-[11px] text-zinc-400">
              {esSerie ? <Television weight="fill" className="w-3.5 h-3.5" /> : <FilmSlate weight="fill" className="w-3.5 h-3.5" />}
              {meta.join(' · ')}
              {detalles?.valoracion && (
                <span className="inline-flex items-center gap-0.5 text-amber-300">
                  · <Star weight="fill" className="w-3.5 h-3.5" /> {detalles.valoracion.toLocaleString('es-ES')}
                </span>
              )}
            </p>
            <EstadoTitulo estado={estado} onAnadir={() => anadir(datos)} />
          </div>
        </div>

        {cargando && (
          <p className="flex items-center gap-2 text-sm text-zinc-400">
            <SpinnerGap className="w-4 h-4 animate-spin text-rose-400" /> Cargando la ficha...
          </p>
        )}
        <MensajeError>{error}</MensajeError>

        {detalles && (
          <>
            {detalles.generos.length > 0 && (
              <ul className="flex flex-wrap gap-1.5 list-none">
                {detalles.generos.map((g) => (
                  <li key={g} className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                    {g}
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-2">
              {detalles.lema && <p className="font-editorial text-xl text-amber-200/90 italic">«{detalles.lema}»</p>}
              <p className="text-sm text-zinc-300 leading-relaxed">
                {detalles.sinopsis || 'Sin descripción disponible.'}
              </p>
            </div>

            {esSerie && (detalles.estado || detalles.proximoEpisodio) && (
              <p className="text-sm text-zinc-300">
                {detalles.estado && <strong className="text-white">{detalles.estado}</strong>}
                {detalles.episodios && <span className="text-zinc-400"> · {detalles.episodios} episodios</span>}
                {detalles.proximoEpisodio && (
                  <span className="block mt-1 text-emerald-300">
                    Próximo episodio: {detalles.proximoEpisodio.temporada}x{detalles.proximoEpisodio.episodio}
                    {detalles.proximoEpisodio.fecha && ` · ${formatearDia(detalles.proximoEpisodio.fecha, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                  </span>
                )}
              </p>
            )}

            {detalles.trailer && (
              <a
                href={detalles.trailer}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-mono-ticket text-xs font-bold px-4 py-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-zinc-950 hover:opacity-95 transition"
              >
                <PlayCircle weight="fill" className="w-4 h-4" /> Ver tráiler
              </a>
            )}

            <Seccion titulo="Dónde verla">
              <DondeVer dondeVer={detalles.dondeVer} />
            </Seccion>

            {coleccion && coleccion.partes.length > 1 && (
              <Seccion titulo="La saga">
                <SagaTitulo
                  coleccion={coleccion}
                  tmdbIdActual={detalles.tmdbId}
                  estadoDe={estadoDe}
                  onAnadir={anadir}
                  onVerDetalles={onVerDetalles}
                />
              </Seccion>
            )}

            {(detalles.direccion.length > 0 || detalles.reparto.length > 0) && (
              <Seccion titulo={esSerie ? 'Creación y reparto' : 'Dirección y reparto'}>
                {detalles.direccion.length > 0 && (
                  <p className="text-sm text-zinc-300 mb-3">
                    {esSerie ? 'Creada por ' : 'Dirigida por '}
                    <strong className="text-white">{detalles.direccion.join(', ')}</strong>
                  </p>
                )}
                <ul className="flex gap-3 overflow-x-auto pb-1 list-none">
                  {detalles.reparto.map((p) => (
                    <li key={`${p.nombre}-${p.personaje}`} className="w-20 shrink-0 text-center">
                      {p.foto ? (
                        <img src={p.foto} alt="" className="w-16 h-16 mx-auto rounded-full object-cover ring-1 ring-white/10" />
                      ) : (
                        <span className="w-16 h-16 mx-auto rounded-full bg-white/5 flex items-center justify-center text-zinc-500 text-lg font-editorial">
                          {p.nombre[0]}
                        </span>
                      )}
                      <p className="mt-1 text-[11px] text-zinc-200 leading-tight line-clamp-2">{p.nombre}</p>
                      {p.personaje && <p className="text-[10px] text-zinc-500 leading-tight line-clamp-1">{p.personaje}</p>}
                    </li>
                  ))}
                </ul>
              </Seccion>
            )}

            <p className="text-[10px] text-zinc-600">Datos de TMDB · Plataformas según JustWatch.</p>
          </>
        )}
      </div>
    </>
  );
}
