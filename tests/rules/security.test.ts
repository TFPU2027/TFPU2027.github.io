import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, describe, it } from 'vitest';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { contentSchema } from '../../src/lib/domain';
let env: RulesTestEnvironment;
const db = (uid: string) =>
  env
    .authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: false })
    .firestore();
const profile = (role = 'student', status = 'approved', courses = ['c']) => ({
  firstName: 'Test',
  lastName: 'User',
  email: 'new@example.test',
  studentId: '',
  program: '',
  role,
  status,
  courseIds: courses,
  theme: 'light',
  notifications: true,
});
const assignment = () =>
  contentSchema.parse({
    kind: 'assignment',
    title: 'Task',
    published: true,
    deadline: Date.now() + 3600000,
  });
const submission = () => ({
  ownerId: 'student',
  assignmentId: 'task',
  studentName: 'Test User',
  comment: 'My work',
  link: 'https://drive.google.com/file/d/test/view',
  reviewed: false,
  submittedAt: serverTimestamp(),
});
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-p3dm',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    for (const [id, role, status, courses] of [
      ['admin', 'administrator', 'approved', ['c']],
      ['assistant', 'assistant', 'approved', ['c']],
      ['student', 'student', 'approved', ['c']],
      ['other', 'student', 'approved', ['c']],
      ['pending', 'student', 'pending', ['c']],
      ['suspended', 'student', 'suspended', ['c']],
      ['outsider', 'assistant', 'approved', ['else']],
    ] as const)
      await setDoc(doc(d, 'users', id), profile(role, status, [...courses]));
    await setDoc(doc(d, 'courses/c'), { published: true });
    await setDoc(doc(d, 'courses/c/content/task'), assignment());
    await setDoc(doc(d, 'courses/c/content/draft'), { ...assignment(), published: false });
    await setDoc(doc(d, 'courses/c/content/future'), {
      ...assignment(),
      publishAt: Date.now() + 3600000,
    });
    await setDoc(doc(d, 'courses/c/content/expired'), {
      ...assignment(),
      expiresAt: Date.now() - 60000,
    });
    await setDoc(doc(d, 'courses/c/submissions/student_task'), submission());
    await setDoc(doc(d, 'courses/c/grades/student_task'), { ownerId: 'student', published: true });
    await setDoc(doc(d, 'courses/c/grades/draft'), { ownerId: 'student', published: false });
  });
});
afterAll(async () => {
  await env.cleanup();
});
describe('Firestore-only access and writes', () => {
  it('creates own pending profile without verified email', async () => {
    await assertSucceeds(
      setDoc(doc(db('new'), 'users/new'), {
        ...profile('student', 'pending', []),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });
  it('cannot register as administrator, approved student or enrolled student', async () => {
    for (const change of [
      { role: 'administrator' },
      { status: 'approved' },
      { courseIds: ['c'] },
      { email: 'someone@example.test' },
    ])
      await assertFails(
        setDoc(doc(db('new'), 'users/new'), {
          ...profile('student', 'pending', []),
          ...change,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
  });
  it('existing auth account can read missing own profile', async () => {
    await assertSucceeds(getDoc(doc(db('new'), 'users/new')));
  });
  it('student cannot elevate or edit another profile', async () => {
    await assertFails(updateDoc(doc(db('student'), 'users/student'), { role: 'administrator' }));
    await assertFails(updateDoc(doc(db('student'), 'users/other'), { firstName: 'X' }));
  });
  it('admin role in Firestore works without custom claims', async () => {
    await assertSucceeds(
      updateDoc(doc(db('admin'), 'users/pending'), {
        status: 'approved',
        role: 'assistant',
        updatedAt: serverTimestamp(),
      }),
    );
  });
  it('administrator cannot be deleted or demoted in browser', async () => {
    await assertFails(deleteDoc(doc(db('admin'), 'users/admin')));
    await assertFails(
      updateDoc(doc(db('admin'), 'users/admin'), { role: 'student', updatedAt: serverTimestamp() }),
    );
  });
  it('ignores forged token roles and revoked status', async () => {
    await assertFails(
      getDocs(
        collection(
          env.authenticatedContext('student', { role: 'administrator' }).firestore(),
          'users',
        ),
      ),
    );
    await assertFails(getDoc(doc(db('suspended'), 'courses/c')));
  });
  it('anonymous and pending accounts cannot read teaching content', async () => {
    await assertFails(
      getDoc(doc(env.unauthenticatedContext().firestore(), 'courses/c/content/task')),
    );
    await assertFails(getDoc(doc(db('pending'), 'courses/c/content/task')));
  });
  it('student can read only visible content', async () => {
    await assertSucceeds(getDoc(doc(db('student'), 'courses/c/content/task')));
    for (const id of ['draft', 'future', 'expired'])
      await assertFails(getDoc(doc(db('student'), `courses/c/content/${id}`)));
  });
  it('published time-filtered queries work, broad query fails', async () => {
    const base = collection(db('student'), 'courses/c/content');
    const now = Date.now();
    await assertSucceeds(
      getDocs(
        query(
          base,
          where('published', '==', true),
          where('publishAt', '<=', now - 1000),
          where('expiresAt', '==', 0),
        ),
      ),
    );
    await assertSucceeds(
      getDocs(
        query(
          base,
          where('published', '==', true),
          where('publishAt', '<=', now - 1000),
          where('expiresAt', '>', now + 60000),
        ),
      ),
    );
    await assertFails(getDocs(base));
  });
  it('staff writes only assigned course content, student cannot publish', async () => {
    const value = { ...assignment(), authorId: 'assistant', updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('assistant'), 'courses/c/content/new'), value));
    await assertFails(setDoc(doc(db('outsider'), 'courses/c/content/new'), value));
    await assertFails(setDoc(doc(db('student'), 'courses/c/content/new'), value));
  });
  it('student sees own published grades only', async () => {
    await assertSucceeds(getDoc(doc(db('student'), 'courses/c/grades/student_task')));
    await assertFails(getDoc(doc(db('other'), 'courses/c/grades/student_task')));
    await assertFails(getDoc(doc(db('student'), 'courses/c/grades/draft')));
  });
  it('submits Drive link but rejects other hosts and forged owners', async () => {
    await assertSucceeds(
      setDoc(doc(db('student'), 'courses/c/submissions/student_task'), submission()),
    );
    for (const link of [
      'https://evil.test/a',
      'https://drive.google.com.evil.test/a',
      'javascript:alert(1)',
    ])
      await assertFails(
        setDoc(doc(db('student'), 'courses/c/submissions/student_task'), { ...submission(), link }),
      );
    await assertFails(setDoc(doc(db('other'), 'courses/c/submissions/student_task'), submission()));
  });
  it('enforces deadlines and reviewed lock using server rules', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'courses/c/content/task'), {
        deadline: Date.now() - 60000,
      });
    });
    await assertFails(
      setDoc(doc(db('student'), 'courses/c/submissions/student_task'), submission()),
    );
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'courses/c/content/task'), {
        deadline: Date.now() + 3600000,
      });
      await updateDoc(doc(ctx.firestore(), 'courses/c/submissions/student_task'), {
        reviewed: true,
      });
    });
    await assertFails(
      setDoc(doc(db('student'), 'courses/c/submissions/student_task'), submission()),
    );
  });
  it('staff can grade only real submission within points limit', async () => {
    const grade = {
      ownerId: 'student',
      assignmentId: 'task',
      assignmentTitle: 'Task',
      points: 80,
      maxPoints: 100,
      feedback: 'Good',
      published: true,
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(db('assistant'), 'courses/c/grades/student_task'), grade));
    await assertFails(setDoc(doc(db('student'), 'courses/c/grades/student_task'), grade));
    await assertFails(
      setDoc(doc(db('assistant'), 'courses/c/grades/student_task'), { ...grade, points: 101 }),
    );
    await assertFails(
      setDoc(doc(db('assistant'), 'courses/c/grades/student_task'), { ...grade, ownerId: 'other' }),
    );
  });
  it('protects progress owner and audit identity', async () => {
    await assertSucceeds(
      setDoc(doc(db('student'), 'courses/c/progress/student/items/task'), {
        completed: true,
        openedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db('other'), 'courses/c/progress/student/items/task'), {
        completed: true,
        openedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db('assistant'), 'auditLogs/fake'), {
        actorId: 'admin',
        action: 'saveContent',
        entity: 'c',
        createdAt: serverTimestamp(),
      }),
    );
  });
  it('admin alone maintains course roster and minimal member records', async () => {
    const row = {
      name: 'Test User',
      email: 'test@example.test',
      privateEmail: '',
      studentId: '123',
      group: 'A',
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(db('admin'), 'courses/c/roster/test'), row));
    await assertFails(setDoc(doc(db('assistant'), 'courses/c/roster/test'), row));
    await assertFails(getDoc(doc(db('student'), 'courses/c/roster/test')));
    await assertSucceeds(
      setDoc(doc(db('admin'), 'courses/c/members/student'), {
        firstName: 'Test',
        lastName: 'User',
        studentId: '123',
      }),
    );
    await assertSucceeds(getDocs(collection(db('assistant'), 'courses/c/members')));
    await assertFails(getDocs(collection(db('outsider'), 'courses/c/members')));
    await assertFails(getDocs(collection(db('assistant'), 'users')));
  });
  it('attendance requires assigned staff and real course student/event', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'courses/c/content/event'), {
        ...assignment(),
        kind: 'event',
        title: 'Lecture',
      });
    });
    const row = {
      ownerId: 'student',
      eventId: 'event',
      eventTitle: 'Lecture',
      status: 'present',
      note: '',
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(db('assistant'), 'courses/c/attendance/student_event'), row));
    await assertSucceeds(getDoc(doc(db('student'), 'courses/c/attendance/student_event')));
    await assertFails(getDoc(doc(db('other'), 'courses/c/attendance/student_event')));
    await assertFails(setDoc(doc(db('student'), 'courses/c/attendance/student_event'), row));
    await assertFails(
      setDoc(doc(db('assistant'), 'courses/c/attendance/outsider_event'), {
        ...row,
        ownerId: 'outsider',
      }),
    );
  });
});
