# Arhitektura

Vite/React/TypeScript frontend objavljuje se kao statička PWA na GitHub Pages. HashRouter radi bez rewrite poslužitelja. Service worker sprema samo statički okvir, ne privatne Firebase odgovore.

Firebase Auth služi za email/password prijavu; Firestore za podatke. Cloud Functions, Storage, FCM i App Check Enterprise nisu dio aplikacije. Google Disk služi za datoteke putem ručno podijeljenih poveznica. 3D studio parsira lokalne datoteke bez prijenosa.

`src/services/operations.ts` izvršava validirane Firestore operacije u pregledniku. Zod validacija pomaže korisniku, dok `firestore.rules` provodi autorizaciju i validaciju na poslužitelju. `src/lib/domain.ts` sadrži zajedničke tipove. Uloga i status čitaju se iz Firestore profila, bez custom claims.

Registracija: Auth račun → transakcijski createProfile → pending student → odobrenje administratora. Za stari Auth račun bez profila postoji obrazac dovršavanja profila. Prvi administrator postavlja se u Firebase konzoli. Asistenti imaju pristup samo dodijeljenim kolegijima.

Objavljeni sadržaj studentima se dohvaća upitima s vremenskim ograničenjima. Radi usporedbe sa serverskim vremenom koristi se sigurnosna margina: objava može kasniti približno jednu sekundu plus interval osvježavanja, a sadržaj s istekom uklanja se do minute ranije. Sat uređaja treba biti ispravan. Nema pozadinskog schedulera.

Uvoz izvornih podataka i opcionalni bootstrap izvršavaju se lokalnim Admin SDK skriptama. Nisu Cloud Functions. Autentikacijske tajne i izvorni podaci ne ulaze u frontend bundle.
