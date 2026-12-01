/**
 * Lista ordenada con una barra horizontal por fila (un solo color).
 * `filas`: [{ clave, etiqueta, veces, porcentaje }]; el porcentaje (0-100) da el largo de la barra.
 */
export default function Ranking({ filas, colorBarra = 'bg-emerald-400' }) {
  return (
    <ol className="space-y-2.5">
      {filas.map(({ clave, etiqueta, veces, porcentaje }, i) => (
        <li
          key={clave}
          className="grid grid-cols-[1.25rem_minmax(0,8rem)_1fr_auto] sm:grid-cols-[1.25rem_10rem_1fr_auto] items-center gap-3"
        >
          <span className="font-mono-ticket text-xs text-zinc-500 text-right">{i + 1}</span>
          <span className={`text-sm truncate ${i === 0 ? 'text-white font-bold' : 'text-zinc-200'}`}>{etiqueta}</span>
          <span className="h-2 rounded-full bg-white/5 overflow-hidden" aria-hidden="true">
            <span className={`block h-full rounded-full ${colorBarra}`} style={{ width: `${porcentaje}%` }} />
          </span>
          <span className="font-mono-ticket text-[11px] text-zinc-300 whitespace-nowrap">
            {veces} <span className="text-zinc-500">· {porcentaje}%</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Ranking de géneros a partir de `generosMasVistos` (lib/estadisticas). */
export function RankingGeneros({ generos, maximo = 8 }) {
  const { ranking, conGeneros, pendientes } = generos;
  if (ranking.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        {pendientes > 0 ? 'Cargando los géneros de lo que habéis visto...' : 'Aún no hay géneros que contar.'}
      </p>
    );
  }

  const filas = ranking.slice(0, maximo).map(({ genero, veces }) => ({
    clave: genero,
    etiqueta: genero,
    veces,
    porcentaje: Math.round((veces / conGeneros) * 100)
  }));

  return (
    <>
      <Ranking filas={filas} colorBarra="bg-rose-400" />
      <p className="text-[11px] text-zinc-500 mt-3">
        % de {conGeneros} {conGeneros === 1 ? 'título' : 'títulos'} con ese género (uno puede tener varios)
        {pendientes > 0 && ` · faltan ${pendientes} por cargar`}
      </p>
    </>
  );
}
