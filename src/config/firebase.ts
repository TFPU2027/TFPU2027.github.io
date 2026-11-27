import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
const env = import.meta.env;
export const configured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);
export const firebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'not-configured',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'not-configured',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
export const auth = getAuth(firebaseApp);
// The SDK default is memory-only. getFirestore also reuses the instance during Vite HMR.
export const db = getFirestore(firebaseApp);
export const functions = getFunctions(firebaseApp, env.VITE_FUNCTIONS_REGION || 'europe-west1');
export const storage = getStorage(firebaseApp);
if (env.VITE_USE_EMULATORS === 'true') {
  if (!env.DEV || !env.VITE_FIREBASE_PROJECT_ID?.startsWith('demo-'))
    throw new Error('Emulators require development mode and a demo- project ID.');
  if (!import.meta.hot?.data.connected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
    if (import.meta.hot) import.meta.hot.data.connected = true;
  }
} else if (env.VITE_APP_CHECK_SITE_KEY) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_APP_CHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}
export const appName = env.VITE_APP_NAME || 'Prototipno 3D modeliranje';
