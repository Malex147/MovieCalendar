import { useState } from 'react';
import {
  CalendarBlank,
  CalendarCheck,
  CheckSquareOffset,
  Clock,
  Plus,
  Sparkle,
  UserCircle,
  X
} from '@phosphor-icons/react';
import Modal, { BotonCerrar } from '../ui/Modal';
import MensajeError from '../ui/MensajeError';
import { BOTON_PRINCIPAL, opcionSegmentada } from '../ui/estilos';
import { MIN_OPCIONES } from '../../lib/votaciones';
import BuscadorTitulos from './BuscadorTitulos';
import CalendarioMensual from './CalendarioMensual';
import SelectorHora from './SelectorHora';
import { BotonDesplegable, PanelDesplegable } from './CampoDesplegable';
import SelectorEpisodios from './SelectorEpisodios';
import { useInfoSerie } from '../../hooks/useInfoSerie';
import { episodioMasAvanzado, episodioSiguiente, tieneEpisodios } from '../../lib/series';
import {
  ahoraFechaHora,
  formatearDia,
  formatearDiaYHora,
  hoyISO,
  separarFechaHora,
  unirFechaHora
} from '../../lib/fechas';

const HORA_POR_DEFECTO = { hora: '22', minuto: '00' };
const ETIQUETA_SECCION = 'block font-mono-ticket text-[11px] uppercase tracking-wider text-zinc-400 mb-2';
const ETIQUETA_CON_ICONO =
  'flex items-center gap-1.5 font-mono-ticket text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5';

/**
 * Popup para crear o editar una sesión.
 * `plantilla` ({ titulo, nota }) rellena una sesión nueva, p. ej. al programar desde "Por ver".
 * `historial` ({ activas, vistas }): sesiones del grupo, para proponer los siguientes episodios de una serie.
 * Al crear se puede fijar la fecha o proponer varias para votarlas (`onProponer(datos, fechas)`).
 */
export default function AddModal({
  abierto,
  onCerrar,
  onCrear,
  onProponer,
  onActualizar,
  sesionAEditar,
  plantilla,
  anfitrion,
  ubicacionDe,
  historial
}) {
  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      cerrarAlPulsarFuera={false}
      className="max-w-lg overflow-hidden max-h-[92vh] flex flex-col"
    >
      <FormularioSesion
        sesionAEditar={sesionAEditar}
        plantilla={plantilla}
        ubicacionDe={ubicacionDe}
        historial={historial}
        anfitrion={anfitrion}
        onCerrar={onCerrar}
        onCrear={onCrear}
        onProponer={onProponer}
        onActualizar={onActualizar}
      />
    </Modal>
  );
}

/** Estado inicial: la sesión que se edita, o una nueva (vacía o a partir de una plantilla). */
const estadoInicial = (sesion, plantilla) => {
  if (!sesion) {
    return {
      titulo: plantilla?.titulo ?? null,
      dia: hoyISO(),
      ...HORA_POR_DEFECTO,
      nota: plantilla?.nota ?? '',
      episodios: undefined // se propone el siguiente episodio (ver `sugerirEpisodios`)
    };
  }

  const { dia, hora, minuto } = separarFechaHora(sesion.fechaHora);
  const { tmdbId, titulo, tipo, anio, poster } = sesion;
  return {
    titulo: { tmdbId, titulo, tipo, anio, poster },
    dia,
    hora: hora || HORA_POR_DEFECTO.hora,
    minuto: minuto || HORA_POR_DEFECTO.minuto,
    nota: sesion.nota || '',
    // Una sesión antigua sin episodios se queda así salvo que se activen a mano
    episodios: tieneEpisodios(sesion)
      ? { temporada: sesion.temporada, desde: sesion.episodioDesde, hasta: sesion.episodioHasta }
      : null
  };
};

/**
 * Lo que toca ver de una serie: el episodio siguiente al más avanzado de todas sus
 * sesiones (vistas o ya programadas). Si ya se llegó al final, se repite el último.
 */
const sugerirEpisodios = (tmdbId, sesiones, temporadas) => {
  const ultimo = episodioMasAvanzado(sesiones, tmdbId);
  const siguiente = episodioSiguiente(ultimo, temporadas) ?? ultimo;
  return { temporada: siguiente.temporada, desde: siguiente.episodio, hasta: siguiente.episodio };
};

// Se monta cada vez que se abre el popup, así que su estado empieza siempre limpio
function FormularioSesion({
  sesionAEditar,
  plantilla,
  anfitrion,
  ubicacionDe,
  historial = { activas: [], vistas: [] },
  onCerrar,
  onCrear,
  onProponer,
  onActualizar
}) {
  const esEdicion = Boolean(sesionAEditar);
  const [form, setForm] = useState(() => estadoInicial(sesionAEditar, plantilla));
  // Fecha fija o votación de fecha (solo al crear). En votación se acumulan opciones.
  const [modoFecha, setModoFecha] = useState('fija'); // 'fija' | 'votacion'
  const [opciones, setOpciones] = useState([]); // "YYYY-MM-DDTHH:mm"
  const votando = !esEdicion && modoFecha === 'votacion';
  // Si el título ya viene elegido (desde "Por ver"), se abre directamente el calendario
  const [panelAbierto, setPanelAbierto] = useState(plantilla ? 'calendario' : null); // null | 'calendario' | 'reloj'
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const actualizar = (cambios) => setForm((actual) => ({ ...actual, ...cambios }));
  const alternarPanel = (panel) => setPanelAbierto((actual) => (actual === panel ? null : panel));

  // Series: temporadas de TMDB y episodios (los elegidos o, si no se han tocado, los que tocan)
  const esSerie = form.titulo?.tipo === 'Serie';
  const tmdbSerie = esSerie ? form.titulo.tmdbId : null;
  const { temporadas, cargando: cargandoTemporadas, error: errorTemporadas } = useInfoSerie(tmdbSerie);
  const otrasSesiones = [...historial.activas, ...historial.vistas].filter((s) => s.id !== sesionAEditar?.id);
  const sugeridos = esSerie ? sugerirEpisodios(tmdbSerie, otrasSesiones, temporadas) : null;
  const episodios = esSerie ? (form.episodios === undefined ? sugeridos : form.episodios) : null;

  const horaTexto = `${form.hora}:${form.minuto}`;
  const fechaElegida = unirFechaHora(form.dia, form.hora, form.minuto);
  const puedeGuardar =
    Boolean(form.titulo && form.dia) && !guardando && (!votando || opciones.length >= MIN_OPCIONES);

  const anadirOpcion = () => {
    setError('');
    if (fechaElegida <= ahoraFechaHora()) return setError('Esa fecha ya ha pasado: elige otra.');
    if (opciones.includes(fechaElegida)) return setError('Esa opción ya está en la lista.');
    setOpciones((actuales) => [...actuales, fechaElegida].sort());
    setPanelAbierto('calendario'); // listo para elegir la siguiente
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!puedeGuardar) return;

    setGuardando(true);
    setError('');
    const { tmdbId, titulo, tipo, anio, poster } = form.titulo;
    const datos = {
      tmdbId,
      titulo,
      tipo,
      anio,
      poster,
      ...(!votando && { fechaHora: fechaElegida }),
      nota: form.nota.trim(),
      // Solo se escriben en series (o si la sesión ya los tenía, para poder quitarlos)
      ...((esSerie || tieneEpisodios(sesionAEditar)) && {
        temporada: episodios?.temporada ?? null,
        episodioDesde: episodios?.desde ?? null,
        episodioHasta: episodios?.hasta ?? null
      })
    };

    try {
      if (esEdicion) await onActualizar(sesionAEditar.id, datos);
      else if (votando) await onProponer(datos, opciones);
      else await onCrear(datos);
      onCerrar();
    } catch (err) {
      console.error('Error al guardar la sesión:', err);
      // Los errores de las reglas (duplicados, fechas...) ya traen un mensaje para el usuario
      setError(err.message || 'No se pudieron guardar los cambios. Revisa tu conexión e inténtalo de nuevo.');
      setGuardando(false);
    }
  };

  const textoBoton = guardando
    ? 'Guardando...'
    : votando
      ? opciones.length >= MIN_OPCIONES
        ? `Proponer ${opciones.length} fechas para votar`
        : `Añade al menos ${MIN_OPCIONES} fechas`
      : `${esEdicion ? 'Guardar cambios' : 'Confirmar pase'} · ${horaTexto}`;

  return (
    <>
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-zinc-950/50">
        <div>
          <p className="font-mono-ticket text-[10px] uppercase tracking-widest text-rose-400">
            {esEdicion ? 'Modificar Pase' : 'Taquilla'}
          </p>
          <h2 className="font-editorial text-2xl text-white leading-none">
            {esEdicion ? 'Editar sesión' : 'Programar nueva sesión'}
          </h2>
        </div>
        <BotonCerrar onClick={onCerrar} className="" />
      </div>

      <form onSubmit={guardar} className="p-6 overflow-y-auto space-y-5">
        {/* 1. Película o serie */}
        <div>
          <span className={ETIQUETA_SECCION}>01. Película o Serie</span>
          <BuscadorTitulos
            seleccionado={form.titulo}
            onSeleccionar={(titulo) => actualizar({ titulo, episodios: undefined })}
            autoFocus={!esEdicion}
            ubicacionDe={ubicacionDe}
          />
        </div>

        {/* Solo series: qué episodios */}
        {esSerie && (
          <div>
            <span className={ETIQUETA_SECCION}>Episodios</span>
            <SelectorEpisodios
              valor={episodios}
              onCambiar={(nuevos) => actualizar({ episodios: nuevos })}
              sugerido={sugeridos}
              temporadas={temporadas}
              cargando={cargandoTemporadas}
              error={errorTemporadas}
              ultimoVisto={episodioMasAvanzado(historial.vistas, tmdbSerie)}
            />
          </div>
        )}

        {/* 2. Fecha y hora (o varias, para votarlas) */}
        <div>
          <span className={ETIQUETA_SECCION}>
            {votando ? '02. Fechas para votar' : '02. Fecha y Hora de inicio'}
          </span>

          {!esEdicion && (
            <div className="grid grid-cols-2 bg-zinc-950 border border-white/10 p-1 rounded-2xl mb-3" role="tablist">
              {[
                { id: 'fija', texto: 'Fecha fija', Icono: CalendarCheck },
                { id: 'votacion', texto: 'Votar fecha', Icono: CheckSquareOffset }
              ].map(({ id, texto, Icono }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={modoFecha === id}
                  onClick={() => {
                    setModoFecha(id);
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl ${opcionSegmentada(modoFecha === id)}`}
                >
                  <Icono weight="bold" className="w-3.5 h-3.5" />
                  {texto}
                </button>
              ))}
            </div>
          )}

          {votando && (
            <p className="text-xs text-zinc-400 mb-3">
              Elige día y hora y pulsa «Añadir opción» tantas veces como quieras. El grupo votará las que le vengan
              bien y tú fijarás la fecha cuando quieras.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <BotonDesplegable
              activo={panelAbierto === 'calendario'}
              onClick={() => alternarPanel('calendario')}
              icono={CalendarBlank}
              etiqueta="Día"
              colores={{ activo: 'bg-rose-500/15 border-rose-500 text-white', icono: 'text-rose-400' }}
            >
              <span className="block text-xs sm:text-sm font-semibold first-letter:uppercase truncate">
                {formatearDia(form.dia, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </BotonDesplegable>

            <BotonDesplegable
              activo={panelAbierto === 'reloj'}
              onClick={() => alternarPanel('reloj')}
              icono={Clock}
              etiqueta="Hora"
              colores={{ activo: 'bg-amber-500/15 border-amber-400 text-white', icono: 'text-amber-400' }}
            >
              <span className="block font-mono-ticket text-sm sm:text-base font-bold text-amber-300">
                {horaTexto}
              </span>
            </BotonDesplegable>
          </div>

          <PanelDesplegable abierto={panelAbierto === 'calendario'}>
            <CalendarioMensual
              valor={form.dia}
              onElegir={(dia) => {
                actualizar({ dia });
                setPanelAbierto('reloj');
              }}
            />
          </PanelDesplegable>

          <PanelDesplegable abierto={panelAbierto === 'reloj'}>
            <SelectorHora
              hora={form.hora}
              minuto={form.minuto}
              onCambiar={actualizar}
              onListo={() => setPanelAbierto(null)}
            />
          </PanelDesplegable>

          {votando && (
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={anadirOpcion}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-sky-400/50 bg-sky-400/5 hover:bg-sky-400/10 text-sky-200 text-xs font-semibold transition cursor-pointer"
              >
                <Plus weight="bold" className="w-3.5 h-3.5" />
                Añadir opción · <span className="inline-block first-letter:uppercase">{formatearDiaYHora(fechaElegida)}</span>
              </button>

              {opciones.length > 0 && (
                <ul className="flex flex-wrap gap-1.5 list-none">
                  {opciones.map((fechaHora) => (
                    <li
                      key={fechaHora}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-sky-400/15 border border-sky-400/30 text-sky-100 text-xs"
                    >
                      <span className="inline-block first-letter:uppercase">{formatearDiaYHora(fechaHora)}</span>
                      <button
                        type="button"
                        onClick={() => setOpciones((actuales) => actuales.filter((o) => o !== fechaHora))}
                        aria-label={`Quitar la opción ${formatearDiaYHora(fechaHora)}`}
                        className="p-0.5 rounded-full hover:bg-white/10 cursor-pointer"
                      >
                        <X weight="bold" className="w-3 h-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* 3. Anfitrión y nota */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <span className={ETIQUETA_CON_ICONO}>
              <UserCircle weight="duotone" className="w-4 h-4 text-rose-400" />
              Anfitrión
            </span>
            <p
              title="Se rellena automáticamente con quien propone la sesión"
              className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-zinc-300 truncate"
            >
              {anfitrion || '—'}
            </p>
          </div>

          <label className="block">
            <span className={ETIQUETA_CON_ICONO}>
              <Sparkle weight="duotone" className="w-4 h-4 text-amber-400" />
              Nota / Plataforma
            </span>
            <input
              type="text"
              value={form.nota}
              onChange={(e) => actualizar({ nota: e.target.value })}
              placeholder="Ej: Discord / Netflix"
              className="w-full bg-zinc-950 border border-white/10 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none"
            />
          </label>
        </div>

        <MensajeError>{error}</MensajeError>

        <button
          type="submit"
          disabled={!puedeGuardar}
          className={`w-full text-sm py-3.5 disabled:opacity-30 ${BOTON_PRINCIPAL}`}
        >
          {textoBoton}
        </button>
      </form>
    </>
  );
}
