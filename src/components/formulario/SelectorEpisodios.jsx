import { Minus, Plus, SpinnerGap, Television } from '@phosphor-icons/react';

const SIN_LIMITE = 999;

/**
 * Qué episodios cubre una sesión de serie: temporada y rango desde–hasta.
 * `valor`: { temporada, desde, hasta } o null si la sesión no indica episodios.
 * `temporadas` (TMDB) limita los números; si no hay datos, se pueden escribir libremente.
 */
export default function SelectorEpisodios({ valor, onCambiar, temporadas, cargando, error, ultimoVisto, sugerido }) {
  const activo = valor !== null;
  const episodiosDe = (numero) => temporadas.find((t) => t.numero === numero)?.episodios ?? SIN_LIMITE;

  const cambiarTemporada = (temporada) => onCambiar({ temporada, desde: 1, hasta: 1 });
  const cambiarDesde = (desde) => onCambiar({ ...valor, desde, hasta: Math.max(desde, valor.hasta) });
  const cambiarHasta = (hasta) => onCambiar({ ...valor, hasta, desde: Math.min(hasta, valor.desde) });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-zinc-400 leading-snug">
          {ultimoVisto ? (
            <>
              Último visto: <strong className="text-zinc-200">T{ultimoVisto.temporada} · E{ultimoVisto.episodio}</strong>
            </>
          ) : (
            'Aún no habéis visto ningún episodio.'
          )}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          onClick={() => onCambiar(activo ? null : sugerido)}
          className="inline-flex items-center gap-2 font-mono-ticket text-[10px] uppercase text-zinc-400 cursor-pointer shrink-0"
        >
          Indicar episodios
          <span className={`relative w-8 h-5 rounded-full transition-colors ${activo ? 'bg-fuchsia-400' : 'bg-zinc-700'}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${activo ? 'left-3.5' : 'left-0.5'}`} />
          </span>
        </button>
      </div>

      {activo && (
        <>
          {/* Temporada */}
          <div>
            <span className="block font-mono-ticket text-[10px] uppercase text-zinc-500 mb-1.5">Temporada</span>
            {cargando ? (
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <SpinnerGap className="w-3.5 h-3.5 animate-spin" /> Cargando temporadas...
              </p>
            ) : temporadas.length > 0 ? (
              <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
                {temporadas.map((t) => (
                  <button
                    key={t.numero}
                    type="button"
                    onClick={() => cambiarTemporada(t.numero)}
                    aria-pressed={valor.temporada === t.numero}
                    title={`${t.nombre} · ${t.episodios} episodios`}
                    className={`shrink-0 font-mono-ticket text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                      valor.temporada === t.numero
                        ? 'bg-fuchsia-400 border-fuchsia-400 text-zinc-950 font-bold'
                        : 'bg-zinc-950 border-white/10 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    T{t.numero}
                  </button>
                ))}
              </div>
            ) : (
              <Contador valor={valor.temporada} min={1} max={SIN_LIMITE} onCambiar={cambiarTemporada} etiqueta="Temporada" />
            )}
            {error && <p className="text-[10px] text-amber-300/80 mt-1">{error} Puedes indicarlos a mano.</p>}
          </div>

          {/* Episodios */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block font-mono-ticket text-[10px] uppercase text-zinc-500 mb-1.5">Desde</span>
              <Contador valor={valor.desde} min={1} max={episodiosDe(valor.temporada)} onCambiar={cambiarDesde} etiqueta="Primer episodio" prefijo="E" />
            </div>
            <div>
              <span className="block font-mono-ticket text-[10px] uppercase text-zinc-500 mb-1.5">Hasta</span>
              <Contador valor={valor.hasta} min={1} max={episodiosDe(valor.temporada)} onCambiar={cambiarHasta} etiqueta="Último episodio" prefijo="E" />
            </div>
          </div>
          {episodiosDe(valor.temporada) !== SIN_LIMITE && (
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Television weight="fill" className="w-3.5 h-3.5 text-fuchsia-400" />
              {valor.hasta - valor.desde + 1} {valor.hasta === valor.desde ? 'episodio' : 'episodios'} · la T
              {valor.temporada} tiene {episodiosDe(valor.temporada)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** − número + (sin <input type="number"> nativo, para que se vea igual en todos los móviles). */
function Contador({ valor, min, max, onCambiar, etiqueta, prefijo = '' }) {
  const boton = 'w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed';
  return (
    <div className="flex items-center justify-between gap-2 bg-zinc-950 border border-white/10 rounded-2xl p-1.5">
      <button type="button" onClick={() => onCambiar(valor - 1)} disabled={valor <= min} aria-label={`${etiqueta}: uno menos`} className={boton}>
        <Minus weight="bold" className="w-3.5 h-3.5" />
      </button>
      <span className="font-mono-ticket text-base font-bold text-fuchsia-300" aria-live="polite">
        {prefijo}
        {valor}
      </span>
      <button type="button" onClick={() => onCambiar(valor + 1)} disabled={valor >= max} aria-label={`${etiqueta}: uno más`} className={boton}>
        <Plus weight="bold" className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
