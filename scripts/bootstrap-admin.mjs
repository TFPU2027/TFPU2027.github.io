import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { adminContext } from './admin-context.mjs';
adminContext();
const email = process.argv.find((a) => a.startsWith('--email='))?.slice(8);
if (!email) throw new Error('Usage: npm run bootstrap -- --email=you@example.com [--production]');
const user = await getAuth().getUserByEmail(email);
if (!user.emailVerified) throw new Error('Verify the email first.');
const db = getFirestore();
await db.runTransaction(async (tx) => {
  const ref = db.doc(`users/${user.uid}`),
    countRef = db.doc('system/admins');
  const [p, c] = await Promise.all([tx.get(ref), tx.get(countRef)]);
  if (!p.exists) throw new Error('Register in the app first.');
  const already = p.data().role === 'administrator' && p.data().status === 'approved';
  tx.update(ref, {
    role: 'administrator',
    status: 'approved',
    updatedAt: FieldValue.serverTimestamp(),
  });
  tx.set(countRef, { count: (c.data()?.count ?? 0) + (already ? 0 : 1) });
  tx.create(db.collection('auditLogs').doc(), {
    actorId: 'trusted-bootstrap',
    action: 'bootstrapAdmin',
    entity: user.uid,
    createdAt: FieldValue.serverTimestamp(),
  });
});
await getAuth().setCustomUserClaims(user.uid, { ...user.customClaims, role: 'administrator' });
console.log('Administrator configured. Refresh the account status in the app.');
