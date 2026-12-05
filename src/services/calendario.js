// Vinculación con el calendario (Google Calendar, Apple, Outlook) por suscripción:
// cada usuario tiene una URL privada (/calendario/<token>.ics) que sirve
// netlify/functions/calendario.mjs con las sesiones a las que está apuntado.
// `calendarios/{uid}` = { token, creadoEn }. Borrarlo desvincula (la URL deja de funcionar).
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { COLECCIONES } from '../lib/colecciones';
import { enlaceSuscripcionGoogle } from '../lib/calendario';

const refCalendario = (uid) => doc(db, COLECCIONES.CALENDARIOS, uid);

/** Token secreto: 32 caracteres hexadecimales aleatorios. */
export const nuevoToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** URL del calendario de un token (https; los calendarios la aceptan también como webcal://). */
export const urlCalendario = (token) => `${window.location.origin}/calendario/${token}.ics`;

export const enlaceGoogleDeToken = (token) => enlaceSuscripcionGoogle(urlCalendario(token));

/** Escucha si el usuario tiene el calendario vinculado: callback(token | null). */
export const suscribirAVinculo = (uid, onToken, onError) =>
  onSnapshot(
    refCalendario(uid),
    (snap) => onToken(snap.exists() ? snap.get('token') : null),
    (error) => onError?.(error)
  );

export const guardarVinculo = (uid, token) => setDoc(refCalendario(uid), { token, creadoEn: serverTimestamp() });

export const borrarVinculo = (uid) => deleteDoc(refCalendario(uid));
