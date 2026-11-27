import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { adminContext } from './admin-context.mjs';
adminContext();
const email = process.argv.find((a) => a.startsWith('--email='))?.slice(8);
if (!email) throw new Error('Usage: npm run bootstrap -- --email=you@example.com [--production]');
const user = await getAuth().getUserByEmail(email);
const db = getFirestore();
await db.doc(`users/${user.uid}`).update({
  role: 'administrator',
  status: 'approved',
  updatedAt: FieldValue.serverTimestamp(),
});
console.log('Administrator configured. Refresh the account status in the app.');
