import { useState } from 'react';
import { errorMessage } from '../lib/errors';
export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [success, setSuccess] = useState('');
  async function run(fn: () => Promise<unknown>, message = 'Promjene su spremljene.') {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await fn();
      setSuccess(message);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, success, run };
}
