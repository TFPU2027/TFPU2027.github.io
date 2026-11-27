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
  collection,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-p3dm',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
    storage: { host: '127.0.0.1', port: 9199, rules: readFileSync('storage.rules', 'utf8') },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const [uid, role, status, courses] of [
      ['student', 'student', 'approved', ['course']],
      ['other', 'student', 'approved', ['course']],
      ['pending', 'student', 'pending', ['course']],
      ['suspended', 'student', 'suspended', ['course']],
      ['rejected', 'student', 'rejected', ['course']],
      ['assistant', 'assistant', 'approved', ['course']],
      ['admin', 'administrator', 'approved', []],
    ])
      await setDoc(doc(db, `users/${uid}`), {
        role,
        status,
        courseIds: courses,
        firstName: 'Test',
        lastName: 'Test',
        theme: 'light',
        notifications: true,
      });
    await setDoc(doc(db, 'courses/course'), { title: 'Course', published: true });
    await setDoc(doc(db, 'courses/unrelated'), { title: 'Private', published: true });
    for (const [id, published, publishAt, expiresAt] of [
      ['public', true, 0, 0],
      ['draft', false, 0, 0],
      ['future', true, Date.now() + 60000, 0],
      ['expired', true, 0, Date.now() - 10000],
    ])
      await setDoc(doc(db, `courses/course/content/${id}`), {
        kind: 'material',
        published,
        publishAt,
        expiresAt,
      });
    await setDoc(doc(db, 'courses/course/content/assignment'), {
      kind: 'assignment',
      published: true,
      publishAt: 0,
      expiresAt: 0,
      deadline: Date.now() + 100000,
      maxFileMB: 1,
      allowLate: false,
    });
    for (const id of ['student', 'other']) {
      await setDoc(doc(db, `courses/course/submissions/${id}`), { ownerId: id });
      await setDoc(doc(db, `courses/course/grades/${id}`), { ownerId: id, published: true });
    }
    await setDoc(doc(db, 'courses/course/grades/draft'), { ownerId: 'student', published: false });
    await setDoc(doc(db, 'auditLogs/log'), { action: 'test' });
  });
});
afterAll(async () => {
  await env.cleanup();
});
function client(uid: string, role = 'student', verified = true) {
  return env.authenticatedContext(uid, { email_verified: verified, role });
}
describe('deny-by-default course authorization', () => {
  it('rejects anonymous users', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'courses/course')));
  });
  for (const uid of ['pending', 'suspended', 'rejected'])
    it(`blocks ${uid} accounts`, async () => {
      await assertFails(getDoc(doc(client(uid).firestore(), 'courses/course')));
    });
  it('allows an approved account without email verification', async () => {
    await assertSucceeds(
      getDoc(doc(client('student', 'student', false).firestore(), 'courses/course')),
    );
  });
  it('allows approved members to read published content', async () => {
    await assertSucceeds(
      getDoc(doc(client('student').firestore(), 'courses/course/content/public')),
    );
  });
  for (const id of ['draft', 'future', 'expired'])
    it(`hides ${id} material`, async () => {
      await assertFails(getDoc(doc(client('student').firestore(), `courses/course/content/${id}`)));
    });
  it('limits assistants to assigned courses', async () => {
    await assertSucceeds(
      getDoc(doc(client('assistant', 'assistant').firestore(), 'courses/course/content/draft')),
    );
    await assertFails(
      getDoc(doc(client('assistant', 'assistant').firestore(), 'courses/unrelated')),
    );
  });
  it('does not trust forged or stale claims without matching profile', async () => {
    await assertFails(getDoc(doc(client('student', 'administrator').firestore(), 'auditLogs/log')));
  });
  it('prevents role and account-status escalation', async () => {
    const db = client('student').firestore();
    await assertFails(updateDoc(doc(db, 'users/student'), { role: 'administrator' }));
    await assertFails(
      updateDoc(doc(db, 'users/student'), { status: 'approved', courseIds: ['unrelated'] }),
    );
  });
  it('prevents profile creation directly from a client', async () => {
    await assertFails(
      setDoc(doc(client('new').firestore(), 'users/new'), { role: 'student', status: 'pending' }),
    );
  });
  it('allows only safe preferences', async () => {
    await assertSucceeds(
      updateDoc(doc(client('student').firestore(), 'users/student'), { theme: 'dark' }),
    );
    await assertFails(
      updateDoc(doc(client('student').firestore(), 'users/student'), { theme: 'invalid' }),
    );
  });
  it('keeps grades and submissions private', async () => {
    const db = client('student').firestore();
    await assertSucceeds(getDoc(doc(db, 'courses/course/grades/student')));
    await assertFails(getDoc(doc(db, 'courses/course/grades/other')));
    await assertFails(getDoc(doc(db, 'courses/course/grades/draft')));
    await assertFails(getDoc(doc(db, 'courses/course/submissions/other')));
    await assertFails(
      setDoc(doc(db, 'courses/course/grades/student'), {
        ownerId: 'student',
        points: 100,
        published: true,
      }),
    );
  });
  it('supports ownership-filtered result queries', async () => {
    await assertSucceeds(
      getDocs(
        query(
          collection(client('student').firestore(), 'courses/course/grades'),
          where('ownerId', '==', 'student'),
          where('published', '==', true),
        ),
      ),
    );
  });
  it('restricts audit logs and global approvals to administrators', async () => {
    await assertFails(getDoc(doc(client('assistant', 'assistant').firestore(), 'auditLogs/log')));
    await assertSucceeds(
      getDoc(doc(client('admin', 'administrator').firestore(), 'auditLogs/log')),
    );
    await assertFails(
      updateDoc(doc(client('admin', 'administrator').firestore(), 'users/student'), {
        status: 'suspended',
      }),
    );
  });
  it('allows own progress with server timestamps only', async () => {
    const db = client('student').firestore();
    await assertSucceeds(
      setDoc(doc(db, 'courses/course/progress/student/items/public'), {
        completed: true,
        openedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db, 'courses/course/progress/other/items/public'), {
        completed: true,
        openedAt: serverTimestamp(),
      }),
    );
  });
});
describe('private storage', () => {
  it('accepts own valid submission, rejects another owner and executable files', async () => {
    const storage = client('student').storage();
    await assertSucceeds(
      uploadBytes(
        ref(storage, 'submissions/course/student/assignment/valid.stl'),
        new Uint8Array([1, 2, 3]),
        { contentType: 'application/octet-stream' },
      ),
    );
    await assertFails(
      uploadBytes(
        ref(storage, 'submissions/course/other/assignment/file.stl'),
        new Uint8Array([1]),
        { contentType: 'application/octet-stream' },
      ),
    );
    await assertFails(
      uploadBytes(
        ref(storage, 'submissions/course/student/assignment/file.exe'),
        new Uint8Array([1]),
        { contentType: 'application/octet-stream' },
      ),
    );
  });
  it('rejects oversized files', async () => {
    await assertFails(
      uploadBytes(
        ref(client('student').storage(), 'submissions/course/student/assignment/large.stl'),
        new Uint8Array(1024 * 1024 + 1),
        { contentType: 'application/octet-stream' },
      ),
    );
  });
  it('denies unapproved upload and other student downloads', async () => {
    await assertFails(
      uploadBytes(
        ref(client('pending').storage(), 'submissions/course/pending/assignment/file.stl'),
        new Uint8Array([1]),
        { contentType: 'application/octet-stream' },
      ),
    );
    await assertFails(
      getBytes(ref(client('other').storage(), 'submissions/course/student/assignment/valid.stl')),
    );
  });
});
