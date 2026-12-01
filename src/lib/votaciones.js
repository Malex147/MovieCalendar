// Reglas puras de las votaciones de fecha. Compartido con la Netlify Function.
//
// Documento `votaciones/{id}`:
//   { datos: { tmdbId, titulo, tipo, anio, poster, nota, ...episodios },
//     opciones: { [idOpcion]: { fechaHora, votos: { [slug]: nombre } } },
//     autor, creadoEn, desdePorVer: { id, ...pendiente } | null }

export const MIN_OPCIONES = 2;

/** Id de una opción a partir de su fecha: "2026-12-05T22:00" → "20261205T2200" (válido como campo). */
export const idOpcion = (fechaHora) => fechaHora.replace(/[-:]/g, '');

/** Opciones en orden de fecha, con sus votantes: [{ id, fechaHora, votantes: [nombres], total }]. */
export const opcionesOrdenadas = (votacion) =>
  Object.entries(votacion.opciones || {})
    .map(([id, opcion]) => {
      const votantes = Object.values(opcion.votos || {});
      return { id, fechaHora: opcion.fechaHora, votantes, total: votantes.length };
    })
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));

/** Ids de las opciones con más votos (puede haber empate). Vacío si nadie ha votado. */
export const opcionesGanadoras = (opciones) => {
  const maximo = Math.max(0, ...opciones.map((o) => o.total));
  return maximo === 0 ? [] : opciones.filter((o) => o.total === maximo).map((o) => o.id);
};

/** Personas distintas que han votado alguna opción. */
export const totalVotantes = (opciones) => new Set(opciones.flatMap((o) => o.votantes)).size;

/** Las opciones válidas al proponer: sin repetir y sin fechas pasadas. Lanza un Error legible. */
export const validarOpciones = (fechas, ahora) => {
  const unicas = [...new Set(fechas)];
  if (unicas.some((f) => f <= ahora)) throw new Error('Hay alguna opción en el pasado: quítala o cámbiala.');
  if (unicas.length < MIN_OPCIONES) throw new Error(`Añade al menos ${MIN_OPCIONES} opciones para votar.`);
  return unicas.sort();
};
