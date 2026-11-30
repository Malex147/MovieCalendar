import { Reorder } from 'framer-motion';
import TarjetaPorVer from './TarjetaPorVer';

/**
 * Cuadrícula de títulos de una carpeta, dentro del Reorder.Board de "Por ver".
 *
 * - `ids`: todos los títulos de la carpeta, en orden.
 * - `visibles`: los que se pintan (por defecto todos). Una carpeta plegada solo pinta
 *   los que se le están arrastrando encima; el resto sigue en `ids` sin pintarse.
 * - `marcador`: contenido cuando no hay nada que pintar (p. ej. "Suelta aquí"). Ocupa
 *   sitio para que se pueda soltar encima: el tablero detecta el grupo bajo la tarjeta.
 * - `compactas`: pinta las tarjetas en versión mini (zona de una carpeta plegada).
 */
export default function GrupoPorVer({
  ids,
  visibles = ids,
  porId,
  onReordenar,
  marcador,
  compactas = false,
  className = '',
  ...propsTarjeta
}) {
  return (
    <Reorder.Group
      as="ol"
      values={ids}
      onReorder={onReordenar}
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0 ${className}`}
    >
      {visibles.map((id) => {
        const pendiente = porId.get(id);
        if (!pendiente) return null;
        return (
          <TarjetaPorVer
            key={id}
            pendiente={pendiente}
            posicion={ids.indexOf(id) + 1}
            compacta={compactas}
            {...propsTarjeta}
          />
        );
      })}
      {visibles.length === 0 && marcador && (
        <li aria-hidden="true" className="col-span-full pointer-events-none">
          {marcador}
        </li>
      )}
    </Reorder.Group>
  );
}
