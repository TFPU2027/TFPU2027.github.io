/// <reference lib="webworker" />
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
} from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: import('workbox-precaching').PrecacheEntry[];
};
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});
if (import.meta.env.VITE_FIREBASE_VAPID_KEY) {
  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  });
  onBackgroundMessage(getMessaging(app), () =>
    self.registration.showNotification('Novost u vašem kolegiju', {
      body: 'Otvorite aplikaciju za detalje.',
      icon: 'icon-192.png',
      data: { url: self.registration.scope + '#/announcements' },
    }),
  );
}
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(self.registration.scope + '#/announcements'));
});
// Only the static shell is cached. Firebase requests and private data are never runtime-cached.
