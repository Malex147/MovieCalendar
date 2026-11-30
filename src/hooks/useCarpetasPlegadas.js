import { useState } from 'react';

const CLAVE = 'salaPrivada.carpetasPlegadas';

const leer = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLAVE) || '[]'));
  } catch {
    return new Set();
  }
};

const guardar = (ids) => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify([...ids]));
  } catch {
    // sin almacenamiento: se olvida al recargar, no es grave
  }
};

/** Qué carpetas tiene plegadas este dispositivo (preferencia personal, no compartida). */
export function useCarpetasPlegadas() {
  const [plegadas, setPlegadas] = useState(leer);

  const alternar = (id) =>
    setPlegadas((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      guardar(siguiente);
      return siguiente;
    });

  return { estaPlegada: (id) => plegadas.has(id), alternar };
}
