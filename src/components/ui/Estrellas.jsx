import { useState } from 'react';
import { Star, StarHalf } from '@phosphor-icons/react';
import { NOTA_MAXIMA, PASO_NOTA, formatearNota } from '../../lib/valoraciones';

const POSICIONES = Array.from({ length: NOTA_MAXIMA }, (_, i) => i + 1);

/** Una estrella llena, media o vacía según `nota` (redondeada a medias). */
function IconoEstrella({ posicion, nota, className }) {
  const redondeada = Math.round(nota / PASO_NOTA) * PASO_NOTA;
  if (redondeada >= posicion) return <Star weight="fill" className={`text-amber-400 ${className}`} />;
  if (redondeada >= posicion - PASO_NOTA) return <StarHalf weight="fill" className={`text-amber-400 ${className}`} />;
  return <Star weight="bold" className={`text-zinc-600 ${className}`} />;
}

/** Estrellas de solo lectura (p. ej. la media del grupo). */
export function Estrellas({ nota, className = 'w-3 h-3' }) {
  return (
    <span className="inline-flex items-center gap-px" role="img" aria-label={`${formatearNota(nota)} de ${NOTA_MAXIMA} estrellas`}>
      {POSICIONES.map((p) => (
        <IconoEstrella key={p} posicion={p} nota={nota} className={className} />
      ))}
    </span>
  );
}

/**
 * Selector de 0 a 5 estrellas en medias. Cada estrella tiene dos zonas: la mitad izquierda
 * pone media y la derecha la entera. El botón "0" da cero estrellas; volver a pulsar la
 * nota que ya tienes la quita (`onCambiar(null)`).
 *
 * Al pasar el ratón se previsualiza la nota. Solo con ratón: en pantallas táctiles el
 * navegador simula la entrada del "ratón" al tocar, pero nunca la salida, y la
 * previsualización se quedaría puesta (p. ej. estrellas rellenas tras quitar la nota).
 */
export function SelectorEstrellas({ nota, onCambiar, deshabilitado = false }) {
  const [previa, setPrevia] = useState(null); // nota bajo el ratón
  const mostrada = previa ?? nota ?? 0;

  const elegir = (valor) => {
    setPrevia(null); // tras pulsar se ve la nota real, no la previsualización
    onCambiar(valor === nota ? null : valor);
  };

  const previsualizar = (valor) => (e) => {
    if (e.pointerType === 'mouse') setPrevia(valor);
  };

  const botonMitad = (valor, lado) => (
    <button
      key={lado}
      type="button"
      disabled={deshabilitado}
      onClick={() => elegir(valor)}
      onPointerEnter={previsualizar(valor)}
      aria-label={`${formatearNota(valor)} ${valor === 1 ? 'estrella' : 'estrellas'}`}
      aria-pressed={nota === valor}
      className={`absolute inset-y-0 w-1/2 ${lado === 'izq' ? 'left-0' : 'right-0'} cursor-pointer disabled:cursor-wait`}
    />
  );

  return (
    <div className="inline-flex items-center gap-1" onPointerLeave={() => setPrevia(null)}>
      <button
        type="button"
        disabled={deshabilitado}
        onClick={() => elegir(0)}
        onPointerEnter={previsualizar(0)}
        aria-label="0 estrellas"
        aria-pressed={nota === 0}
        className={`font-mono-ticket text-[10px] w-5 h-5 rounded-full border transition cursor-pointer disabled:cursor-wait ${
          nota === 0 ? 'bg-amber-400 text-zinc-950 border-amber-400 font-bold' : 'border-white/15 text-zinc-500 hover:text-zinc-200'
        }`}
      >
        0
      </button>
      <div className="inline-flex">
        {POSICIONES.map((p) => (
          <span key={p} className="relative inline-flex p-px">
            <IconoEstrella posicion={p} nota={mostrada} className="w-[18px] h-[18px]" />
            {botonMitad(p - PASO_NOTA, 'izq')}
            {botonMitad(p, 'der')}
          </span>
        ))}
      </div>
    </div>
  );
}
