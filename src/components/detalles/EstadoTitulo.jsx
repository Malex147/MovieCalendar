import { useState } from 'react';
import { BookmarkSimple, CalendarCheck, Eye, Plus, SpinnerGap, CheckSquareOffset } from '@phosphor-icons/react';
import { formatearDia, formatearDiaYHora } from '../../lib/fechas';

const ESTILOS = {
  programada: { Icono: CalendarCheck, clase: 'bg-emerald-400/15 border-emerald-400/30 text-emerald-200' },
  votacion: { Icono: CheckSquareOffset, clase: 'bg-sky-400/15 border-sky-400/30 text-sky-200' },
  porVer: { Icono: BookmarkSimple, clase: 'bg-amber-400/15 border-amber-400/30 text-amber-200' },
  vista: { Icono: Eye, clase: 'bg-white/5 border-white/15 text-zinc-300' }
};

const texto = ({ estado, elemento }, compacto) => {
  if (estado === 'programada') return 'Programada';
  if (estado === 'votacion') return 'Votando fecha';
  if (estado === 'porVer') return 'En Por ver';
  return compacto ? 'Vista' : `Vista el ${formatearDia(elemento.fechaHora)}`;
};

/**
 * Dónde está un título para el grupo (programada, en Por ver, vista) o, si no está
 * en ningún sitio, un botón para añadirlo a "Por ver".
 */
export default function EstadoTitulo({ estado, onAnadir, compacto = false }) {
  const [anadiendo, setAnadiendo] = useState(false);
  const [error, setError] = useState('');
  const tamano = compacto ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  if (estado) {
    const { Icono, clase } = ESTILOS[estado.estado];
    const etiqueta = (
      <span className={`inline-flex items-center gap-1 rounded-full border font-mono-ticket ${tamano} ${clase}`}>
        <Icono weight="bold" className="w-3 h-3 shrink-0" />
        <span className="truncate">{texto(estado, compacto)}</span>
      </span>
    );
    if (estado.estado !== 'programada' || compacto) return etiqueta;

    // La fecha va en su propia línea, bajo la etiqueta, para que no se corte en móvil.
    return (
      <span className="inline-flex flex-col items-start gap-1">
        {etiqueta}
        <span className="font-mono-ticket text-xs text-emerald-200/80 leading-tight">
          {formatearDiaYHora(estado.elemento.fechaHora)}
        </span>
      </span>
    );
  }

  if (!onAnadir) return null;

  const anadir = async () => {
    setAnadiendo(true);
    setError('');
    try {
      await onAnadir();
    } catch (err) {
      setError(err.message || 'No se pudo añadir.');
    } finally {
      setAnadiendo(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={anadir}
        disabled={anadiendo}
        className={`inline-flex items-center gap-1 rounded-full font-mono-ticket font-bold bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-60 transition cursor-pointer ${tamano}`}
      >
        {anadiendo ? <SpinnerGap className="w-3 h-3 animate-spin" /> : <Plus weight="bold" className="w-3 h-3" />}
        Por ver
      </button>
      {error && <span className="text-[10px] text-rose-300 leading-tight">{error}</span>}
    </span>
  );
}
