// Acceso a la colección de sesiones: la cartelera y, con `vista: true`, el historial de vistas.
// `vista`: true = vista; false = desmarcada a mano (no se marca sola); ausente = se marcará
// sola al llegar su hora (ver lib/titulos.js).
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  updateDoc,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';
import { normalizarNombre } from '../lib/nombres';

const coleccionSesiones = () => collection(db, COLECCIONES.SESIONES);
const refSesion = (id) => doc(db, COLECCIONES.SESIONES, id);

/** Escucha la cartelera en tiempo real, ordenada por fecha. Devuelve la función para dejar de escuchar. */
export const suscribirACartelera = (onDatos, onError) =>
  onSnapshot(
    query(coleccionSesiones(), orderBy('fechaHora', 'asc')),
    (snapshot) => onDatos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => onError?.(error)
  );

/**
 * Crea una sesión y devuelve su id.
 * `borrarVotacionId`: al fijar una votación de fecha, se borra en la misma escritura
 * (o las dos cosas o ninguna: nunca queda la sesión creada con la votación aún abierta).
 */
export const agregarSesion = async (nuevaSesion, { borrarVotacionId } = {}) => {
  const ref = doc(coleccionSesiones());
  const batch = writeBatch(db);
  batch.set(ref, {
    ...nuevaSesion,
    asistentes: nuevaSesion.asistentes || [],
    creadoEn: serverTimestamp()
  });
  if (borrarVotacionId) batch.delete(doc(db, COLECCIONES.VOTACIONES, borrarVotacionId));
  await batch.commit();
  return ref.id;
};

/**
 * Edita una sesión. Si cambia de fecha (`reprogramada`), vuelve a pasar sola a "vistas"
 * cuando llegue su nueva hora (aunque antes alguien la hubiera desmarcado) y el
 * recordatorio se envía otra vez (netlify/functions/recordatorios.mjs).
 */
export const actualizarSesion = (id, datosActualizados, { reprogramada = false } = {}) =>
  updateDoc(
    refSesion(id),
    reprogramada
      ? // Nueva fecha: vuelve a pasar sola a vistas y a enviar el recordatorio a su hora
        { ...datosActualizados, vista: deleteField(), recordatorioEnviado: deleteField() }
      : datosActualizados
  );

export const eliminarSesion = (id) => deleteDoc(refSesion(id));

/** Pasa una sesión al historial de "Vistas" (deja de salir en la cartelera y la parrilla). */
export const marcarComoVista = (id, nombre) =>
  updateDoc(refSesion(id), { vista: true, vistaEn: serverTimestamp(), marcadaVistaPor: nombre });

/** Pasa al historial, de una vez, las sesiones a las que ya les ha llegado su hora. */
export const marcarVencidasComoVistas = async (ids) => {
  if (ids.length === 0) return;
  const batch = writeBatch(db);
  ids.forEach((id) =>
    batch.update(refSesion(id), { vista: true, vistaEn: serverTimestamp(), vistaAutomatica: true })
  );
  await batch.commit();
};

/**
 * Deshace "vista": la sesión vuelve a la cartelera. Queda con `vista: false` para que,
 * si su hora ya pasó, no vuelva a marcarse sola.
 */
export const desmarcarVista = (id) =>
  updateDoc(refSesion(id), {
    vista: false,
    vistaEn: deleteField(),
    marcadaVistaPor: deleteField(),
    vistaAutomatica: deleteField()
  });

/** Guarda en la sesión la duración (min) y los géneros de TMDB, para las estadísticas. */
export const guardarFichaBasica = (sesionId, { duracion, generos }) =>
  updateDoc(refSesion(sesionId), { duracion, generos });

/** Guarda (o cambia) la nota de una persona en una sesión vista. */
export const valorarSesion = (sesionId, nombre, nota) =>
  updateDoc(refSesion(sesionId), {
    [`valoraciones.${normalizarNombre(nombre)}`]: { nombre, nota, actualizadoEn: serverTimestamp() }
  });

export const quitarValoracion = (sesionId, nombre) =>
  updateDoc(refSesion(sesionId), { [`valoraciones.${normalizarNombre(nombre)}`]: deleteField() });

export const apuntarse = (sesionId, nombre) =>
  updateDoc(refSesion(sesionId), { asistentes: arrayUnion(nombre) });

/** Quita todas las grafías del nombre del usuario ("alex", "Álex"...) de la lista. */
export const desapuntarse = (sesionId, entradas) =>
  updateDoc(refSesion(sesionId), { asistentes: arrayRemove(...entradas) });

/**
 * Añade a un batch los cambios para renombrar a un usuario en todas las sesiones
 * (asistentes, anfitrión y creador).
 */
export const renombrarEnSesiones = async (batch, nombreAnterior, nombreNuevo) => {
  const snapshot = await getDocs(coleccionSesiones());

  snapshot.forEach((docSesion) => {
    const sesion = docSesion.data();
    const cambios = {};

    if (Array.isArray(sesion.asistentes) && sesion.asistentes.includes(nombreAnterior)) {
      cambios.asistentes = [
        ...new Set(sesion.asistentes.map((p) => (p === nombreAnterior ? nombreNuevo : p)))
      ];
    }
    if (sesion.autor === nombreAnterior) cambios.autor = nombreNuevo;
    if (sesion.creadoPor === nombreAnterior) cambios.creadoPor = nombreNuevo;

    // La valoración va con la clave del slug: si cambia, se mueve a la nueva
    const slugAnterior = normalizarNombre(nombreAnterior);
    const valoracion = sesion.valoraciones?.[slugAnterior];
    if (valoracion) {
      const slugNuevo = normalizarNombre(nombreNuevo);
      if (slugNuevo !== slugAnterior) cambios[`valoraciones.${slugAnterior}`] = deleteField();
      cambios[`valoraciones.${slugNuevo}`] = { ...valoracion, nombre: nombreNuevo };
    }

    if (Object.keys(cambios).length > 0) batch.update(docSesion.ref, cambios);
  });
};
