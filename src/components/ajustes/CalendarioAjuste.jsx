import { useState } from 'react';
import { ArrowSquareOut, CalendarCheck, CalendarPlus, Check, Copy, LinkBreak, SpinnerGap } from '@phosphor-icons/react';
import MensajeError from '../ui/MensajeError';
import { useCalendario } from '../../hooks/useCalendario';
import { enlaceSuscripcionGoogle } from '../../lib/calendario';

const BOTON = 'inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition cursor-pointer';

/**
 * Vinculación con Google Calendar (también vale para Apple Calendar y Outlook) en tu perfil.
 * Por suscripción: Google consulta la URL cada varias horas, no al instante.
 */
export default function CalendarioAjuste({ usuario, className = '' }) {
  const { estado, url, vincular, desvincular, error: errorCarga } = useCalendario(usuario);
  const [trabajando, setTrabajando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState('');

  const ejecutar = async (accion) => {
    setTrabajando(true);
    setError('');
    try {
      await accion();
    } catch (err) {
      console.error(err);
      setError('No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setTrabajando(false);
      setConfirmando(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setError('No se pudo copiar. Mantén pulsado el enlace para copiarlo.');
    }
  };

  const vinculado = estado === 'vinculado';

  return (
    <div className={className}>
      <p className="font-mono-ticket text-[10px] uppercase tracking-wider text-zinc-400 mb-2">Calendario</p>

      <div
        className={`p-3 rounded-2xl border ${vinculado ? 'bg-sky-500/10 border-sky-400/30' : 'bg-white/5 border-white/10'}`}
      >
        <div className="flex items-start gap-2.5">
          {vinculado ? (
            <CalendarCheck weight="duotone" className="w-5 h-5 text-sky-300 shrink-0" />
          ) : (
            <CalendarPlus weight="duotone" className="w-5 h-5 text-zinc-400 shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white font-semibold">
              {vinculado ? 'Vinculado con tu calendario' : 'Vincular con Google Calendar'}
            </p>
            <p className="text-[11px] text-zinc-400">
              Las sesiones a las que te apuntes aparecen solas en tu calendario. Google lo actualiza cada
              varias horas; para una sesión de última hora usa «Añadir a Google Calendar» en el ticket.
            </p>
          </div>
          {estado === 'cargando' && <SpinnerGap className="w-4 h-4 animate-spin text-zinc-400 shrink-0" />}
        </div>

        {estado === 'desvinculado' && (
          <button
            type="button"
            onClick={() => ejecutar(vincular)}
            disabled={trabajando}
            className={`${BOTON} mt-3 font-bold bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-60`}
          >
            {trabajando ? <SpinnerGap className="w-3.5 h-3.5 animate-spin" /> : <CalendarPlus weight="bold" className="w-3.5 h-3.5" />}
            Vincular con Google Calendar
          </button>
        )}

        {vinculado && (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <a
                href={enlaceSuscripcionGoogle(url)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${BOTON} bg-white/10 hover:bg-white/15 text-zinc-100`}
              >
                <ArrowSquareOut weight="bold" className="w-3.5 h-3.5" /> Abrir en Google Calendar
              </a>
              <button type="button" onClick={copiar} className={`${BOTON} bg-white/10 hover:bg-white/15 text-zinc-100`}>
                {copiado ? <Check weight="bold" className="w-3.5 h-3.5 text-emerald-300" /> : <Copy weight="bold" className="w-3.5 h-3.5" />}
                {copiado ? 'Copiado' : 'Copiar enlace (Apple, Outlook...)'}
              </button>
            </div>

            {confirmando ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                <span>¿Desvincular? El enlace dejará de funcionar; quita también el calendario «Zorzine» en Google.</span>
                <button
                  type="button"
                  onClick={() => setConfirmando(false)}
                  className={`${BOTON} bg-white/5 hover:bg-white/10 text-zinc-300`}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => ejecutar(desvincular)}
                  disabled={trabajando}
                  className={`${BOTON} font-bold bg-rose-500 hover:bg-rose-400 text-white`}
                >
                  Sí, desvincular
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className={`${BOTON} text-zinc-400 hover:text-rose-300 hover:bg-white/5`}
              >
                <LinkBreak weight="bold" className="w-3.5 h-3.5" /> Desvincular
              </button>
            )}
          </div>
        )}
      </div>

      <MensajeError className="mt-2">{error || (errorCarga && `No se pudo leer el calendario: ${errorCarga}`)}</MensajeError>
    </div>
  );
}
