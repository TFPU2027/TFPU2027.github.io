import { readFileSync } from 'node:fs';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { fromZonedTime } from 'date-fns-tz';
import { adminContext } from './admin-context.mjs';
import { contentSchema, courseSchema } from '../src/lib/domain.ts';
const { emulator } = adminContext();
const db = getFirestore();
const data = JSON.parse(readFileSync('data/reference-course.json', 'utf8'));
const courseId = 'p3dm-2026';
const course = courseSchema.parse({
  ...data.info,
  academicYear: '2026./2027.',
  semester: 'III. semestar',
  description: data.sectionHeaders.outcomes.goal,
  outcomes: data.outcomes,
  schedule: 'Petak: predavanja 16:00–18:00 (314), vježbe 18:00–19:00 (312)',
  published: true,
});
async function createOnce(path, value) {
  const ref = db.doc(path);
  await db.runTransaction(async (tx) => {
    if (!(await tx.get(ref)).exists)
      tx.create(ref, { ...value, createdAt: FieldValue.serverTimestamp() });
  });
}
await createOnce(`courses/${courseId}`, course);
let order = 0;
const content = [];
for (const w of data.weeks) {
  content.push({ id: w.id, kind: 'chapter', title: w.title, body: w.summary, order: order++ });
  for (const m of w.materials)
    content.push({
      id: m.id,
      kind: 'material',
      title: m.title,
      body: m.note,
      url: m.url,
      materialType: m.type === 'video' ? 'podcast' : m.type,
      chapterId: w.id,
      order: order++,
    });
}
for (const a of data.announcements)
  content.push({
    id: a.id,
    kind: 'announcement',
    title: a.title,
    body: a.content,
    url: a.link,
    pinned: a.important,
    order: order++,
  });
for (const e of data.events)
  content.push({
    id: e.id,
    kind: 'event',
    title: e.title,
    body: e.desc,
    location: e.location,
    startsAt: fromZonedTime(`${e.date}T${e.start}:00`, 'Europe/Zagreb').toISOString(),
    endsAt: fromZonedTime(`${e.date}T${e.end}:00`, 'Europe/Zagreb').toISOString(),
    order: order++,
  });
for (const { id, ...item } of content)
  await createOnce(
    `courses/${courseId}/content/${id}`,
    contentSchema.parse({ ...item, published: true }),
  );
if (emulator) {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST)
    throw new Error('Set FIREBASE_AUTH_EMULATOR_HOST before seeding accounts.');
  try {
    await getAuth().getUser('demo-legacy');
  } catch {
    await getAuth().createUser({
      uid: 'demo-legacy',
      email: 'legacy@example.test',
      password: 'EmulatorOnly!2026',
    });
  }
  for (const [name, role, status] of [
    ['admin', 'administrator', 'approved'],
    ['assistant', 'assistant', 'approved'],
    ['student', 'student', 'approved'],
    ['pending', 'student', 'pending'],
    ['suspended', 'student', 'suspended'],
  ]) {
    const uid = `demo-${name}`;
    try {
      await getAuth().getUser(uid);
    } catch {
      await getAuth().createUser({
        uid,
        email: `${name}@example.test`,
        password: 'EmulatorOnly!2026',
        emailVerified: false,
      });
    }
    const profile = {
      firstName: 'Test',
      lastName: name,
      email: `${name}@example.test`,
      studentId: '',
      program: 'Demonstracijski račun',
      role,
      status,
      courseIds: [courseId],
      theme: 'light',
      notifications: true,
    };
    await createOnce(`users/${uid}`, profile);
    if (role === 'student')
      await createOnce(`courses/${courseId}/members/${uid}`, {
        firstName: profile.firstName,
        lastName: profile.lastName,
        studentId: profile.studentId,
      });
  }
}
console.log(
  'Seed complete (existing documents unchanged). Reference course is not bundled into the public frontend.',
);
