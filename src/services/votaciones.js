// Votaciones de fecha: una sesión propuesta con varias fechas posibles que el grupo vota.
// Al fijar una fecha se convierte en sesión normal y la votación se borra.
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';
import { normalizarNombre } from '../lib/nombres';
import { idOpcion } from '../lib/votaciones';

const coleccionVotaciones = () => collection(db, COLECCIONES.VOTACIONES);
const refVotacion = (id) => doc(db, COLECCIONES.VOTACIONES, id);

export const suscribirAVotaciones = (onDatos, onError) =>
  onSnapshot(
    coleccionVotaciones(),
    (snapshot) => onDatos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => onError?.(error)
  );

/**
 * Crea la votación. Quien la propone queda votando todas sus opciones.
 * `desdePorVer`: el pendiente del que viene (para devolverlo a "Por ver" si se cancela).
 */
export const crearVotacion = async ({ datos, fechas, autor, desdePorVer = null }) => {
  const slug = normalizarNombre(autor);
  const opciones = Object.fromEntries(
    fechas.map((fechaHora) => [idOpcion(fechaHora), { fechaHora, votos: { [slug]: autor } }])
  );
  const ref = await addDoc(coleccionVotaciones(), {
    datos,
    opciones,
    autor,
    desdePorVer,
    creadoEn: serverTimestamp()
  });
  return ref.id;
};

/** Marca o quita el voto de una persona en una opción. */
export const cambiarVoto = (id, opcionId, nombre, votar) =>
  updateDoc(refVotacion(id), {
    [`opciones.${opcionId}.votos.${normalizarNombre(nombre)}`]: votar ? nombre : deleteField()
  });

/** Añade una fecha (o la reutiliza si ya estaba) con el voto de quien la añade. */
export const anadirOpcion = (id, fechaHora, nombre) =>
  updateDoc(refVotacion(id), {
    [`opciones.${idOpcion(fechaHora)}.fechaHora`]: fechaHora,
    [`opciones.${idOpcion(fechaHora)}.votos.${normalizarNombre(nombre)}`]: nombre
  });

export const quitarOpcion = (id, opcionId) =>
  updateDoc(refVotacion(id), { [`opciones.${opcionId}`]: deleteField() });

export const eliminarVotacion = (id) => deleteDoc(refVotacion(id));

/** Añade a un batch los cambios para renombrar a un usuario en las votaciones. */
export const renombrarEnVotaciones = async (batch, nombreAnterior, nombreNuevo) => {
  const slugAnterior = normalizarNombre(nombreAnterior);
  const slugNuevo = normalizarNombre(nombreNuevo);
  const snapshot = await getDocs(coleccionVotaciones());

  snapshot.forEach((docVotacion) => {
    const votacion = docVotacion.data();
    const cambios = {};
    if (votacion.autor === nombreAnterior) cambios.autor = nombreNuevo;

    // Copia del título de "Por ver" que se devuelve a la lista si se cancela la votación
    const pendiente = votacion.desdePorVer;
    if (pendiente?.propuestoPor === nombreAnterior) cambios['desdePorVer.propuestoPor'] = nombreNuevo;
    if (Array.isArray(pendiente?.interesados) && pendiente.interesados.includes(nombreAnterior)) {
      cambios['desdePorVer.interesados'] = [
        ...new Set(pendiente.interesados.map((p) => (p === nombreAnterior ? nombreNuevo : p)))
      ];
    }

    Object.entries(votacion.opciones || {}).forEach(([opcionId, opcion]) => {
      if (!opcion.votos?.[slugAnterior]) return;
      if (slugNuevo !== slugAnterior) cambios[`opciones.${opcionId}.votos.${slugAnterior}`] = deleteField();
      cambios[`opciones.${opcionId}.votos.${slugNuevo}`] = nombreNuevo;
    });

    if (Object.keys(cambios).length > 0) batch.update(docVotacion.ref, cambios);
  });
};
