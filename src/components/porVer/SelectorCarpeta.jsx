import { Check, FolderSimple, Tray } from '@phosphor-icons/react';

/**
 * Lista de destinos para un título: "Sin carpeta" y cada carpeta.
 * `valor` es el id de carpeta elegido (null = sin carpeta).
 */
export default function SelectorCarpeta({ carpetas, valor, onElegir, deshabilitado = false }) {
  const opciones = [{ id: null, nombre: 'Sin carpeta' }, ...carpetas];

  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {opciones.map(({ id, nombre }) => {
        const elegida = (valor ?? null) === id;
        const Icono = id ? FolderSimple : Tray;
        return (
          <button
            key={id ?? 'sin-carpeta'}
            type="button"
            role="radio"
            aria-checked={elegida}
            disabled={deshabilitado}
            onClick={() => onElegir(id)}
            className={`inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-full border text-xs transition cursor-pointer disabled:opacity-50 ${
              elegida
                ? 'bg-amber-400 border-amber-400 text-zinc-950 font-bold'
                : 'bg-zinc-950 border-white/10 text-zinc-300 hover:border-white/30'
            }`}
          >
            {elegida ? <Check weight="bold" className="w-3.5 h-3.5 shrink-0" /> : <Icono weight="duotone" className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">{nombre}</span>
          </button>
        );
      })}
    </div>
  );
}
