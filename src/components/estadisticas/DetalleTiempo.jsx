const MINUTOS_DIA = 24 * 60;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Texto bajo un tiempo total (`tiempoViendo` de lib/estadisticas): en cuántas películas y
 * episodios y, si llega, en días.
 */
export default function DetalleTiempo({ tiempo }) {
  const { minutos, peliculas, episodios = 0, sinDuracion } = tiempo;
  if (peliculas === 0 && episodios === 0) {
    return sinDuracion > 0 ? 'Calculando duraciones...' : 'Películas y episodios de series';
  }
  const partes = [
    peliculas > 0 && plural(peliculas, 'película', 'películas'),
    episodios > 0 && plural(episodios, 'episodio', 'episodios')
  ].filter(Boolean);
  const dias = minutos / MINUTOS_DIA;
  return (
    <>
      En {partes.join(' y ')}
      {dias >= 1 && ` · ≈ ${dias.toLocaleString('es-ES', { maximumFractionDigits: 1 })} días`}
      {sinDuracion > 0 && <span className="block">Faltan {sinDuracion} por calcular</span>}
    </>
  );
}
