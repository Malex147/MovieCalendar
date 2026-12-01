import { AnimatePresence } from 'framer-motion';
import { FilmReel } from '@phosphor-icons/react';
import TarjetaVista from './TarjetaVista';
import TarjetaTemporada from './TarjetaTemporada';
import EstadoVacio from '../ui/EstadoVacio';
import { formatearMes } from '../../lib/fechas';
import { agruparHistorial } from '../../lib/historial';

/** Agrupa los elementos (ya ordenados del más reciente al más antiguo) por mes. */
const agruparPorMes = (elementos) => {
  const grupos = new Map();
  elementos.forEach((elemento) => {
    const clave = elemento.fechaHora.slice(0, 7); // "YYYY-MM"
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(elemento);
  });
  return [...grupos.entries()];
};

/**
 * Historial de lo que ya habéis visto. Las sesiones de una misma temporada de serie
 * salen juntas en una tarjeta (en el mes de su última sesión).
 * `series`: documentos de `series/{tmdbId}` (valoraciones por temporada).
 */
export default function ListaVistas({ sesiones, series = [], error, ...propsTarjeta }) {
  if (sesiones.length === 0) {
    return (
      <EstadoVacio
        icono={FilmReel}
        titulo="Aún no hay nada visto"
        texto="Cuando terminéis una peli o serie, márcala como vista (el icono del ojo) y aparecerá aquí."
      />
    );
  }

  const elementos = agruparHistorial(sesiones, series);

  return (
    <div className="space-y-8">
      <p className="text-xs text-zinc-400">
        {elementos.length} {elementos.length === 1 ? 'título visto' : 'títulos vistos'}
      </p>
      {error && <p className="text-xs text-rose-300">{error}</p>}

      {agruparPorMes(elementos).map(([mes, delMes]) => (
        <section key={mes}>
          <h2 className="font-editorial text-2xl text-white first-letter:uppercase mb-3">
            {formatearMes(`${mes}-01`)}
            <span className="font-mono-ticket text-xs text-zinc-500 ml-2">{delMes.length}</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <AnimatePresence mode="popLayout">
              {delMes.map((elemento) =>
                elemento.esTemporada ? (
                  <TarjetaTemporada key={elemento.clave} temporada={elemento} {...propsTarjeta} />
                ) : (
                  <TarjetaVista key={elemento.clave} sesion={elemento} {...propsTarjeta} />
                )
              )}
            </AnimatePresence>
          </div>
        </section>
      ))}
    </div>
  );
}
