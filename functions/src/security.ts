import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { type Profile } from './domain.js';
export async function actor(
  request: CallableRequest,
  courseId?: string,
  staff = false,
  admin = false,
): Promise<Profile> {
  if (!request.auth || !request.auth.token.email_verified)
    throw new HttpsError('unauthenticated', 'Potvrdite e-poštu.');
  const snap = await getFirestore().doc(`users/${request.auth.uid}`).get();
  const p = { ...snap.data(), id: request.auth.uid } as Profile;
  if (!snap.exists || p.status !== 'approved')
    throw new HttpsError('permission-denied', 'Račun nije odobren.');
  const privileged = p.role !== 'student' && request.auth.token.role === p.role;
  if (admin && !(p.role === 'administrator' && privileged))
    throw new HttpsError('permission-denied', 'Potrebne su administratorske ovlasti.');
  if (p.role !== 'administrator' && courseId && !p.courseIds.includes(courseId))
    throw new HttpsError('permission-denied', 'Niste upisani na kolegij.');
  if (
    p.role === 'student' &&
    courseId &&
    (await getFirestore().doc(`courses/${courseId}`).get()).data()?.published !== true
  )
    throw new HttpsError('permission-denied', 'Kolegij je arhiviran.');
  if (staff && !privileged)
    throw new HttpsError('permission-denied', 'Potrebne su nastavničke ovlasti.');
  if (p.role === 'administrator' && !privileged)
    throw new HttpsError('permission-denied', 'Osvježite prijavu.');
  return p;
}
