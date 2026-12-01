import { LOGO_APP, NOMBRE_APP } from '../../lib/marca';

const TAMANOS = {
  normal: 'w-9 h-9 sm:w-10 sm:h-10',
  grande: 'w-12 h-12',
  enorme: 'w-20 h-20'
};

/** Icono de la marca (marca/icono.png, el mismo que el de la app instalada). */
export default function Logo({ tamano = 'normal', className = '' }) {
  return (
    <img
      src={LOGO_APP}
      alt={NOMBRE_APP}
      draggable={false}
      className={`rounded-2xl object-contain shrink-0 shadow-lg shadow-rose-500/20 ${TAMANOS[tamano]} ${className}`}
    />
  );
}
