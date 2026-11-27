import { initializeApp, applicationDefault } from 'firebase-admin/app';
export function adminContext() {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.GCLOUD_PROJECT || (emulator ? 'demo-p3dm' : '');
  if (!projectId)
    throw new Error(
      'Set GCLOUD_PROJECT explicitly. Production needs Application Default Credentials.',
    );
  if (emulator && !projectId.startsWith('demo-'))
    throw new Error('Emulators must use a demo- project.');
  if (!emulator && !process.argv.includes('--production'))
    throw new Error('Production write requires explicit --production.');
  initializeApp({ projectId, ...(!emulator ? { credential: applicationDefault() } : {}) });
  return { projectId, emulator: Boolean(emulator) };
}
