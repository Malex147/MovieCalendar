/**
 * Convierte el póster o el título de una tarjeta en un botón que abre la ficha.
 * Si no hay `onVerDetalles`, pinta el contenido tal cual.
 */
export default function BotonDetalles({ titulo, onVerDetalles, className = '', children }) {
  if (!onVerDetalles) return children;
  return (
    <button
      type="button"
      onClick={() => onVerDetalles(titulo)}
      title="Ver ficha"
      aria-label={`Ver ficha de ${titulo.titulo}`}
      className={`text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400 ${className}`}
    >
      {children}
    </button>
  );
}
