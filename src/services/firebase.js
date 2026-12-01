// Inicialización de Firebase. Solo crea y exporta las instancias compartidas;
// la lógica de cada dominio vive en auth.js, sesiones.js y notificaciones.js.
import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);

// Caché en el navegador (IndexedDB): la app arranca con los últimos datos al instante,
// funciona sin conexión y, si se reabre poco después, Firestore no vuelve a cobrar las
// lecturas. Compartida entre pestañas. Si el navegador no la permite (p. ej. algunos
// modos privados), Firestore sigue funcionando solo en memoria.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
export const auth = getAuth(app);
