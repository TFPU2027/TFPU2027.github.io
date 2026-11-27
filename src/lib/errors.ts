export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const known: Record<string, string> = {
      'file-too-large': 'Datoteka premašuje dopuštenu veličinu.',
      offline: 'Radnja zahtijeva internetsku vezu.',
    };
    if (known[error.message]) return known[error.message];
  }
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'E-pošta ili lozinka nisu ispravni.',
    'auth/email-already-in-use':
      'Račun s ovom e-poštom već postoji. Prijavite se ili obnovite lozinku.',
    'auth/weak-password': 'Lozinka nije dovoljno snažna.',
    'auth/too-many-requests': 'Previše pokušaja. Pričekajte pa pokušajte ponovno.',
    'auth/network-request-failed': 'Provjerite internetsku vezu.',
    'permission-denied': 'Nemate pristup ovim podacima. Osvježite status računa.',
    'auth/operation-not-allowed': 'Prijava e-poštom još nije uključena u Firebase konzoli.',
    'auth/invalid-api-key': 'Nedostaje valjana Firebase konfiguracija.',
  };
  if (messages[code]) return messages[code];
  if (error instanceof Error && !code && error.name !== 'ZodError') return error.message;
  if (error instanceof Error && error.name === 'ZodError')
    return 'Provjerite unesene podatke i poveznicu na Google Disk.';
  return 'Radnja nije uspjela. Pokušajte ponovno.';
}
