export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const known: Record<string, string> = {
      'push-unsupported': 'Ovaj preglednik ne podržava push obavijesti.',
      'push-unconfigured': 'Push obavijesti još nisu konfigurirane.',
      'push-denied': 'Dopuštenje za obavijesti nije odobreno.',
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
    'functions/permission-denied': 'Nemate ovlasti za ovu radnju.',
    'functions/unavailable': 'Poslužitelj nije dostupan. Provjerite vezu i Firebase postavke.',
    'auth/operation-not-allowed': 'Prijava e-poštom još nije uključena u Firebase konzoli.',
    'auth/invalid-api-key': 'Nedostaje valjana Firebase konfiguracija.',
    'storage/unauthorized': 'Prijenos nije dopušten. Provjerite rok i format datoteke.',
  };
  if (messages[code]) return messages[code];
  if (
    ['functions/invalid-argument', 'functions/failed-precondition', 'functions/not-found'].includes(
      code,
    ) &&
    error instanceof Error
  )
    return error.message;
  return 'Radnja nije uspjela. Pokušajte ponovno; ako se ponavlja, obratite se administratoru.';
}
