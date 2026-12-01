import {
  agregarAPorVer,
  quitarDePorVer,
  marcarInteres,
  quitarInteres,
  guardarPosiciones,
  marcarPendienteComoVisto,
  moverACarpeta
} from '../services/porVer';
import {
  crearCarpeta,
  renombrarCarpeta,
  eliminarCarpeta,
  validarNombreCarpeta
} from '../services/carpetas';
import { entradasDeUsuario } from '../lib/nombres';
import { buscarDuplicado, mensajeDuplicado } from '../lib/titulos';

/**
 * Acciones sobre la lista "Por ver" y sus carpetas, en nombre del usuario conectado.
 * `sesionesActivas` y `votaciones`: para no añadir algo que ya está programado o votándose.
 */
export function useAccionesPorVer(
  usuario,
  { pendientes = [], carpetas = [], sesionesActivas = [], votaciones = [] } = {}
) {
  const agregar = async (titulo, nota = '', carpetaId = null) => {
    const duplicado = buscarDuplicado(titulo, { sesiones: sesionesActivas, pendientes, votaciones });
    if (duplicado) throw new Error(mensajeDuplicado(titulo, duplicado));
    await agregarAPorVer(titulo, nota.trim(), usuario.nombre, carpetaId);
  };

  const quitar = (id) => quitarDePorVer(id);

  const alternarInteres = (pendiente) => {
    const misEntradas = entradasDeUsuario(pendiente.interesados, usuario.nombre);
    return misEntradas.length > 0
      ? quitarInteres(pendiente.id, misEntradas)
      : marcarInteres(pendiente.id, usuario.nombre);
  };

  // Orden y carpeta elegidos arrastrando: [{ id, orden, carpetaId }]
  const guardarDisposicion = (cambios) => guardarPosiciones(cambios);

  const marcarVisto = (pendiente) => marcarPendienteComoVisto(pendiente, usuario.nombre);

  const mover = (pendiente, carpetaId) =>
    (pendiente.carpetaId ?? null) === (carpetaId ?? null) ? Promise.resolve() : moverACarpeta(pendiente.id, carpetaId);

  // --- Carpetas ---

  const nuevaCarpeta = (nombre) => crearCarpeta(validarNombreCarpeta(nombre, carpetas), usuario.nombre);

  const cambiarNombreCarpeta = (id, nombre) => renombrarCarpeta(id, validarNombreCarpeta(nombre, carpetas, id));

  const borrarCarpeta = (id) =>
    eliminarCarpeta(
      id,
      pendientes.filter((p) => p.carpetaId === id).map((p) => p.id)
    );

  return {
    agregar,
    quitar,
    alternarInteres,
    guardarDisposicion,
    marcarVisto,
    mover,
    nuevaCarpeta,
    cambiarNombreCarpeta,
    borrarCarpeta
  };
}
