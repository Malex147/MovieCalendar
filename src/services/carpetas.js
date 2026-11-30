// Carpetas de la lista "Por ver" (sagas, géneros...). Compartidas por todo el grupo.
// Cada documento: { nombre, creadoPor, creadoEn }
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';

export const LONGITUD_MAX_NOMBRE_CARPETA = 40;

const coleccionCarpetas = () => collection(db, COLECCIONES.CARPETAS_POR_VER);
const refCarpeta = (id) => doc(db, COLECCIONES.CARPETAS_POR_VER, id);

/** Valida y limpia el nombre; `existentes` evita repetir nombres (sin distinguir mayúsculas). */
export const validarNombreCarpeta = (nombre, existentes = [], idPropio = null) => {
  const limpio = (nombre || '').trim().replace(/\s+/g, ' ');
  if (!limpio) throw new Error('Ponle un nombre a la carpeta.');
  if (limpio.length > LONGITUD_MAX_NOMBRE_CARPETA) {
    throw new Error(`Máximo ${LONGITUD_MAX_NOMBRE_CARPETA} caracteres.`);
  }
  const repetida = existentes.some(
    (c) => c.id !== idPropio && c.nombre.toLocaleLowerCase('es') === limpio.toLocaleLowerCase('es')
  );
  if (repetida) throw new Error(`Ya hay una carpeta llamada «${limpio}».`);
  return limpio;
};

/** Escucha las carpetas en tiempo real. Devuelve la función para dejar de escuchar. */
export const suscribirACarpetas = (onDatos, onError) =>
  onSnapshot(
    coleccionCarpetas(),
    (snapshot) => onDatos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => onError?.(error)
  );

export const crearCarpeta = async (nombre, creadoPor) => {
  const ref = await addDoc(coleccionCarpetas(), { nombre, creadoPor, creadoEn: serverTimestamp() });
  return ref.id;
};

export const renombrarCarpeta = (id, nombre) => updateDoc(refCarpeta(id), { nombre });

/** Borra la carpeta; sus títulos NO se borran, pasan a "sin carpeta". */
export const eliminarCarpeta = async (id, idsDeSusTitulos) => {
  const batch = writeBatch(db);
  idsDeSusTitulos.forEach((idTitulo) =>
    batch.update(doc(db, COLECCIONES.POR_VER, idTitulo), { carpetaId: null })
  );
  batch.delete(refCarpeta(id));
  await batch.commit();
};

/** Orden de las carpetas: por fecha de creación (las recién creadas, sin fecha aún, al final). */
export const ordenarCarpetas = (carpetas) =>
  [...carpetas].sort(
    (a, b) =>
      (a.creadoEn?.toMillis?.() ?? Number.MAX_SAFE_INTEGER) - (b.creadoEn?.toMillis?.() ?? Number.MAX_SAFE_INTEGER)
  );
