# Zorzine

Cartelera privada para quedar con los amigos a ver películas y series: programar sesiones,
apuntarse con un clic y recibir avisos en el móvil cuando algo cambia o cuando empieza la sesión.

**Stack:** React + Vite + Tailwind · Firebase (Auth + Firestore) · TMDB · Netlify (hosting + Functions) · Web Push.

## Puesta en marcha

```bash
npm install
cp .env.example .env   # y rellena los valores
npm run dev
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (antes regenera los iconos; las notificaciones no se envían en local) |
| `npm run build` | Compilación de producción en `dist/` (antes regenera los iconos) |
| `npm run iconos` | Genera todos los iconos desde `marca/icono.png` |
| `npm run lint` | ESLint |

### Cambiar el icono o el nombre

- **Icono:** sustituye `marca/icono.png` (mejor cuadrada, 1024×1024; si no lo es, se completa con
  el color de su borde) y arranca `npm run dev` o compila. Se generan solos el icono de la app
  (Android/PC/iPhone), el favicon y el logo de la cabecera en `public/icons/`, y los enlaces llevan
  una versión (`?v=…`) para que el navegador no muestre los antiguos.
- **Nombre:** `src/lib/marca.js`, más `index.html`, `public/manifest.webmanifest` y `public/sw.js`.
  No cambies `salaprivada.local` (dominio interno de las cuentas) ni las claves `salaPrivada.*`
  de `localStorage`: romperían el acceso y las preferencias guardadas.
- En el móvil: Android actualiza nombre e icono solo (puede tardar un día); en iPhone hay que
  borrar la app de la pantalla de inicio y volver a añadirla.

Las variables de entorno están documentadas en [`.env.example`](.env.example). En Netlify hacen falta
las mismas, y `VITE_*` debe ir en `SECRETS_SCAN_OMIT_KEYS`.

## Estructura

```
src/
├── App.jsx              Elige pantalla: comprobando sesión / acceso / cartelera
├── pages/Cartelera.jsx  Pantalla principal del usuario conectado
├── hooks/               Estado y reglas de negocio (useAuth, useColeccionEnVivo, useAccionesCartelera…)
├── services/            Acceso a datos externos, sin React
│   ├── firebase.js        Inicialización
│   ├── auth.js            Registro, acceso y cambio de nombre
│   ├── sesiones.js        CRUD de la cartelera y asistencia
│   ├── porVer.js          Lista "Por ver" (títulos sin fecha) e interés
│   ├── votaciones.js      Votaciones de fecha (varias fechas propuestas que el grupo vota)
│   ├── carpetas.js        Carpetas de "Por ver" (sagas, géneros...)
│   ├── notificaciones.js  Suscripción push y aviso al servidor
│   └── tmdb.js            Búsqueda y ficha de TMDB (detalles, plataformas en España, saga), con caché
├── lib/                 Funciones puras compartidas con la Netlify Function
│   └── nombres.js · fechas.js · cambios.js · colecciones.js
└── components/
    ├── ui/              Piezas genéricas (Modal, MensajeError, Cargando, Logo, estilos)
    ├── layout/          Navbar, menú móvil, footer
    ├── auth/            Pantalla de acceso
    ├── sesiones/        Ticket, parrilla semanal, botones de asistencia y acciones
    ├── porVer/          Lista "Por ver": carpetas y tarjetas que se arrastran (Reorder.Board,
    │                    estado en hooks/useTableroPorVer.js) y popups de añadir/mover
    ├── vistas/          Historial "Ya vistas", agrupado por meses
    ├── votaciones/      Tarjeta de votación de fecha (en Tickets) y popup para añadir fechas
    ├── detalles/        Ficha de un título (se abre al pulsar póster o título en cualquier tarjeta)
    ├── formulario/      Popup de sesión: buscador, calendario, selector de hora
    └── ajustes/         Perfil y notificaciones

netlify/functions/notificar.mjs   Envía las notificaciones push (cambios en la cartelera)
netlify/functions/recordatorios.mjs  Cada 5 min: "¡Empieza X!" a los apuntados (hora de Europe/Madrid)
netlify/functions/calendario.mjs  /calendario/<token>.ics: calendario privado de cada usuario (Google/Apple/Outlook)
netlify/lib/push.mjs              Código común de las funciones (Firestore y envío push)
scripts/generar-iconos.mjs        Iconos de la app desde marca/icono.png
public/sw.js                      Service worker (instalación PWA + push)
```

### Reglas que sigue el código

- **Componentes solo pintan**; la lógica vive en `hooks/` y el acceso a datos en `services/`.
- **Nada duplicado:** normalización de nombres y formato de fechas están solo en `lib/` y los usa
  también el servidor.
- **Sin diálogos nativos** (`alert`, `confirm`, `<input type="date">`): todo con componentes propios.
- Las fechas de sesión se guardan como hora local sin zona (`"YYYY-MM-DDTHH:mm"`); usa siempre
  `lib/fechas.js` para leerlas o formatearlas.

## Datos (Firestore)

- `usuarios/{slug}` — reserva del nombre único: `uid`, `nombre`, `slug`.
- `sesiones/{id}` — `tmdbId`, `titulo`, `tipo`, `anio`, `poster`, `fechaHora`, `autor`, `nota`,
  `asistentes[]`, `creadoPor`, `editadoPor`, `creadoEn`. Con `vista: true` (+ `vistaEn`,
  `marcadaVistaPor` o `vistaAutomatica`) sale de la cartelera y la parrilla y aparece en "Ya vistas".
  Mientras dura (inicio + `duracion` de TMDB; en series, por episodio × episodios) sale en Tickets
  como «En emisión» (`emisionDe`); al terminar pasa sola a vistas (`estaVista`); `vista: false` significa
  que alguien la desmarcó y ya no se marca sola (hasta que se cambie su fecha).
  `valoraciones: { [slug]: { nombre, nota, actualizadoEn } }` guarda la nota de cada asistente
  (0–5 en medias estrellas, `lib/valoraciones.js`); solo valora quien estaba apuntado.
  Las sesiones de series pueden indicar `temporada`, `episodioDesde` y `episodioHasta`; el progreso
  de la serie no se guarda, es el episodio más avanzado de sus sesiones vistas (`lib/series.js`).
  Una serie puede tener varias sesiones pendientes a la vez.
  Las vistas se completan solas con `duracion` (min; por episodio en series) y `generos[]` de
  TMDB (`hooks/useFichasVistas.js`), una vez por título, para las estadísticas.
- Un mismo título (`claveTitulo`: tipo + tmdbId) no puede estar a la vez en una sesión pendiente
  y en "Por ver", ni dos veces en el mismo sitio. Lo ya visto no cuenta.
- `porVer/{pelicula|serie}-{tmdbId}` — títulos pendientes sin fecha: `tmdbId`, `titulo`, `tipo`,
  `anio`, `poster`, `nota`, `propuestoPor`, `interesados[]`, `carpetaId`, `orden`, `creadoEn`. El id
  evita duplicados; `orden` es la posición elegida arrastrando dentro de su carpeta (compartida).
  Al programarlo como sesión, o marcarlo como visto, se borra de la lista.
- `calendarios/{uid}` — `{ token, creadoEn }`: vínculo con el calendario por suscripción. La URL
  `/calendario/<token>.ics` (secreta) sirve las sesiones a las que está apuntado; borrar el
  documento desvincula. Google la refresca cada varias horas (por eso cada ticket tiene también
  «Añadir a Google Calendar»). Se podría añadir sincronización real con la API de Google sin
  cambiar esto.
- `votaciones/{id}` — sesión propuesta con varias fechas para votar: `datos` (título, nota,
  episodios), `opciones: { "20261205T2130": { fechaHora, votos: { slug: nombre } } }`, `autor`,
  `desdePorVer` (el pendiente del que viene, para devolverlo si se cancela), `creadoEn`. Solo el
  autor añade/quita fechas, la fija (se crea la sesión con quienes votaron esa fecha y la votación
  se borra) o la cancela. Reglas puras en `lib/votaciones.js`.
- `carpetasPorVer/{id}` — carpetas de "Por ver": `nombre`, `creadoPor`, `creadoEn`. Al borrar una,
  sus títulos pasan a "sin carpeta" (`carpetaId: null`). Qué carpetas están plegadas se guarda en
  `localStorage` de cada dispositivo.
- `series/{tmdbId}` — seguimiento de una serie: `tmdbId`, `titulo`, `anio`, `poster`, `estado`
  (`viendo` | `pausa` | `terminada`) y `valoraciones: { T1: { [slug]: { nombre, nota } } }` por
  temporada. Se crea al pausar, dejar o valorar. El progreso no se guarda: sale de las sesiones.
  "Series en curso" (arriba de Por ver) son las series con sesiones con episodios que no están
  `terminada`; en "Ya vistas" las sesiones de una temporada salen juntas (`lib/historial.js`) y
  así cuentan también en las estadísticas.
- `suscripcionesPush/{hash}` — un documento por dispositivo con avisos activados: `uid`, `suscripcion`.
