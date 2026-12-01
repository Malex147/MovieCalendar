// Seguimiento de series del grupo: `series/{tmdbId}`.
// { tmdbId, titulo, anio, poster, estado, valoraciones: { T1: { [slug]: { nombre, nota, actualizadoEn } } } }
// `estado`: 'viendo' (o ausente) | 'pausa' | 'terminada' (dejada de seguir o archivada).
// El progreso NO se guarda aquí: sale de las sesiones (ver lib/series.js).
// El documento se crea la primera vez que hace falta (al pausar, valorar...).
import { collection, deleteField, doc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';
import { normalizarNombre } from '../lib/nombres';

const coleccionSeries = () => collection(db, COLECCIONES.SERIES);
const refSerie = (tmdbId) => doc(db, COLECCIONES.SERIES, String(tmdbId));
export const claveTemporada = (temporada) => `T${temporada}`;

/** Datos básicos del título, para que el documento se entienda por sí solo. */
const datosBase = ({ tmdbId, titulo, anio, poster }) => ({ tmdbId, titulo, anio: anio ?? null, poster: poster ?? null });

/** Escucha todas las series en tiempo real. Devuelve la función para dejar de escuchar. */
export const suscribirASeries = (onDatos, onError) =>
  onSnapshot(
    coleccionSeries(),
    (snapshot) => onDatos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (error) => onError?.(error)
  );

/** `serie`: { tmdbId, titulo, anio, poster }. */
export const cambiarEstadoSerie = (serie, estado) =>
  setDoc(refSerie(serie.tmdbId), { ...datosBase(serie), estado, actualizadoEn: serverTimestamp() }, { merge: true });

export const valorarTemporada = (serie, temporada, nombre, nota) =>
  setDoc(
    refSerie(serie.tmdbId),
    {
      ...datosBase(serie),
      valoraciones: {
        [claveTemporada(temporada)]: {
          [normalizarNombre(nombre)]: { nombre, nota, actualizadoEn: serverTimestamp() }
        }
      }
    },
    { merge: true }
  );

export const quitarValoracionTemporada = (tmdbId, temporada, nombre) =>
  updateDoc(refSerie(tmdbId), {
    [`valoraciones.${claveTemporada(temporada)}.${normalizarNombre(nombre)}`]: deleteField()
  });

/** Añade a un batch los cambios para mover las valoraciones de un usuario que se renombra. */
export const renombrarEnSeries = async (batch, nombreAnterior, nombreNuevo) => {
  const slugAnterior = normalizarNombre(nombreAnterior);
  const slugNuevo = normalizarNombre(nombreNuevo);
  const snapshot = await getDocs(coleccionSeries());

  snapshot.forEach((docSerie) => {
    const cambios = {};
    Object.entries(docSerie.data().valoraciones || {}).forEach(([temporada, porPersona]) => {
      const valoracion = porPersona?.[slugAnterior];
      if (!valoracion) return;
      if (slugNuevo !== slugAnterior) cambios[`valoraciones.${temporada}.${slugAnterior}`] = deleteField();
      cambios[`valoraciones.${temporada}.${slugNuevo}`] = { ...valoracion, nombre: nombreNuevo };
    });
    if (Object.keys(cambios).length > 0) batch.update(docSerie.ref, cambios);
  });
};
