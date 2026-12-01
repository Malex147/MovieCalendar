import {
  anadirOpcion,
  cambiarVoto,
  crearVotacion,
  eliminarVotacion,
  quitarOpcion
} from '../services/votaciones';
import { quitarDePorVer, restaurarEnPorVer } from '../services/porVer';
import { avisarCambioCartelera } from '../services/notificaciones';
import { ahoraFechaHora } from '../lib/fechas';
import { mismoNombre, normalizarNombre } from '../lib/nombres';
import { buscarDuplicado, mensajeDuplicado } from '../lib/titulos';
import { opcionesOrdenadas, validarOpciones } from '../lib/votaciones';

/**
 * Votaciones de fecha: proponer varias fechas, votarlas y fijar la definitiva.
 * Solo quien propone la votación puede cambiar sus opciones, fijarla o cancelarla.
 *
 * `crearSesion(datos, opciones)`: la acción `crear` de la cartelera (con sus avisos).
 */
export function useAccionesVotaciones(usuario, { votaciones = [], activas = [], pendientes = [] }, crearSesion) {
  const esAutor = (votacion) => mismoNombre(votacion.autor, usuario.nombre);
  const comprobarAutor = (votacion) => {
    if (!esAutor(votacion)) throw new Error(`Solo ${votacion.autor} puede cambiar esta votación.`);
  };

  /**
   * Crea la votación con los datos del formulario (sin fecha) y las fechas propuestas.
   * Si viene de "Por ver" (`pendiente`), sale de la lista y se guarda para poder devolverlo.
   */
  const proponer = async (datos, fechas, { pendiente } = {}) => {
    const duplicado = buscarDuplicado(datos, { sesiones: activas, pendientes, votaciones }, { pendienteId: pendiente?.id });
    if (duplicado) throw new Error(mensajeDuplicado(datos, duplicado));
    const opciones = validarOpciones(fechas, ahoraFechaHora());

    const votacionId = await crearVotacion({ datos, fechas: opciones, autor: usuario.nombre, desdePorVer: pendiente ?? null });
    if (pendiente) {
      await quitarDePorVer(pendiente.id).catch((err) => console.warn('No se pudo quitar de Por ver:', err));
    }
    avisarCambioCartelera({ tipo: 'votacion', votacionId });
  };

  /** Marca o quita "me viene bien" en una opción. */
  const alternarVoto = (votacion, opcionId) => {
    const votada = Boolean(votacion.opciones?.[opcionId]?.votos?.[normalizarNombre(usuario.nombre)]);
    return cambiarVoto(votacion.id, opcionId, usuario.nombre, !votada);
  };

  const nuevaOpcion = (votacion, fechaHora) => {
    comprobarAutor(votacion);
    if (fechaHora <= ahoraFechaHora()) throw new Error('Esa fecha ya ha pasado.');
    return anadirOpcion(votacion.id, fechaHora, usuario.nombre);
  };

  const borrarOpcion = (votacion, opcionId) => {
    comprobarAutor(votacion);
    if (Object.keys(votacion.opciones || {}).length <= 1) throw new Error('Tiene que quedar al menos una opción.');
    return quitarOpcion(votacion.id, opcionId);
  };

  /** Fija la fecha: crea la sesión con quienes votaron esa opción y borra la votación. */
  const fijar = async (votacion, opcionId) => {
    comprobarAutor(votacion);
    const opcion = opcionesOrdenadas(votacion).find((o) => o.id === opcionId);
    if (!opcion) throw new Error('Esa opción ya no existe.');

    await crearSesion(
      { ...votacion.datos, fechaHora: opcion.fechaHora },
      { desdeVotacionId: votacion.id, autor: votacion.autor, asistentes: opcion.votantes }
    );
    await eliminarVotacion(votacion.id);
  };

  /** Cancela la votación; si venía de "Por ver", vuelve a la lista tal como estaba. */
  const cancelar = async (votacion) => {
    comprobarAutor(votacion);
    if (votacion.desdePorVer) await restaurarEnPorVer(votacion.desdePorVer);
    await eliminarVotacion(votacion.id);
  };

  return { esAutor, proponer, alternarVoto, nuevaOpcion, borrarOpcion, fijar, cancelar };
}
