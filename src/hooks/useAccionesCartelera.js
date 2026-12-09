import {
  agregarSesion,
  actualizarSesion,
  eliminarSesion,
  apuntarse,
  desapuntarse,
  marcarComoVista,
  desmarcarVista,
  valorarSesion,
  quitarValoracion
} from '../services/sesiones';
import { esNotaValida } from '../lib/valoraciones';
import { avisarCambioCartelera } from '../services/notificaciones';
import { describirCambios } from '../lib/cambios';
import { entradasDeUsuario, estaApuntado } from '../lib/nombres';
import { buscarDuplicado, mensajeDuplicado } from '../lib/titulos';

/**
 * Acciones sobre la cartelera con sus reglas de negocio:
 * quién figura como anfitrión, quién queda apuntado, a quién se notifica
 * y que un mismo título no esté programado dos veces ni a la vez en "Por ver".
 *
 * `sesiones`: todas (para buscar por id). `activas`: las aún no vistas. `pendientes`: "Por ver".
 * `votaciones`: votaciones de fecha abiertas.
 */
export function useAccionesCartelera(usuario, sesiones, { activas = [], pendientes = [], votaciones = [] } = {}) {
  const buscarSesion = (id) => sesiones.find((s) => s.id === id);

  const comprobarDuplicado = (titulo, excluir) => {
    const duplicado = buscarDuplicado(titulo, { sesiones: activas, pendientes, votaciones }, excluir);
    if (duplicado) throw new Error(mensajeDuplicado(titulo, duplicado));
  };

  /**
   * `datos`: lo que rellena el formulario (título, fecha, nota...).
   * `desdePendienteId` / `desdeVotacionId`: al programar desde "Por ver" o fijar una votación,
   * ese título no cuenta como repetido. La votación se borra junto con la creación de la sesión.
   * `autor` y `asistentes`: por defecto, quien la crea (al fijar una votación: quien la
   * propuso y los que votaron esa fecha).
   */
  const crear = async (
    datos,
    { desdePendienteId, desdeVotacionId, autor = usuario.nombre, asistentes = [usuario.nombre] } = {}
  ) => {
    comprobarDuplicado(datos, { pendienteId: desdePendienteId, votacionId: desdeVotacionId });
    const sesionId = await agregarSesion({
      ...datos,
      autor, // quien propone es el anfitrión...
      asistentes: [...new Set([autor, ...asistentes])], // ...y queda apuntado automáticamente
      creadoPor: usuario.nombre
    }, { borrarVotacionId: desdeVotacionId });
    avisarCambioCartelera({ tipo: 'nueva', sesionId });
  };

  // Al editar no se tocan anfitrión ni asistentes, para no perder a nadie
  const actualizar = async (id, datos) => {
    const anterior = buscarSesion(id);
    comprobarDuplicado(datos, { sesionId: id });
    await actualizarSesion(
      id,
      { ...datos, editadoPor: usuario.nombre },
      { reprogramada: anterior?.fechaHora !== datos.fechaHora }
    );

    const cambios = describirCambios(anterior, datos);
    if (cambios.length > 0) avisarCambioCartelera({ tipo: 'cambio', sesionId: id, cambios });
  };

  const eliminar = async (id) => {
    const sesion = buscarSesion(id);
    await eliminarSesion(id);

    if (sesion) {
      const { titulo, fechaHora, asistentes = [] } = sesion;
      avisarCambioCartelera({ tipo: 'eliminada', sesion: { titulo, fechaHora, asistentes } });
    }
  };

  const alternarAsistencia = (sesion) => {
    const misEntradas = entradasDeUsuario(sesion.asistentes, usuario.nombre);
    return misEntradas.length > 0
      ? desapuntarse(sesion.id, misEntradas)
      : apuntarse(sesion.id, usuario.nombre);
  };

  // Historial de vistas: sin notificaciones, no cambia nada para quien iba a ir
  const marcarVista = (sesion) => marcarComoVista(sesion.id, usuario.nombre);
  const desmarcar = (sesion) => desmarcarVista(sesion.id);
  const borrarDelHistorial = (id) => eliminarSesion(id);

  /** Solo valora quien estaba apuntado. `nota` null = quitar la valoración. */
  const valorar = async (sesion, nota) => {
    if (!estaApuntado(sesion.asistentes, usuario.nombre)) {
      throw new Error('Solo puede valorarla quien fue a verla.');
    }
    if (nota === null) return quitarValoracion(sesion.id, usuario.nombre);
    if (!esNotaValida(nota)) throw new Error('La nota debe ir de 0 a 5, en medias estrellas.');
    return valorarSesion(sesion.id, usuario.nombre, nota);
  };

  return {
    crear,
    actualizar,
    eliminar,
    alternarAsistencia,
    marcarVista,
    desmarcar,
    borrarDelHistorial,
    valorar
  };
}
