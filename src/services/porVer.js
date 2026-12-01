// Lista "Por ver": títulos que el grupo quiere ver pero aún sin fecha.
// Cada documento: { tmdbId, titulo, tipo, anio, poster, nota, propuestoPor, interesados[], carpetaId, orden, creadoEn }
// `orden` es la posición elegida arrastrando dentro de su carpeta (compartida por todo el grupo); menor = antes.
// `carpetaId` apunta a carpetasPorVer/{id}; null o ausente = sin carpeta.
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';
import { ahoraFechaHora } from '../lib/fechas';
import { claveTitulo } from '../lib/titulos';

const PASO_ORDEN = 1000;
/** Clave del apartado "Sin carpeta" en las disposiciones de la vista. */
export const CLAVE_SIN_CARPETA = '__sin-carpeta__';

const coleccionPorVer = () => collection(db, COLECCIONES.POR_VER);
const refPendiente = (id) => doc(db, COLECCIONES.POR_VER, id);

/** Posición de un pendiente; los antiguos sin `orden` usan su fecha de creación. */
export const ordenDe = (pendiente) =>
  pendiente.orden ?? pendiente.creadoEn?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;

/** Escucha la lista en tiempo real. Devuelve la función para dejar de escuchar. */
export const suscribirAPorVer = (onDatos, onError) =>
  onSnapshot(
    coleccionPorVer(),
    (snapshot) => onDatos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => onError?.(error)
  );

/**
 * Añade un título al final de la lista (o de la carpeta `carpetaId`, si se indica).
 * Quien lo propone queda marcado como interesado.
 */
export const agregarAPorVer = async ({ tmdbId, titulo, tipo, anio, poster }, nota, nombre, carpetaId = null) => {
  // El id es la clave del título ("pelicula-603"): así no puede estar dos veces en la lista
  const ref = refPendiente(claveTitulo({ tipo, tmdbId }));
  if ((await getDoc(ref)).exists()) {
    throw new Error(`«${titulo}» ya está en la lista.`);
  }
  await setDoc(ref, {
    tmdbId,
    titulo,
    tipo,
    anio,
    poster,
    nota,
    propuestoPor: nombre,
    interesados: [nombre],
    carpetaId,
    orden: Date.now(), // siempre mayor que los existentes → al final
    creadoEn: serverTimestamp()
  });
};

export const quitarDePorVer = (id) => deleteDoc(refPendiente(id));

/** Devuelve a la lista un título tal como estaba (p. ej. al cancelar su votación de fecha). */
export const restaurarEnPorVer = ({ id, ...pendiente }) => setDoc(refPendiente(id), pendiente);

/** Mueve un título a otra carpeta (null = sin carpeta), al final de esta. */
export const moverACarpeta = (id, carpetaId) =>
  updateDoc(refPendiente(id), { carpetaId: carpetaId ?? null, orden: Date.now() });

/**
 * Calcula qué títulos cambian de posición o de carpeta a partir de la disposición
 * arrastrada: `{ [carpetaId | null]: ids en orden }`. Devuelve [{ id, orden, carpetaId }].
 */
export const calcularCambiosDePosicion = (disposicion, porId) => {
  const vistos = new Set(); // defensa: un título nunca se escribe en dos carpetas
  return Object.entries(disposicion).flatMap(([clave, ids]) => {
    const carpetaId = clave === CLAVE_SIN_CARPETA ? null : clave;
    return ids.flatMap((id, indice) => {
      const pendiente = porId.get(id);
      const orden = (indice + 1) * PASO_ORDEN;
      if (!pendiente || vistos.has(id)) return [];
      vistos.add(id);
      const igual = pendiente.orden === orden && (pendiente.carpetaId ?? null) === carpetaId;
      return igual ? [] : [{ id, orden, carpetaId }];
    });
  });
};

/** Guarda en un solo paso las nuevas posiciones (y carpetas) de varios títulos. */
export const guardarPosiciones = async (cambios) => {
  if (cambios.length === 0) return;
  const batch = writeBatch(db);
  cambios.forEach(({ id, orden, carpetaId }) => batch.update(refPendiente(id), { orden, carpetaId }));
  await batch.commit();
};

/**
 * "Ya la vimos" sin haberla programado: pasa directamente al historial de vistas
 * (como sesión vista de hoy, con los interesados como asistentes) y sale de la lista.
 */
export const marcarPendienteComoVisto = async (pendiente, nombre) => {
  const { tmdbId, titulo, tipo, anio, poster, nota = '', propuestoPor, interesados = [] } = pendiente;
  const batch = writeBatch(db);

  batch.set(doc(collection(db, COLECCIONES.SESIONES)), {
    tmdbId,
    titulo,
    tipo,
    anio,
    poster,
    nota,
    fechaHora: ahoraFechaHora(),
    autor: propuestoPor || nombre,
    asistentes: interesados,
    creadoPor: nombre,
    creadoEn: serverTimestamp(),
    vista: true,
    vistaEn: serverTimestamp(),
    marcadaVistaPor: nombre
  });
  batch.delete(refPendiente(pendiente.id));

  await batch.commit();
};

export const marcarInteres = (id, nombre) =>
  updateDoc(refPendiente(id), { interesados: arrayUnion(nombre) });

/** Quita todas las grafías del nombre del usuario ("alex", "Álex"...). */
export const quitarInteres = (id, entradas) =>
  updateDoc(refPendiente(id), { interesados: arrayRemove(...entradas) });

/** Añade a un batch los cambios para renombrar a un usuario en la lista. */
export const renombrarEnPorVer = async (batch, nombreAnterior, nombreNuevo) => {
  const snapshot = await getDocs(coleccionPorVer());

  snapshot.forEach((docPendiente) => {
    const pendiente = docPendiente.data();
    const cambios = {};

    if (Array.isArray(pendiente.interesados) && pendiente.interesados.includes(nombreAnterior)) {
      cambios.interesados = [
        ...new Set(pendiente.interesados.map((p) => (p === nombreAnterior ? nombreNuevo : p)))
      ];
    }
    if (pendiente.propuestoPor === nombreAnterior) cambios.propuestoPor = nombreNuevo;

    if (Object.keys(cambios).length > 0) batch.update(docPendiente.ref, cambios);
  });
};
