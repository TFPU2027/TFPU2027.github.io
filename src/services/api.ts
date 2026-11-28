import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  documentId,
  startAfter,
  type QueryConstraint,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Content, Course, Profile } from '../lib/domain';
export { call } from './operations';
import { call } from './operations';
export async function getProfile(uid: string) {
  const d = await getDoc(doc(db, 'users', uid));
  return d.exists() ? ({ ...d.data(), id: d.id } as Profile) : null;
}
function courseQuery(p: Pick<Profile, 'role' | 'courseIds'>) {
  return p.role === 'administrator'
    ? query(collection(db, 'courses'), limit(50))
    : query(
        collection(db, 'courses'),
        where(documentId(), 'in', p.courseIds),
        ...(p.role === 'student' ? [where('published', '==', true)] : []),
      );
}
export async function coursesFor(p: Profile) {
  if (p.role !== 'administrator' && !p.courseIds.length) return [];
  return (await getDocs(courseQuery(p))).docs.map((d) => ({ ...d.data(), id: d.id }) as Course);
}
export async function contentFor(courseId: string) {
  return (await call<Content[]>('listContent', { courseId })).sort((a, b) => a.order - b.order);
}
export type Row = DocumentData & { id: string };
export async function rowsFor(path: string, constraints: QueryConstraint[] = []): Promise<Row[]> {
  return (await getDocs(query(collection(db, path), ...constraints, limit(50)))).docs.map((d) => ({
    ...d.data(),
    id: d.id,
  }));
}
export async function privateRows(courseId: string, kind: string, p: Profile) {
  const filters =
    p.role === 'student'
      ? [
          where('ownerId', '==', p.id),
          ...(kind === 'grades' ? [where('published', '==', true)] : []),
        ]
      : [];
  return rowsFor(`courses/${courseId}/${kind}`, filters);
}
export async function pageRows(path: string, after = '') {
  return rowsFor(path, [orderBy(documentId()), ...(after ? [startAfter(after)] : [])]);
}
export async function savePreferences(
  uid: string,
  data: Partial<Pick<Profile, 'theme' | 'notifications' | 'firstName' | 'lastName'>>,
) {
  await updateDoc(doc(db, 'users', uid), data);
}
export async function progressFor(courseId: string, uid: string) {
  return rowsFor(`courses/${courseId}/progress/${uid}/items`);
}
export async function saveProgress(
  courseId: string,
  uid: string,
  itemId: string,
  completed: boolean,
) {
  await setDoc(doc(db, `courses/${courseId}/progress/${uid}/items/${itemId}`), {
    completed,
    openedAt: serverTimestamp(),
  });
}
export async function markRead(uid: string, id: string) {
  await updateDoc(doc(db, `users/${uid}/notifications/${id}`), { read: true });
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
