import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineBoolean } from 'firebase-functions/params';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { actor } from './security.js';
import {
  profileInput,
  idSchema,
  roleSchema,
  statusSchema,
  courseSchema,
  contentSchema,
  rosterSchema,
  canSubmit,
  isVisible,
  type ContentInput,
} from './domain.js';
initializeApp();
const db = getFirestore();
export { contentNotification, pushNotification } from './notifications.js';
const options = {
  region: 'europe-west1',
  maxInstances: 10,
  enforceAppCheck: defineBoolean('ENFORCE_APP_CHECK', { default: false }),
};
const stamp = () => FieldValue.serverTimestamp();
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new HttpsError(
      'invalid-argument',
      result.error.issues[0]?.message || 'Neispravni podaci.',
    );
  return result.data;
}
const audit = (uid: string, action: string, entity: string) => ({
  actorId: uid,
  action,
  entity,
  createdAt: stamp(),
});

export const listContent = onCall(options, async (r) => {
  const input = parse(z.object({ courseId: idSchema }).strict(), r.data);
  const a = await actor(r, input.courseId);
  const docs = await db.collection(`courses/${input.courseId}/content`).limit(500).get();
  return docs.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .filter((d) => a.role !== 'student' || isVisible(d as unknown as ContentInput));
});

export const createProfile = onCall(options, async (r) => {
  if (!r.auth) throw new HttpsError('unauthenticated', 'Prijavite se.');
  const data = parse(profileInput, r.data);
  const uid = r.auth.uid;
  const identity = await getAuth().getUser(uid);
  if (!identity.email) throw new HttpsError('failed-precondition', 'Nedostaje e-pošta.');
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`users/${uid}`);
    if ((await tx.get(ref)).exists) return;
    tx.create(ref, {
      ...data,
      email: identity.email,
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
});

export const manageUser = onCall(options, async (r) => {
  const a = await actor(r, undefined, false, true);
  const input = parse(
    z
      .object({
        uid: idSchema,
        role: roleSchema,
        status: statusSchema,
        courseIds: z.array(idSchema).max(20),
      })
      .strict(),
    r.data,
  );
  const identity = await getAuth().getUser(input.uid);
  if (input.status === 'approved' && !identity.emailVerified)
    throw new HttpsError('failed-precondition', 'Korisnik mora potvrditi e-poštu.');
  for (const id of input.courseIds)
    if (!(await db.doc(`courses/${id}`).get()).exists)
      throw new HttpsError('invalid-argument', 'Kolegij ne postoji.');
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`users/${input.uid}`),
      countRef = db.doc('system/admins');
    const [user, count] = await Promise.all([tx.get(ref), tx.get(countRef)]);
    if (!user.exists) throw new HttpsError('not-found', 'Korisnik ne postoji.');
    const was = user.data()?.role === 'administrator' && user.data()?.status === 'approved';
    const next = input.role === 'administrator' && input.status === 'approved';
    const n = (count.data()?.count ?? 0) + Number(next) - Number(was);
    if (was && !next && n < 1)
      throw new HttpsError('failed-precondition', 'Posljednji administrator mora ostati aktivan.');
    tx.set(countRef, { count: n });
    tx.update(ref, {
      role: input.role,
      status: input.status,
      courseIds: [...new Set(input.courseIds)],
      updatedAt: stamp(),
    });
    tx.create(db.collection('auditLogs').doc(), {
      ...audit(a.id, 'manageUser', input.uid),
      previousRole: user.data()?.role,
      previousStatus: user.data()?.status,
      role: input.role,
      status: input.status,
    });
    tx.create(db.collection(`users/${input.uid}/notifications`).doc(), {
      title: 'Promijenjen je status vašeg računa',
      body: 'Osvježite status računa za nastavak.',
      href: '/profile',
      read: false,
      createdAt: stamp(),
    });
  });
  // Profile authorization is authoritative immediately; stale claims can never restore revoked access.
  await getAuth().setCustomUserClaims(input.uid, { ...identity.customClaims, role: input.role });
  return { ok: true };
});

export const saveCourse = onCall(options, async (r) => {
  const a = await actor(r, undefined, false, true);
  const data = parse(z.object({ id: idSchema, course: courseSchema }).strict(), r.data);
  const batch = db.batch();
  batch.set(db.doc(`courses/${data.id}`), { ...data.course, updatedAt: stamp() });
  batch.create(db.collection('auditLogs').doc(), audit(a.id, 'saveCourse', data.id));
  await batch.commit();
  return { ok: true };
});

export const saveContent = onCall(options, async (r) => {
  const input = parse(
    z.object({ courseId: idSchema, id: idSchema, item: contentSchema }).strict(),
    r.data,
  );
  const a = await actor(r, input.courseId, true);
  const batch = db.batch();
  batch.set(db.doc(`courses/${input.courseId}/content/${input.id}`), {
    ...input.item,
    authorId: a.id,
    updatedAt: stamp(),
  });
  batch.create(
    db.collection('auditLogs').doc(),
    audit(a.id, 'saveContent', `${input.courseId}/${input.id}`),
  );
  await batch.commit();
  return { ok: true };
});

export const reorderContent = onCall(options, async (r) => {
  const input = parse(
    z.object({ courseId: idSchema, ids: z.array(idSchema).min(1).max(100) }).strict(),
    r.data,
  );
  const a = await actor(r, input.courseId, true);
  if (new Set(input.ids).size !== input.ids.length)
    throw new HttpsError('invalid-argument', 'Duplikati.');
  const batch = db.batch();
  input.ids.forEach((id, order) =>
    batch.update(db.doc(`courses/${input.courseId}/content/${id}`), { order, updatedAt: stamp() }),
  );
  batch.create(db.collection('auditLogs').doc(), audit(a.id, 'reorderContent', input.courseId));
  await batch.commit();
  return { ok: true };
});

export const submitAssignment = onCall(options, async (r) => {
  const input = parse(
    z
      .object({
        courseId: idSchema,
        assignmentId: idSchema,
        comment: z.string().max(10000),
        files: z
          .array(z.object({ path: z.string().max(500), name: z.string().max(200) }).strict())
          .max(5),
      })
      .strict(),
    r.data,
  );
  const a = await actor(r, input.courseId);
  if (a.role !== 'student')
    throw new HttpsError('permission-denied', 'Predaje su namijenjene studentima.');
  if (!input.comment.trim() && !input.files.length)
    throw new HttpsError('invalid-argument', 'Dodajte datoteku ili komentar.');
  const assignmentRef = db.doc(`courses/${input.courseId}/content/${input.assignmentId}`);
  const assignment = (await assignmentRef.get()).data() as ContentInput | undefined;
  if (!assignment || assignment.kind !== 'assignment' || !canSubmit(assignment))
    throw new HttpsError('failed-precondition', 'Zadatak nije otvoren za predaju.');
  for (const file of input.files) {
    const prefix = `submissions/${input.courseId}/${a.id}/${input.assignmentId}/`;
    if (!file.path.startsWith(prefix) || file.path.slice(prefix.length).includes('/'))
      throw new HttpsError('invalid-argument', 'Neispravna putanja.');
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (
      !assignment.acceptedTypes.some((v) => v === extension) ||
      !file.path.toLowerCase().endsWith(`.${extension}`)
    )
      throw new HttpsError('invalid-argument', 'Nedopušten format.');
    const [metadata] = await getStorage().bucket().file(file.path).getMetadata();
    if (Number(metadata.size) > assignment.maxFileMB * 1024 * 1024)
      throw new HttpsError('invalid-argument', 'Datoteka je prevelika.');
  }
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`courses/${input.courseId}/submissions/${a.id}_${input.assignmentId}`);
    const [current, existing] = await Promise.all([tx.get(assignmentRef), tx.get(ref)]);
    if (!canSubmit(current.data() as ContentInput))
      throw new HttpsError('failed-precondition', 'Rok predaje je istekao.');
    if (existing.data()?.reviewed)
      throw new HttpsError('failed-precondition', 'Pregledana predaja ne može se zamijeniti.');
    tx.set(ref, {
      ownerId: a.id,
      studentName: `${a.firstName} ${a.lastName}`,
      assignmentId: input.assignmentId,
      comment: input.comment,
      files: input.files,
      reviewed: false,
      submittedAt: stamp(),
    });
  });
  return { ok: true };
});

export const gradeSubmission = onCall(options, async (r) => {
  const input = parse(
    z
      .object({
        courseId: idSchema,
        submissionId: idSchema,
        points: z.number().min(0),
        feedback: z.string().max(10000),
        published: z.boolean(),
      })
      .strict(),
    r.data,
  );
  const a = await actor(r, input.courseId, true);
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`courses/${input.courseId}/submissions/${input.submissionId}`);
    const submission = await tx.get(ref);
    if (!submission.exists) throw new HttpsError('not-found', 'Predaja ne postoji.');
    const assignment = await tx.get(
      db.doc(`courses/${input.courseId}/content/${submission.data()?.assignmentId}`),
    );
    if (input.points > (assignment.data()?.maxPoints ?? 0))
      throw new HttpsError('invalid-argument', 'Previše bodova.');
    tx.set(db.doc(`courses/${input.courseId}/grades/${input.submissionId}`), {
      ownerId: submission.data()?.ownerId,
      assignmentId: submission.data()?.assignmentId,
      title: assignment.data()?.title,
      points: input.points,
      maxPoints: assignment.data()?.maxPoints,
      feedback: input.feedback,
      published: input.published,
      updatedAt: stamp(),
    });
    tx.update(ref, { reviewed: true });
    tx.create(db.collection('auditLogs').doc(), audit(a.id, 'gradeSubmission', input.submissionId));
    if (input.published)
      tx.create(db.collection(`users/${submission.data()?.ownerId}/notifications`).doc(), {
        title: 'Objavljen je rezultat zadatka',
        body: 'Rezultat i povratne informacije dostupni su u kolegiju.',
        href: '/grades',
        read: false,
        createdAt: stamp(),
      });
  });
  return { ok: true };
});

export const saveAttendance = onCall(options, async (r) => {
  const input = parse(
    z
      .object({
        courseId: idSchema,
        eventId: idSchema,
        studentId: idSchema,
        status: z.enum(['present', 'absent', 'excused', 'late']),
        note: z.string().max(1000),
      })
      .strict(),
    r.data,
  );
  const a = await actor(r, input.courseId, true);
  const student = await db.doc(`users/${input.studentId}`).get();
  const event = await db.doc(`courses/${input.courseId}/content/${input.eventId}`).get();
  if (
    student.data()?.role !== 'student' ||
    !student.data()?.courseIds.includes(input.courseId) ||
    event.data()?.kind !== 'event'
  )
    throw new HttpsError('invalid-argument', 'Neispravan student ili termin.');
  const batch = db.batch();
  batch.set(db.doc(`courses/${input.courseId}/attendance/${input.studentId}_${input.eventId}`), {
    ...input,
    ownerId: input.studentId,
    title: event.data()?.title,
    updatedAt: stamp(),
  });
  batch.create(db.collection('auditLogs').doc(), audit(a.id, 'saveAttendance', input.studentId));
  await batch.commit();
  return { ok: true };
});

export const listCourseStudents = onCall(options, async (r) => {
  const input = parse(
    z.object({ courseId: idSchema, after: z.string().default('') }).strict(),
    r.data,
  );
  await actor(r, input.courseId, true);
  let query = db
    .collection('users')
    .where('courseIds', 'array-contains', input.courseId)
    .orderBy('__name__')
    .limit(50);
  if(input.after)query=query.startAfter(input.after);
  const rows = await query.get();
  return {
    rows: rows.docs
      .filter((d) => d.data().role === 'student')
      .map((d) => ({
        id: d.id,
        firstName: d.data().firstName,
        lastName: d.data().lastName,
        studentId: d.data().studentId,
        status: d.data().status,
      })),
    cursor: rows.docs.at(-1)?.id || '',
  };
});

export const importRoster = onCall(options, async (r) => {
  const input = parse(
    z.object({ courseId: idSchema, rows: z.array(rosterSchema).min(1).max(200) }).strict(),
    r.data,
  );
  const a = await actor(r, undefined, false, true);
  if (!(await db.doc(`courses/${input.courseId}`).get()).exists)
    throw new HttpsError('not-found', 'Kolegij ne postoji.');
  const batch = db.batch();
  const seen = new Set<string>();
  for (const row of input.rows) {
    if (seen.has(row.email)) continue;
    seen.add(row.email);
    const key = createHash('sha256').update(row.email).digest('hex');
    batch.set(db.doc(`courses/${input.courseId}/roster/${key}`), { ...row, updatedAt: stamp() });
  }
  batch.create(db.collection('importJobs').doc(), {
    ...audit(a.id, 'importRoster', input.courseId),
    count: seen.size,
  });
  batch.create(db.collection('auditLogs').doc(), audit(a.id, 'importRoster', input.courseId));
  await batch.commit();
  return { count: seen.size };
});
