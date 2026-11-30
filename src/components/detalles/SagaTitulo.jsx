import { ArrowRight, Stack } from '@phosphor-icons/react';
import EstadoTitulo from './EstadoTitulo';

/**
 * Películas de la saga en orden, con la actual destacada y la siguiente señalada.
 * Cada una muestra si ya está programada, en Por ver o vista, o permite añadirla.
 */
export default function SagaTitulo({ coleccion, tmdbIdActual, estadoDe, onAnadir, onVerDetalles }) {
  const indiceActual = coleccion.partes.findIndex((p) => p.tmdbId === tmdbIdActual);
  const siguiente = indiceActual >= 0 ? coleccion.partes[indiceActual + 1] : null;

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm text-zinc-300">
        <Stack weight="duotone" className="w-5 h-5 text-amber-400 shrink-0" />
        <span>
          <strong className="text-white">{coleccion.nombre}</strong>
          {indiceActual >= 0 && (
            <span className="text-zinc-500">
              {' '}
              · {indiceActual + 1}.ª de {coleccion.partes.length}
            </span>
          )}
        </span>
      </p>

      {siguiente && (
        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-gradient-to-r from-rose-500/15 to-amber-500/10 border border-rose-500/30">
          <button type="button" onClick={() => onVerDetalles(siguiente)} className="shrink-0 cursor-pointer">
            <img src={siguiente.poster} alt="" className="w-10 h-14 object-cover rounded-lg" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-mono-ticket text-[10px] uppercase tracking-wider text-rose-300 flex items-center gap-1">
              Siguiente <ArrowRight weight="bold" className="w-3 h-3" />
            </p>
            <button
              type="button"
              onClick={() => onVerDetalles(siguiente)}
              className="block text-left text-sm font-semibold text-white hover:underline truncate max-w-full cursor-pointer"
            >
              {siguiente.titulo} <span className="text-zinc-400 font-normal">({siguiente.anio})</span>
            </button>
          </div>
          <EstadoTitulo estado={estadoDe(siguiente)} onAnadir={() => onAnadir(siguiente)} />
        </div>
      )}

      <ol className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 snap-x list-none">
        {coleccion.partes.map((parte, i) => {
          const esActual = i === indiceActual;
          return (
            <li key={parte.tmdbId} className="w-24 shrink-0 snap-start">
              <button
                type="button"
                onClick={() => !esActual && onVerDetalles(parte)}
                aria-current={esActual || undefined}
                aria-label={`${parte.titulo} (${parte.anio})`}
                className={`relative block w-full rounded-xl overflow-hidden ${
                  esActual ? 'ring-2 ring-rose-400 cursor-default' : 'opacity-85 hover:opacity-100 cursor-pointer'
                }`}
              >
                <img src={parte.poster} alt="" className="w-full aspect-[2/3] object-cover" />
                <span className="absolute top-1 left-1 font-mono-ticket text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full bg-black/75 text-white">
                  {i + 1}
                </span>
              </button>
              <p className={`mt-1 text-[11px] leading-tight line-clamp-2 ${esActual ? 'text-white font-semibold' : 'text-zinc-300'}`}>
                {parte.titulo}
              </p>
              <p className="font-mono-ticket text-[10px] text-zinc-500 mb-1">{parte.anio}</p>
              {esActual ? (
                <span className="font-mono-ticket text-[10px] text-rose-300">Esta</span>
              ) : (
                <EstadoTitulo estado={estadoDe(parte)} onAnadir={() => onAnadir(parte)} compacto />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
