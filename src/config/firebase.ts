import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
const env = import.meta.env;
export const configured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);
export const firebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'not-configured',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'not-configured',
  appId: env.VITE_FIREBASE_APP_ID,
});
export const auth = getAuth(firebaseApp);
// The SDK default is memory-only. getFirestore also reuses the instance during Vite HMR.
export const db = getFirestore(firebaseApp);
if (env.VITE_USE_EMULATORS === 'true') {
  if (!env.DEV || !env.VITE_FIREBASE_PROJECT_ID?.startsWith('demo-'))
    throw new Error('Emulators require development mode and a demo- project ID.');
  if (!import.meta.hot?.data.connected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    if (import.meta.hot) import.meta.hot.data.connected = true;
  }
}
export const appName = env.VITE_APP_NAME || 'Prototipno 3D modeliranje';
