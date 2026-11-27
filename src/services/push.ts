import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { firebaseApp, db } from '../config/firebase';
export async function enablePush(uid: string) {
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
  if (!(await isSupported())) throw new Error('push-unsupported');
  if (!import.meta.env.VITE_FIREBASE_VAPID_KEY) throw new Error('push-unconfigured');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('push-denied');
  const registration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(firebaseApp), {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const id = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  await setDoc(doc(db, `users/${uid}/devices/${id}`), { token });
  sessionStorage.setItem('push-device', id);
}
export async function disablePush(uid: string) {
  const id = sessionStorage.getItem('push-device');
  if (id) await deleteDoc(doc(db, `users/${uid}/devices/${id}`));
  const { deleteToken, getMessaging, isSupported } = await import('firebase/messaging');
  if (await isSupported()) await deleteToken(getMessaging(firebaseApp));
  sessionStorage.removeItem('push-device');
}
