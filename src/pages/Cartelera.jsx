import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Popcorn } from '@phosphor-icons/react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import SessionCard from '../components/sesiones/SessionCard';
import WeeklyCalendar from '../components/sesiones/WeeklyCalendar';
import ConfirmDeleteModal from '../components/sesiones/ConfirmDeleteModal';
import ListaPorVer from '../components/porVer/ListaPorVer';
import AnadirPorVerModal from '../components/porVer/AnadirPorVerModal';
import ListaVistas from '../components/vistas/ListaVistas';
import DetallesModal from '../components/detalles/DetallesModal';
import PanelEstadisticas from '../components/estadisticas/PanelEstadisticas';
import PaginaPerfil from '../components/perfil/PaginaPerfil';
import TarjetaVotacion from '../components/votaciones/TarjetaVotacion';
import ModalNuevaOpcion from '../components/votaciones/ModalNuevaOpcion';
import { formatearDia } from '../lib/fechas';
import AddModal from '../components/formulario/AddModal';
import SettingsModal from '../components/ajustes/SettingsModal';
import AvisoNotificaciones from '../components/ajustes/AvisoNotificaciones';
import AvisoCalendario from '../components/ajustes/AvisoCalendario';
import { enlaceEventoGoogle } from '../lib/calendario';
import ModalConfirmacion from '../components/ui/ModalConfirmacion';
import EstadoVacio from '../components/ui/EstadoVacio';
import Cargando from '../components/ui/Cargando';
import MensajeError from '../components/ui/MensajeError';
import { VISTAS, buscarVista } from '../components/layout/vistas';
import { useColeccionEnVivo } from '../hooks/useColeccionEnVivo';
import { useAccionesCartelera } from '../hooks/useAccionesCartelera';
import { useAccionesPorVer } from '../hooks/useAccionesPorVer';
import { useAccionesSeries } from '../hooks/useAccionesSeries';
import { useAccionesVotaciones } from '../hooks/useAccionesVotaciones';
import { suscribirAVotaciones } from '../services/votaciones';
import { seriesEnCurso } from '../lib/series';
import { useUltimoValor } from '../hooks/useUltimoValor';
import { useAhora } from '../hooks/useAhora';
import { useSesionesVencidas } from '../hooks/useSesionesVencidas';
import { useFichasSesiones } from '../hooks/useFichasSesiones';
import { estaVista, emisionDe, buscarDuplicado, estadoDeTitulo } from '../lib/titulos';
import { suscribirACartelera } from '../services/sesiones';
import { suscribirAPorVer } from '../services/porVer';
import { suscribirASeries } from '../services/series';
import { suscribirACarpetas, ordenarCarpetas } from '../services/carpetas';
import { cerrarSesionUsuario, cambiarNombreUsuario } from '../services/auth';
import { sincronizarNotificaciones, olvidarEsteDispositivo, avisoInicialPendiente } from '../services/notificaciones';

const TEXTOS_QUITAR_POR_VER = {
  titulo: '¿Quitar de Por ver?',
  subtitulo: 'Desaparecerá de la lista compartida de todo el grupo.',
  cancelar: 'Mantener',
  confirmar: 'Sí, quitar',
  procesando: 'Quitando...',
  error: 'No se pudo quitar de la lista. Inténtalo de nuevo.'
};

const TEXTOS_BORRAR_VISTA = {
  titulo: '¿Borrar del historial?',
  subtitulo: 'Se quitará de "Ya vistas" para todo el grupo. Si solo os equivocasteis al marcarla, mejor desmárcala.',
  cancelar: 'Mantener',
  confirmar: 'Sí, borrar',
  procesando: 'Borrando...',
  error: 'No se pudo borrar. Inténtalo de nuevo.'
};

const SUBTITULOS = { porVer: 'Lista compartida', vistas: 'Historial del grupo', estadisticas: 'Lo que dice el grupo',
  perfil: 'Tu butaca'
};

/** Pantalla principal para un usuario conectado. */
export default function Cartelera({ usuario, onUsuarioActualizado }) {
  const cartelera = useColeccionEnVivo(suscribirACartelera);
  const porVer = useColeccionEnVivo(suscribirAPorVer);
  // Las sesiones vistas (marcadas a mano o a las que ya les llegó su hora) salen de la
  // cartelera y pasan al historial; en la parrilla siguen apareciendo, en modo solo lectura. Las vencidas además se guardan como vistas.
  const ahora = useAhora();
  const sesiones = cartelera.datos.filter((s) => !estaVista(s, ahora));
  const vistas = cartelera.datos.filter((s) => estaVista(s, ahora));
  useSesionesVencidas(cartelera.datos, ahora, !cartelera.cargando);
  // Duración y géneros de TMDB: para saber cuándo termina cada sesión y para las estadísticas
  useFichasSesiones(cartelera.datos, !cartelera.cargando);

  const carpetas = useColeccionEnVivo(suscribirACarpetas);
  // Estado y valoraciones por temporada de las series (el progreso sale de las sesiones).
  // Si no se puede leer, el resto de la app sigue funcionando.
  const series = useColeccionEnVivo(suscribirASeries);
  const accionesSeries = useAccionesSeries(usuario, series.datos);
  const enCurso = seriesEnCurso({ activas: sesiones, vistas }, series.datos);
  const errorSeries = series.error && `No se pudo leer el seguimiento de series: ${series.error}`;
  // Votaciones de fecha abiertas (sesiones propuestas con varias fechas posibles)
  const votaciones = useColeccionEnVivo(suscribirAVotaciones);
  const accionesSesion = useAccionesCartelera(usuario, cartelera.datos, {
    activas: sesiones,
    pendientes: porVer.datos,
    votaciones: votaciones.datos
  });
  const accionesPorVer = useAccionesPorVer(usuario, {
    pendientes: porVer.datos,
    carpetas: carpetas.datos,
    sesionesActivas: sesiones,
    votaciones: votaciones.datos
  });
  /** Crea la sesión y, si es de una serie en pausa o dejada, la vuelve a poner en curso. */
  const crearYReactivarSerie = async (datos, opciones) => {
    await accionesSesion.crear(datos, opciones);
    if (datos.tipo === 'Serie') {
      await accionesSeries.reactivar(datos).catch((err) => console.warn('No se pudo reactivar la serie:', err));
    }
  };
  const accionesVotaciones = useAccionesVotaciones(
    usuario,
    { votaciones: votaciones.datos, activas: sesiones, pendientes: porVer.datos },
    crearYReactivarSerie
  );

  /** Para el buscador: dónde está ya un título, ignorando lo que se está editando/programando. */
  const ubicacionDe = (excluir) => (titulo) =>
    buscarDuplicado(titulo, { sesiones, pendientes: porVer.datos, votaciones: votaciones.datos }, excluir);
  // "Por ver" necesita los títulos y sus carpetas
  const fuentePorVer = {
    cargando: porVer.cargando || carpetas.cargando,
    error: porVer.error || carpetas.error
  };

  const [vistaId, setVistaId] = useState(VISTAS[0].id);
  const vista = buscarVista(vistaId);

  // Formulario de sesión: cerrado (null), nueva ({}), editar ({ sesion }), programar desde Por ver ({ pendiente })
  // o los siguientes episodios de una serie en curso ({ serie })
  const [formulario, setFormulario] = useState(null);
  const formularioVisible = useUltimoValor(formulario); // conserva el contenido al cerrar
  const [sesionAEliminar, setSesionAEliminar] = useState(null);
  const [anadirPorVer, setAnadirPorVer] = useState(null); // null | { carpetaId }
  const [pendienteAQuitar, setPendienteAQuitar] = useState(null);
  const [vistaABorrar, setVistaABorrar] = useState(null);
  const [ajustesAbierto, setAjustesAbierto] = useState(false); // popup de cambiar nombre
  const [detalle, setDetalle] = useState(null); // título cuya ficha está abierta
  // El aviso del calendario espera a que se cierre el de notificaciones (si hay que mostrarlo)
  const [avisoNotificacionesAbierto, setAvisoNotificacionesAbierto] = useState(() => avisoInicialPendiente() !== null);
  const [votacionNuevaOpcion, setVotacionNuevaOpcion] = useState(null);
  // Se guarda con título y póster a la vista, como espera la confirmación
  const [votacionACancelar, setVotacionACancelar] = useState(null);

  // Asegura que este dispositivo recibe los avisos de la cuenta conectada (si ya dio permiso)
  useEffect(() => {
    sincronizarNotificaciones();
  }, [usuario.uid]);

  const cerrarSesion = async () => {
    await olvidarEsteDispositivo(); // antes de salir: después ya no hay permisos para borrarla
    await cerrarSesionUsuario();
  };

  const cambiarNombre = async (nuevoNombre) => {
    onUsuarioActualizado(await cambiarNombreUsuario(nuevoNombre));
  };

  const abrirParaCrear = () => setFormulario({});
  const abrirParaEditar = (sesion) => setFormulario({ sesion });
  const abrirParaProgramar = (pendiente) => setFormulario({ pendiente });
  const abrirParaSerie = (serie) => setFormulario({ serie });

  // Al programar un título de "Por ver", sale de la lista una vez creada la sesión
  const crearSesion = async (datos) => {
    const pendiente = formulario?.pendiente;
    await crearYReactivarSerie(datos, { desdePendienteId: pendiente?.id });
    if (pendiente) {
      await accionesPorVer.quitar(pendiente.id).catch((err) => {
        console.warn('Sesión creada, pero no se pudo quitar de Por ver:', err);
      });
    }
  };

  // Votar fecha en lugar de fijarla; si viene de "Por ver", sale de la lista hasta que se decida
  const proponerVotacion = (datos, fechas) =>
    accionesVotaciones.proponer(datos, fechas, { pendiente: formulario?.pendiente });

  const pedirCancelarVotacion = (votacion) =>
    setVotacionACancelar({
      id: votacion.id,
      titulo: votacion.datos.titulo,
      poster: votacion.datos.poster,
      desdePorVer: Boolean(votacion.desdePorVer)
    });

  const cancelarVotacion = (id) => {
    const votacion = votaciones.datos.find((v) => v.id === id);
    return votacion ? accionesVotaciones.cancelar(votacion) : Promise.resolve();
  };

  const sesionEditada = formularioVisible?.sesion;
  const pendienteAProgramar = formularioVisible?.pendiente;
  const serieAProgramar = formularioVisible?.serie;
  const plantilla = serieAProgramar
    ? { titulo: { tmdbId: serieAProgramar.tmdbId, titulo: serieAProgramar.titulo, tipo: 'Serie', anio: serieAProgramar.anio, poster: serieAProgramar.poster }, nota: '' }
    : pendienteAProgramar && {
    titulo: {
      tmdbId: pendienteAProgramar.tmdbId,
      titulo: pendienteAProgramar.titulo,
      tipo: pendienteAProgramar.tipo,
      anio: pendienteAProgramar.anio,
      poster: pendienteAProgramar.poster
    },
    nota: pendienteAProgramar.nota
  };

  const propsSesion = {
    usuarioActual: usuario.nombre,
    onToggleAsistencia: accionesSesion.alternarAsistencia,
    onEditar: abrirParaEditar,
    onEliminar: setSesionAEliminar,
    onMarcarVista: accionesSesion.marcarVista,
    onVerDetalles: setDetalle,
    // Evento ya rellenado en Google Calendar (inmediato, para sesiones de última hora)
    onAnadirCalendario: (sesion) =>
      window.open(enlaceEventoGoogle(sesion, window.location.origin), '_blank', 'noopener')
  };

  // Qué datos necesita cada vista y cómo se pinta
  const CONTENIDO = {
    lista: {
      fuente: { cargando: cartelera.cargando, error: cartelera.error },
      cargando: 'Abriendo taquilla...',
      pintar: () =>
        sesiones.length === 0 && votaciones.datos.length === 0 ? (
          <EstadoVacio
            icono={Popcorn}
            titulo="La sala está vacía"
            texto="Saca la primera entrada y elige qué película o serie vais a ver juntos este fin de semana."
            textoBoton="Sacar primer ticket"
            onAccion={abrirParaCrear}
          />
        ) : (
          <div className="space-y-8">
            {votaciones.datos.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-mono-ticket text-xs uppercase tracking-[0.2em] text-sky-300">
                  Votando fecha · {votaciones.datos.length}
                </h2>
                <AnimatePresence mode="popLayout">
                  {[...votaciones.datos]
                    .sort((a, b) => (a.creadoEn?.toMillis?.() ?? Infinity) - (b.creadoEn?.toMillis?.() ?? Infinity))
                    .map((votacion) => (
                      <TarjetaVotacion
                        key={votacion.id}
                        votacion={votacion}
                        usuarioActual={usuario.nombre}
                        ahora={ahora}
                        esAutor={accionesVotaciones.esAutor(votacion)}
                        acciones={accionesVotaciones}
                        onAnadirOpcion={setVotacionNuevaOpcion}
                        onCancelar={pedirCancelarVotacion}
                        onVerDetalles={setDetalle}
                      />
                    ))}
                </AnimatePresence>
              </section>
            )}
            {votaciones.error && <MensajeError>No se pudieron leer las votaciones: {votaciones.error}</MensajeError>}

            {sesiones.length > 0 && (
              <div className="space-y-5">
                <AnimatePresence mode="popLayout">
                  {sesiones.map((sesion, idx) => (
                    <SessionCard
                      key={sesion.id}
                      sesion={sesion}
                      index={idx}
                      emision={emisionDe(sesion, ahora)}
                      {...propsSesion}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )
    },
    calendario: {
      fuente: cartelera,
      cargando: 'Abriendo taquilla...',
      pintar: () => <WeeklyCalendar sesiones={sesiones} vistas={vistas} {...propsSesion} />
    },
    porVer: {
      fuente: fuentePorVer,
      cargando: 'Buscando la lista...',
      pintar: () => (
        <ListaPorVer
          pendientes={porVer.datos}
          carpetas={carpetas.datos}
          acciones={accionesPorVer}
          usuarioActual={usuario.nombre}
          onAnadir={(carpetaId) => setAnadirPorVer({ carpetaId })}
          onProgramar={abrirParaProgramar}
          onQuitar={setPendienteAQuitar}
          onVerDetalles={setDetalle}
          series={{ enCurso, acciones: accionesSeries, error: errorSeries, onProgramar: abrirParaSerie }}
        />
      )
    },
    vistas: {
      fuente: cartelera,
      cargando: 'Rebobinando...',
      pintar: () => (
        <ListaVistas
          sesiones={vistas}
          series={series.datos}
          error={errorSeries}
          usuarioActual={usuario.nombre}
          onDesmarcar={accionesSesion.desmarcar}
          onBorrar={setVistaABorrar}
          onVerDetalles={setDetalle}
          onValorar={(elemento, nota) =>
            elemento.esTemporada ? accionesSeries.valorar(elemento, nota) : accionesSesion.valorar(elemento, nota)
          }
        />
      )
    },
    estadisticas: {
      fuente: cartelera,
      cargando: 'Contando butacas...',
      pintar: () => <PanelEstadisticas vistas={vistas} series={series.datos} onVerDetalles={setDetalle} />
    },
    perfil: {
      fuente: cartelera,
      cargando: 'Buscando tu butaca...',
      pintar: () => (
        <PaginaPerfil
          usuario={usuario}
          vistas={vistas}
          series={series.datos}
          onCambiarNombre={() => setAjustesAbierto(true)}
          onIrAVistas={() => setVistaId('vistas')}
          onVerDetalles={setDetalle}
        />
      )
    }
  };

  const renderizarContenido = () => {
    const { fuente, cargando, pintar } = CONTENIDO[vista.id];
    if (fuente.cargando) return <Cargando mensaje={cargando} />;
    if (fuente.error) return <MensajeError>Error de conexión con Firestore: {fuente.error}</MensajeError>;
    return pintar();
  };

  return (
    <div className="min-h-screen film-grain text-zinc-100 flex flex-col">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[260px] bg-rose-500/10 blur-[120px] pointer-events-none -z-10" />

      <Navbar
        vista={vista.id}
        setVista={setVistaId}
        onAbrirModal={abrirParaCrear}
        totalSesiones={sesiones.length}
        usuario={usuario}
        onCerrarSesion={cerrarSesion}
        onAbrirPerfil={() => setVistaId('perfil')}
      />

      <main
        className={`flex-1 w-full ${vista.ancha ? 'max-w-6xl' : 'max-w-3xl'} mx-auto px-4 pt-8 sm:pt-10 transition-all duration-300`}
      >
        <div className="mb-8 text-center sm:text-left">
          <p className="font-mono-ticket text-xs uppercase tracking-[0.2em] text-rose-400 mb-1">
            {SUBTITULOS[vista.id] ?? 'Programación Oficial'}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-white">{vista.titulo}</h1>
        </div>

        {renderizarContenido()}
      </main>

      <AddModal
        abierto={formulario !== null}
        sesionAEditar={sesionEditada}
        plantilla={plantilla}
        anfitrion={sesionEditada ? sesionEditada.autor || sesionEditada.creadoPor : usuario.nombre}
        onCerrar={() => setFormulario(null)}
        onCrear={crearSesion}
        onProponer={proponerVotacion}
        onActualizar={accionesSesion.actualizar}
        ubicacionDe={ubicacionDe({ sesionId: sesionEditada?.id, pendienteId: pendienteAProgramar?.id })}
        // Las votaciones abiertas cuentan como programadas al sugerir los siguientes episodios
        historial={{ activas: [...sesiones, ...votaciones.datos.map((v) => ({ ...v.datos, id: v.id }))], vistas }}
      />

      <ConfirmDeleteModal
        sesion={sesionAEliminar}
        onCerrar={() => setSesionAEliminar(null)}
        onConfirmar={accionesSesion.eliminar}
      />

      <AnadirPorVerModal
        destino={anadirPorVer}
        carpetas={ordenarCarpetas(carpetas.datos)}
        onCerrar={() => setAnadirPorVer(null)}
        onAnadir={accionesPorVer.agregar}
        ubicacionDe={ubicacionDe({})}
      />

      <ModalConfirmacion
        elemento={pendienteAQuitar}
        onCerrar={() => setPendienteAQuitar(null)}
        onConfirmar={accionesPorVer.quitar}
        textos={TEXTOS_QUITAR_POR_VER}
        detalle={(p) => `${p.tipo} · ${p.anio}`}
      />

      <ModalConfirmacion
        elemento={vistaABorrar}
        onCerrar={() => setVistaABorrar(null)}
        onConfirmar={accionesSesion.borrarDelHistorial}
        textos={TEXTOS_BORRAR_VISTA}
        detalle={(s) => `Vista el ${formatearDia(s.fechaHora)}`}
      />

      <ModalNuevaOpcion
        votacion={votacionNuevaOpcion}
        onCerrar={() => setVotacionNuevaOpcion(null)}
        onAnadir={accionesVotaciones.nuevaOpcion}
      />

      <ModalConfirmacion
        elemento={votacionACancelar}
        onCerrar={() => setVotacionACancelar(null)}
        onConfirmar={cancelarVotacion}
        textos={{
          titulo: '¿Cancelar la votación?',
          subtitulo: votacionACancelar?.desdePorVer
            ? 'Se borrarán los votos y el título volverá a «Por ver».'
            : 'Se borrarán las fechas propuestas y los votos.',
          cancelar: 'Mantener',
          confirmar: 'Sí, cancelar',
          procesando: 'Cancelando...',
          error: 'No se pudo cancelar la votación. Inténtalo de nuevo.'
        }}
      />

      <SettingsModal
        abierto={ajustesAbierto}
        onCerrar={() => setAjustesAbierto(false)}
        usuario={usuario}
        onGuardarNombre={cambiarNombre}
      />

      <DetallesModal
        titulo={detalle}
        onCerrar={() => setDetalle(null)}
        onVerDetalles={setDetalle}
        estadoDe={(t) =>
          estadoDeTitulo(t, { activas: sesiones, pendientes: porVer.datos, vistas, votaciones: votaciones.datos })
        }
        onAnadirPorVer={(t, carpetaId) =>
          accionesPorVer.agregar(
            { tmdbId: t.tmdbId, titulo: t.titulo, tipo: t.tipo, anio: t.anio, poster: t.poster },
            '',
            carpetaId
          )
        }
      />

      {/* Avisos de la primera vez: primero notificaciones y, al cerrarlo, calendario */}
      <AvisoNotificaciones onCerrado={() => setAvisoNotificacionesAbierto(false)} />
      <AvisoCalendario usuario={usuario} activo={!avisoNotificacionesAbierto} />

      <Footer />
    </div>
  );
}
