import { useState } from 'react';
import { Estrellas, SelectorEstrellas } from '../ui/Estrellas';
import { estaApuntado } from '../../lib/nombres';
import { formatearNota, listaValoraciones, miValoracion, resumenValoraciones } from '../../lib/valoraciones';

/**
 * Pie de una tarjeta de "Ya vistas": media del grupo y, si fuiste, tu nota.
 * Los cambios llegan al instante por la suscripción en vivo; aquí solo se controla el envío.
 */
export default function ValoracionSesion({ sesion, usuarioActual, onValorar }) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const { media, total } = resumenValoraciones(sesion);
  const mia = miValoracion(sesion, usuarioActual);
  const puedeValorar = estaApuntado(sesion.asistentes, usuarioActual);
  const detalle = listaValoraciones(sesion)
    .map((v) => `${v.nombre}: ${formatearNota(v.nota)}`)
    .join(' · ');

  const cambiar = async (nota) => {
    setGuardando(true);
    setError('');
    try {
      await onValorar(sesion, nota);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la nota.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="px-2.5 py-2 space-y-1.5 border-t border-white/10">
      <div className="flex items-center gap-1.5 min-h-4" title={detalle || undefined}>
        {media === null ? (
          <span className="font-mono-ticket text-[10px] text-zinc-500">Sin valoraciones</span>
        ) : (
          <>
            <Estrellas nota={media} />
            <span className="font-mono-ticket text-[10px] text-zinc-300">
              {formatearNota(media)} <span className="text-zinc-500">({total})</span>
            </span>
          </>
        )}
      </div>

      {puedeValorar && (
        <div>
          <p className="font-mono-ticket text-[9px] uppercase tracking-wider text-zinc-500 mb-0.5">
            {mia ? `Tu nota · ${formatearNota(mia.nota)}` : 'Tu nota'}
          </p>
          <SelectorEstrellas nota={mia?.nota ?? null} onCambiar={cambiar} deshabilitado={guardando} />
        </div>
      )}

      {error && <p className="text-[10px] text-rose-300 leading-tight">{error}</p>}
    </div>
  );
}
