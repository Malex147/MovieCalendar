import { useEffect, useMemo, useRef, useState } from 'react';
import { CLAVE_SIN_CARPETA, calcularCambiosDePosicion, ordenDe } from '../services/porVer';

// Con teclado cada flecha mueve: se guarda cuando se deja de mover un momento
const ESPERA_GUARDADO_MS = 700;

/** Disposición guardada en Firestore: { [carpetaId | CLAVE_SIN_CARPETA]: ids en orden }. */
const disposicionGuardada = (pendientes, carpetas) => {
  const disposicion = { [CLAVE_SIN_CARPETA]: [] };
  carpetas.forEach((c) => {
    disposicion[c.id] = [];
  });
  [...pendientes]
    .sort((a, b) => ordenDe(a) - ordenDe(b))
    .forEach((p) => {
      // Un título cuya carpeta ya no existe va a "Sin carpeta"
      const clave = p.carpetaId && disposicion[p.carpetaId] ? p.carpetaId : CLAVE_SIN_CARPETA;
      disposicion[clave].push(p.id);
    });
  return disposicion;
};

/**
 * Mantiene la disposición local mientras se arrastra, adaptándola a cambios remotos:
 * quita lo que ya no existe y coloca al final de su carpeta lo que aparece nuevo.
 */
const reconciliar = (local, guardada) => {
  const existentes = new Set(Object.values(guardada).flat());
  const resultado = {};
  const colocados = new Set();
  Object.keys(guardada).forEach((clave) => {
    resultado[clave] = (local[clave] || []).filter((id) => existentes.has(id) && !colocados.has(id));
    resultado[clave].forEach((id) => colocados.add(id));
  });
  Object.entries(guardada).forEach(([clave, ids]) => {
    ids.filter((id) => !colocados.has(id)).forEach((id) => resultado[clave].push(id));
  });
  return resultado;
};

/**
 * Estado del "tablero" de Por ver: qué títulos hay en cada carpeta y en qué orden,
 * incluido arrastrar de una carpeta a otra. Mientras se arrastra se usa una disposición
 * local; al soltar se guardan solo los títulos que han cambiado de sitio o de carpeta.
 */
export function useTableroPorVer(pendientes, carpetas, onGuardar) {
  const guardada = useMemo(() => disposicionGuardada(pendientes, carpetas), [pendientes, carpetas]);
  const porId = useMemo(() => new Map(pendientes.map((p) => [p.id, p])), [pendientes]);

  const [local, setLocal] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [error, setError] = useState('');
  const disposicion = local ? reconciliar(local, guardada) : guardada;

  // Estado del guardado que no afecta al pintado
  const ref = useRef({ arrastrando: false, temporizador: null, pendiente: null, disposicion, porId });
  useEffect(() => {
    ref.current.disposicion = disposicion;
    ref.current.porId = porId;
  });

  const guardar = async () => {
    const estado = ref.current;
    clearTimeout(estado.temporizador);
    if (estado.arrastrando || !estado.pendiente) return;

    const cambios = calcularCambiosDePosicion(estado.pendiente, estado.porId);
    estado.pendiente = null;
    try {
      await onGuardar(cambios);
      setError('');
    } catch (err) {
      console.error('Error guardando el orden:', err);
      setError('No se pudo guardar el nuevo orden. Inténtalo de nuevo.');
    } finally {
      // Si mientras tanto se ha vuelto a mover, se conserva esa disposición local
      if (!ref.current.pendiente) setLocal(null);
    }
  };

  // Al salir de la vista, guardar lo que quede pendiente
  useEffect(() => () => guardar(), []); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Nuevo orden de una carpeta. Al pasar de una carpeta a otra se llama dos veces seguidas
   * (sin el título en la de origen, con él en la de destino), así que se encadena sobre el último estado.
   * Aquí NO se reconcilia: entre esas dos llamadas el título no está en ninguna carpeta, y
   * reconciliar lo devolvería a la suya y acabaría duplicado. Solo se reconcilia al pintar.
   */
  const reordenar = (clave, ids) => {
    setLocal((previa) => {
      const siguiente = { ...(previa ?? ref.current.disposicion), [clave]: ids };
      ref.current.pendiente = siguiente;
      return siguiente;
    });
    clearTimeout(ref.current.temporizador);
    ref.current.temporizador = setTimeout(guardar, ESPERA_GUARDADO_MS);
  };

  const empezarArrastre = () => {
    ref.current.arrastrando = true;
    setArrastrando(true);
  };

  const soltar = () => {
    ref.current.arrastrando = false;
    setArrastrando(false);
    guardar();
  };

  /** Títulos que han entrado en esta carpeta durante el arrastre (no estaban guardados en ella). */
  const recienLlegados = (clave) => {
    const suyos = new Set(guardada[clave] || []);
    return (disposicion[clave] || []).filter((id) => !suyos.has(id));
  };

  return { disposicion, porId, arrastrando, error, reordenar, empezarArrastre, soltar, recienLlegados };
}
