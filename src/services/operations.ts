import { z } from 'zod';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  orderBy,
  documentId,
  startAfter,
  serverTimestamp,
  runTransaction,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import {
  contentSchema,
  courseSchema,
  profileInput,
  rosterSchema,
  idSchema,
  roleSchema,
  statusSchema,
  type Profile,
} from '../lib/domain';

const courseInput = z.object({ courseId: idSchema });
const driveLink = z
  .url()
  .refine(
    (v) => /^https:\/\/(drive|docs)\.google\.com\//.test(v),
    'Unesite poveznicu na Google Disk.',
  );
// These operations run in the browser; Firestore rules enforce every permission and deadline.
export async function call<T = { ok: boolean }>(name: string, input: unknown): Promise<T> {
  if (!navigator.onLine) throw new Error('offline');
  const user = auth.currentUser;
  if (!user) throw new Error('Prijavite se.');
  const result = await execute(name, input, user.uid, user.email || '');
  return result as T;
}
async function execute(name: string, input: unknown, uid: string, email: string): Promise<unknown> {
  const stamp = () => serverTimestamp();
  const batch = writeBatch(db);
  const audit = (entity: string) =>
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId: uid,
      action: name,
      entity,
      createdAt: stamp(),
    });
  if (name === 'createProfile') {
    const details = profileInput.parse(input);
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'users', uid);
      if (!(await tx.get(ref)).exists())
        tx.set(ref, {
          ...details,
          email,
          role: 'student',
          status: 'pending',
          courseIds: [],
          theme: 'light',
          notifications: true,
          createdAt: stamp(),
          updatedAt: stamp(),
        });
    });
    return { ok: true };
  }
  if (name === 'listContent') {
    const { courseId } = courseInput.parse(input);
    const p = (await getDoc(doc(db, 'users', uid))).data() as Profile;
    const base = collection(db, `courses/${courseId}/content`);
    if (p.role !== 'student')
      return (await getDocs(query(base, limit(500)))).docs.map((d) => ({ ...d.data(), id: d.id }));
    // Conservative time bounds let rules validate scheduled visibility using server time.
    const now = Date.now();
    const common = [
      where('published', '==', true),
      where('publishAt', '<=', now - 1000),
      limit(500),
    ];
    const snapshots = await Promise.all([
      getDocs(query(base, ...common, where('expiresAt', '==', 0))),
      getDocs(query(base, ...common, where('expiresAt', '>', now + 60000))),
    ]);
    return snapshots.flatMap((s) => s.docs.map((d) => ({ ...d.data(), id: d.id })));
  }
  if (name === 'manageUser') {
    const d = z
      .object({
        uid: idSchema,
        role: roleSchema,
        status: statusSchema,
        courseIds: z.array(idSchema).max(20),
      })
      .parse(input);
    const ref = doc(db, 'users', d.uid);
    const current = (await getDoc(ref)).data() as Profile;
    if (!current) throw new Error('Korisnik ne postoji.');
    if (
      current.role === 'administrator' &&
      (d.role !== current.role || d.status !== current.status)
    )
      throw new Error('Ulogu i status administratora mijenjajte u Firebase konzoli.');
    batch.update(ref, {
      role: d.role,
      status: d.status,
      courseIds: [...new Set(d.courseIds)],
      updatedAt: stamp(),
    });
    for (const c of new Set([...current.courseIds, ...d.courseIds])) {
      const ref = doc(db, `courses/${c}/members/${d.uid}`);
      if (d.courseIds.includes(c) && d.role === 'student' && d.status === 'approved')
        batch.set(ref, {
          firstName: current.firstName,
          lastName: current.lastName,
          studentId: current.studentId,
        });
      else batch.delete(ref);
    }
    audit(d.uid);
  } else if (name === 'saveCourse') {
    const d = z.object({ id: idSchema, course: courseSchema }).parse(input);
    batch.set(doc(db, 'courses', d.id), { ...d.course, updatedAt: stamp() });
    audit(d.id);
  } else if (name === 'saveContent') {
    const d = z.object({ courseId: idSchema, id: idSchema, item: contentSchema }).parse(input);
    batch.set(doc(db, `courses/${d.courseId}/content/${d.id}`), {
      ...d.item,
      authorId: uid,
      updatedAt: stamp(),
    });
    audit(`${d.courseId}/${d.id}`);
  } else if (name === 'reorderContent') {
    const d = z.object({ courseId: idSchema, ids: z.array(idSchema).max(100) }).parse(input);
    d.ids.forEach((id, order) =>
      batch.update(doc(db, `courses/${d.courseId}/content/${id}`), { order, updatedAt: stamp() }),
    );
    audit(d.courseId);
  } else if (name === 'submitAssignment') {
    const d = z
      .object({
        courseId: idSchema,
        assignmentId: idSchema,
        comment: z.string().max(10000),
        link: driveLink,
      })
      .parse(input);
    const p = (await getDoc(doc(db, 'users', uid))).data() as Profile;
    batch.set(doc(db, `courses/${d.courseId}/submissions/${uid}_${d.assignmentId}`), {
      ownerId: uid,
      assignmentId: d.assignmentId,
      studentName: `${p.firstName} ${p.lastName}`,
      comment: d.comment,
      link: d.link,
      reviewed: false,
      submittedAt: stamp(),
    });
  } else if (name === 'gradeSubmission') {
    const d = z
      .object({
        courseId: idSchema,
        submissionId: idSchema,
        points: z.number().nonnegative(),
        feedback: z.string().max(10000),
        published: z.boolean(),
      })
      .parse(input);
    const sref = doc(db, `courses/${d.courseId}/submissions/${d.submissionId}`);
    const s = (await getDoc(sref)).data();
    if (!s) throw new Error('Predaja ne postoji.');
    const a = (await getDoc(doc(db, `courses/${d.courseId}/content/${s.assignmentId}`))).data();
    if (!a || d.points > a.maxPoints) throw new Error('Provjerite broj bodova.');
    batch.set(doc(db, `courses/${d.courseId}/grades/${d.submissionId}`), {
      ownerId: s.ownerId,
      assignmentId: s.assignmentId,
      assignmentTitle: a.title,
      points: d.points,
      maxPoints: a.maxPoints,
      feedback: d.feedback,
      published: d.published,
      updatedAt: stamp(),
    });
    batch.update(sref, { reviewed: true });
    audit(`${d.courseId}/${d.submissionId}`);
  } else if (name === 'listCourseStudents') {
    const d = z.object({ courseId: idSchema, after: z.string().default('') }).parse(input);
    const snapshot = await getDocs(
      query(
        collection(db, `courses/${d.courseId}/members`),
        orderBy(documentId()),
        ...(d.after ? [startAfter(d.after)] : []),
        limit(50),
      ),
    );
    return {
      rows: snapshot.docs.map((d) => ({ ...d.data(), id: d.id })),
      cursor: snapshot.docs.at(-1)?.id || '',
    };
  } else if (name === 'saveAttendance') {
    const d = z
      .object({
        courseId: idSchema,
        eventId: idSchema,
        studentId: idSchema,
        status: z.enum(['present', 'absent', 'excused', 'late']),
        note: z.string().max(1000),
      })
      .parse(input);
    const event = (await getDoc(doc(db, `courses/${d.courseId}/content/${d.eventId}`))).data();
    if (!event || event.kind !== 'event') throw new Error('Termin ne postoji.');
    batch.set(doc(db, `courses/${d.courseId}/attendance/${d.studentId}_${d.eventId}`), {
      ownerId: d.studentId,
      eventId: d.eventId,
      eventTitle: event.title,
      status: d.status,
      note: d.note,
      updatedAt: stamp(),
    });
    audit(d.courseId);
  } else if (name === 'importRoster') {
    const d = z
      .object({ courseId: idSchema, rows: z.array(rosterSchema).min(1).max(200) })
      .parse(input);
    for (const row of d.rows) {
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(row.email))),
      )
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      batch.set(doc(db, `courses/${d.courseId}/roster/${hash}`), { ...row, updatedAt: stamp() });
    }
    batch.set(doc(collection(db, 'importJobs')), {
      courseId: d.courseId,
      count: d.rows.length,
      actorId: uid,
      createdAt: stamp(),
    });
    audit(d.courseId);
  } else throw new Error('Nepoznata radnja.');
  await batch.commit();
  return { ok: true };
}
