import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentCreated, onDocumentWritten } from 'firebase-functions/v2/firestore';
import { isVisible, type ContentInput } from './domain.js';
export const contentNotification = onDocumentWritten(
  { document: 'courses/{courseId}/content/{id}', region: 'europe-west1', maxInstances: 5 },
  async (event) => {
    const data = event.data?.after.data() as ContentInput | undefined,
      before = event.data?.before.data() as ContentInput | undefined;
    if (
      !data ||
      !['announcement', 'assignment'].includes(data.kind) ||
      !isVisible(data) ||
      (before && isVisible(before))
    )
      return;
    const db = getFirestore();
    let after = '';
    while (true) {
      let query = db
        .collection('users')
        .where('courseIds', 'array-contains', event.params.courseId)
        .orderBy('__name__')
        .limit(200);
      if (after) query = query.startAfter(after);
      const page = await query.get();
      if (page.empty) break;
      const batch = db.batch();
      for (const u of page.docs) {
        if (u.data().status !== 'approved' || u.data().notifications === false) continue;
        batch.set(
          db.doc(`users/${u.id}/notifications/content_${event.params.courseId}_${event.params.id}`),
          {
            title:
              data.kind === 'assignment'
                ? 'Objavljen je novi zadatak'
                : 'Nova obavijest na kolegiju',
            body: 'Otvorite kolegij za detalje.',
            href: data.kind === 'assignment' ? '/assignments' : '/announcements',
            read: false,
            createdAt: FieldValue.serverTimestamp(),
          },
        );
      }
      await batch.commit();
      after = page.docs.at(-1)!.id;
      if (page.size < 200) break;
    }
  },
);
export const pushNotification = onDocumentCreated(
  { document: 'users/{uid}/notifications/{id}', region: 'europe-west1', maxInstances: 5 },
  async (event) => {
    const db = getFirestore();
    const profile = (await db.doc(`users/${event.params.uid}`).get()).data();
    if (profile?.status !== 'approved' || profile.notifications === false) return;
    const devices = await db.collection(`users/${event.params.uid}/devices`).limit(20).get();
    if (devices.empty) return;
    const result = await getMessaging().sendEachForMulticast({
      tokens: devices.docs.map((d) => String(d.data().token)),
      data: {
        title: 'Novost u vašem kolegiju',
        body: 'Otvorite aplikaciju za detalje.',
        href: '/announcements',
      },
      webpush: { headers: { TTL: '3600' } },
    });
    const batch = db.batch();
    result.responses.forEach((r, i) => {
      if (
        [
          'messaging/registration-token-not-registered',
          'messaging/invalid-registration-token',
        ].includes(r.error?.code || '')
      )
        batch.delete(devices.docs[i].ref);
    });
    await batch.commit();
  },
);
