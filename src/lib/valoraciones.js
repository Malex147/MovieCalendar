// Valoraciones con estrellas de las sesiones vistas.
// Se guardan en la sesión como `valoraciones: { [slug]: { nombre, nota } }`: una por persona,
// con el slug del nombre como clave para que no se repita aunque cambie la grafía.
import { normalizarNombre } from './nombres.js';

export const NOTA_MAXIMA = 5;
export const PASO_NOTA = 0.5;

/** De 0 a 5, en medias estrellas. */
export const esNotaValida = (nota) =>
  typeof nota === 'number' && nota >= 0 && nota <= NOTA_MAXIMA && Number.isInteger(nota / PASO_NOTA);

export const listaValoraciones = (sesion) => Object.values(sesion?.valoraciones || {});

export const miValoracion = (sesion, nombre) => sesion?.valoraciones?.[normalizarNombre(nombre)] ?? null;

/** Media del grupo (o null si nadie ha votado) y cuántos votos hay. */
export const resumenValoraciones = (sesion) => {
  const notas = listaValoraciones(sesion).map((v) => v.nota);
  if (notas.length === 0) return { media: null, total: 0 };
  return { media: notas.reduce((suma, n) => suma + n, 0) / notas.length, total: notas.length };
};

/** "4,5" / "3" para mostrar una nota o una media (máx. 1 decimal). */
export const formatearNota = (nota) => nota.toLocaleString('es-ES', { maximumFractionDigits: 1 });
