// Identidad de la app. El nombre también aparece en index.html, public/manifest.webmanifest
// y public/sw.js (archivos estáticos que no pueden importar este módulo).
// El icono sale de marca/icono.png (ver scripts/generar-iconos.mjs).
import { VERSION_ICONOS } from './iconos-version';

export const NOMBRE_APP = 'Zorzine';
// Con versión: si cambia el icono, el navegador no reutiliza el antiguo de su caché
export const LOGO_APP = `/icons/logo.png?v=${VERSION_ICONOS}`;
