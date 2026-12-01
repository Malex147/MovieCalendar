import { formatearNota } from '../../lib/valoraciones';

const ALTO_BARRAS = 'h-32';

/**
 * Cuántas veces has dado cada nota (0 a 5 en medias): barras verticales de un solo color,
 * con la cantidad encima de las que tienen alguna y el detalle al pasar el ratón.
 */
export default function RepartoNotas({ reparto }) {
  const maximo = Math.max(1, ...reparto.map((r) => r.cantidad));

  return (
    <figure>
      <div className={`grid grid-cols-11 gap-1 sm:gap-2 items-end ${ALTO_BARRAS} border-b border-white/15`} aria-hidden="true">
        {reparto.map(({ nota, cantidad }) => (
          <div key={nota} className="group relative h-full flex flex-col justify-end items-center">
            {/* Tooltip */}
            <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-zinc-800 border border-white/15 px-2 py-1 text-[10px] text-zinc-100 opacity-0 group-hover:opacity-100 transition z-10">
              {formatearNota(nota)} ★ · {cantidad} {cantidad === 1 ? 'vez' : 'veces'}
            </span>
            {cantidad > 0 && (
              <span className="font-mono-ticket text-[10px] text-zinc-300 mb-1">{cantidad}</span>
            )}
            <div
              className={`w-full max-w-6 rounded-t-[4px] transition-colors ${
                cantidad > 0 ? 'bg-amber-400 group-hover:bg-amber-300' : 'bg-transparent'
              }`}
              style={{ height: `${(cantidad / maximo) * 80}%` }}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-11 gap-1 sm:gap-2 mt-1.5" aria-hidden="true">
        {reparto.map(({ nota }) => (
          <span key={nota} className="text-center font-mono-ticket text-[9px] sm:text-[10px] text-zinc-500">
            {formatearNota(nota)}
          </span>
        ))}
      </div>
      <figcaption className="text-center font-mono-ticket text-[10px] text-zinc-500 mt-1">estrellas</figcaption>

      {/* Lo mismo como tabla, para lectores de pantalla */}
      <table className="sr-only">
        <caption>Veces que has dado cada nota</caption>
        <thead>
          <tr>
            <th scope="col">Estrellas</th>
            <th scope="col">Veces</th>
          </tr>
        </thead>
        <tbody>
          {reparto.map(({ nota, cantidad }) => (
            <tr key={nota}>
              <td>{formatearNota(nota)}</td>
              <td>{cantidad}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
