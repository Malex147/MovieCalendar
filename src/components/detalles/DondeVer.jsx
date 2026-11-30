import { ArrowSquareOut } from '@phosphor-icons/react';

const GRUPOS = [
  { clave: 'suscripcion', titulo: 'Incluida en' },
  { clave: 'alquiler', titulo: 'Alquiler' },
  { clave: 'compra', titulo: 'Compra' }
];

/** Plataformas donde verla en España (datos de JustWatch vía TMDB). */
export default function DondeVer({ dondeVer }) {
  const grupos = dondeVer ? GRUPOS.filter(({ clave }) => dondeVer[clave].length > 0) : [];

  if (grupos.length === 0) {
    return <p className="text-sm text-zinc-500">No aparece en ninguna plataforma en España ahora mismo.</p>;
  }

  return (
    <div className="space-y-3">
      {grupos.map(({ clave, titulo }) => (
        <div key={clave}>
          <p className="font-mono-ticket text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">{titulo}</p>
          <ul className="flex flex-wrap gap-2">
            {dondeVer[clave].map((plataforma) => (
              <li
                key={plataforma.id}
                className="inline-flex items-center gap-2 pr-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200"
                title={plataforma.nombre}
              >
                {plataforma.logo && (
                  <img src={plataforma.logo} alt="" className="w-8 h-8 rounded-l-xl object-cover" />
                )}
                <span className={plataforma.logo ? '' : 'pl-3 py-2'}>{plataforma.nombre}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {dondeVer.enlace && (
        <a
          href={dondeVer.enlace}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white underline-offset-2 hover:underline"
        >
          Ver precios y enlaces <ArrowSquareOut className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}
