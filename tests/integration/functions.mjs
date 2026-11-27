import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { contentSchema } from '../../functions/lib/domain.js';
if (
  process.env.GCLOUD_PROJECT !== 'demo-p3dm' ||
  !process.env.FIRESTORE_EMULATOR_HOST ||
  !process.env.FIREBASE_AUTH_EMULATOR_HOST
)
  throw new Error('Only demo-p3dm emulators may run this integration suite.');
initializeApp({ projectId: 'demo-p3dm' });
const db = getFirestore();
let passed = 0;
async function login(email) {
  const r = await fetch(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: 'EmulatorOnly!2026', returnSecureToken: true }),
    },
  );
  const data = await r.json();
  assert.ok(data.idToken, JSON.stringify(data));
  return data.idToken;
}
async function call(token, name, data) {
  const response = await fetch(`http://127.0.0.1:5001/demo-p3dm/europe-west1/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ data }),
  });
  return response.json();
}
async function success(token, name, data) {
  const r = await call(token, name, data);
  assert.equal(r.error, undefined, JSON.stringify(r));
  passed++;
  return r.result;
}
async function denied(token, name, data, status) {
  const r = await call(token, name, data);
  assert.equal(r.error?.status, status, JSON.stringify(r));
  passed++;
}
const admin = await login('admin@example.test'),
  student = await login('student@example.test'),
  assistant = await login('assistant@example.test');
const courseId = 'p3dm-2026';
await denied(
  student,
  'manageUser',
  { uid: 'demo-student', role: 'administrator', status: 'approved', courseIds: [courseId] },
  'PERMISSION_DENIED',
);
await denied(
  assistant,
  'manageUser',
  { uid: 'demo-student', role: 'student', status: 'approved', courseIds: [courseId] },
  'PERMISSION_DENIED',
);
await denied(assistant, 'listContent', { courseId: 'unrelated' }, 'PERMISSION_DENIED');
await denied(
  student,
  'createProfile',
  { firstName: 'X', lastName: 'Y', studentId: '', program: '', role: 'administrator' },
  'INVALID_ARGUMENT',
);
await success(student, 'createProfile', {
  firstName: 'Ignored',
  lastName: 'Ignored',
  studentId: '',
  program: '',
});
assert.equal((await db.doc('users/demo-student').get()).data().role, 'student');
passed++;
await denied(
  admin,
  'manageUser',
  { uid: 'demo-admin', role: 'student', status: 'approved', courseIds: [courseId] },
  'FAILED_PRECONDITION',
);
const assignment = contentSchema.parse({
  kind: 'assignment',
  title: 'Integration-only assignment',
  published: true,
  deadline: Date.now() + 60000,
  maxPoints: 10,
});
await success(admin, 'saveContent', { courseId, id: 'integration-assignment', item: assignment });
await denied(
  student,
  'saveContent',
  { courseId, id: 'bad', item: assignment },
  'PERMISSION_DENIED',
);
await success(student, 'submitAssignment', {
  courseId,
  assignmentId: 'integration-assignment',
  comment: 'Synthetic test submission',
  files: [],
});
await denied(
  admin,
  'gradeSubmission',
  {
    courseId,
    submissionId: 'demo-student_integration-assignment',
    points: 11,
    feedback: '',
    published: false,
  },
  'INVALID_ARGUMENT',
);
await success(admin, 'gradeSubmission', {
  courseId,
  submissionId: 'demo-student_integration-assignment',
  points: 8,
  feedback: 'Draft feedback',
  published: false,
});
assert.equal(
  (await db.doc(`courses/${courseId}/grades/demo-student_integration-assignment`).get()).data()
    .published,
  false,
);
passed++;
await denied(
  student,
  'submitAssignment',
  { courseId, assignmentId: 'integration-assignment', comment: 'Replacement', files: [] },
  'FAILED_PRECONDITION',
);
await success(admin, 'gradeSubmission', {
  courseId,
  submissionId: 'demo-student_integration-assignment',
  points: 9,
  feedback: 'Published feedback',
  published: true,
});
await success(admin, 'saveContent', {
  courseId,
  id: 'integration-expired',
  item: { ...assignment, deadline: Date.now() - 10000 },
});
await denied(
  student,
  'submitAssignment',
  { courseId, assignmentId: 'integration-expired', comment: 'Too late', files: [] },
  'FAILED_PRECONDITION',
);
const users = await success(assistant, 'listCourseStudents', { courseId, after: '' });
assert.ok(users.rows.some((u) => u.id === 'demo-student'));
passed++;
await success(admin, 'manageUser', {
  uid: 'demo-student',
  role: 'student',
  status: 'suspended',
  courseIds: [courseId],
});
await denied(student, 'listContent', { courseId }, 'PERMISSION_DENIED');
await success(admin, 'manageUser', {
  uid: 'demo-student',
  role: 'student',
  status: 'approved',
  courseIds: [courseId],
});
await getAuth().updateUser('demo-pending', { emailVerified: false });
await success(admin, 'manageUser', {
  uid: 'demo-pending',
  role: 'student',
  status: 'approved',
  courseIds: [courseId],
});
await success(admin, 'manageUser', {
  uid: 'demo-pending',
  role: 'student',
  status: 'pending',
  courseIds: [courseId],
});
await getAuth().updateUser('demo-pending', { emailVerified: true });
await success(admin, 'importRoster', {
  courseId,
  rows: [
    {
      name: 'Synthetic Student',
      email: 'synthetic@example.test',
      privateEmail: '',
      studentId: '001',
      group: 'TEST',
    },
  ],
});
await success(admin, 'importRoster', {
  courseId,
  rows: [
    {
      name: 'Synthetic Student',
      email: 'synthetic@example.test',
      privateEmail: '',
      studentId: '001',
      group: 'TEST',
    },
  ],
});
assert.equal(
  (
    await db
      .collection(`courses/${courseId}/roster`)
      .where('email', '==', 'synthetic@example.test')
      .get()
  ).size,
  1,
);
passed++;
// Remove only this suite's synthetic records so repeat runs start cleanly.
for (const path of [
  `courses/${courseId}/content/integration-assignment`,
  `courses/${courseId}/content/integration-expired`,
  `courses/${courseId}/submissions/demo-student_integration-assignment`,
  `courses/${courseId}/grades/demo-student_integration-assignment`,
])
  await db.doc(path).delete();
console.log(`${passed} callable integration assertions passed.`);
