# Prototipno 3D modeliranje

React + TypeScript LMS za GitHub Pages. Firebase služi za Firestore podatke i prijavu e-poštom/lozinkom. Datoteke se ručno postavljaju na Google Disk; aplikacija sprema i otvara njihove poveznice.

Nema Cloud Functions, Firebase Storage, FCM push obavijesti, App Check Enterprise ni poslužitelja koji treba objaviti. Potvrda e-pošte nije potrebna. Korištenje je namijenjeno Firebase Spark planu, unutar njegovih kvota. Projektni billing plan ne mijenja se promjenom koda: u Firebase konzoli provjerite da je Spark. [Službeni opis planova](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).

## Pokretanje

Node 22.12+:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

PowerShell umjesto `cp`: `Copy-Item .env.example .env.local`.

## Objavljivanje i prvi administrator

1. U Firebase Authentication uključite Email/Password i dodajte svoju GitHub Pages domenu u Authorized domains.
2. Firestore Database → Rules: zalijepite cijeli sadržaj `firestore.rules` i kliknite Publish.
3. Objavite indekse iz `firestore.indexes.json` (upute u `docs/deployment.md`). Za registraciju indeksi nisu potrebni.
4. Pushajte kod na GitHub. Settings → Pages → Source: GitHub Actions.
5. Registrirajte se. Ako račun već postoji u Authentication, prijavite se postojećom lozinkom. Ako profil nedostaje, jednom ispunite **Dovršite profil računa** i kliknite **Spremi profil**.
6. Firestore Database → Data → `users` → dokument s vašim Authentication UID-om. Promijenite STRING polja `role` na `administrator` i `status` na `approved` (točno tako, ne `admin` ili `approves`).
7. Osvježite status. U aplikaciji otvorite administraciju kolegija i dodajte kolegij, zatim materijale i Google Disk poveznice. Ostale korisnike odobrava administrator u aplikaciji.

Ne stvarajte drugi Authentication račun. Authentication račun i Firestore profil dva su odvojena zapisa. Custom claims nisu potrebni. Administratorima se uloga i status mogu smanjiti samo iz pouzdane Firebase konzole; aplikacija time štiti administrativni pristup od slučajnog uklanjanja.

## Datoteke

Student prenese rad na Google Disk, podijeli ga s nastavnikom i zalijepi HTTPS poveznicu `drive.google.com` ili `docs.google.com` uz komentar. Nastavnik otvara poveznicu pri ocjenjivanju. Aplikacija ne mijenja Drive dopuštenja; korisnik ih postavlja u Disku. Privatne radove dijelite s nastavnikom, ne cijelim internetom.

3D studio učitava datoteke lokalno u pregledniku; ne prenosi ih u oblak. Materijali mogu koristiti postojeće HTTPS poveznice iz izvornog kolegija.

## Provjera

```sh
npm run lint
npm run typecheck
npm test
npm run test:rules
npm run test:e2e
npm run build
```

Testovi pravila trebaju Javu 21. Za integracijske scenarije preglednika pokrenite `npm run emulators`, postavite varijable iz `.env.emulator.example` za Vite proces, zatim:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 GCLOUD_PROJECT=demo-p3dm npm run seed
TEST_EMULATORS=1 npm run test:e2e
```

PowerShell varijable postavljajte kao `$env:NAZIV='vrijednost'`. Emulator koristi samo Auth i Firestore. Testni računi: `admin@example.test`, `assistant@example.test`, `student@example.test`, `pending@example.test`, `suspended@example.test`; lozinka `EmulatorOnly!2026`. `legacy@example.test` ima samo Auth račun radi provjere oporavka profila.

Izvorni kolegij nije dio javnog bundlea. Lokalni uvoz opisan je u `docs/migration.md`. Service account ključevi ne idu na GitHub.

## Uređivanje i instalacija aplikacije

Administrator otvara **Podaci predmeta** u administratorskom izborniku za naziv/opis predmeta, nastavnike, termine konzultacija, ishode i Google Disk mape. Gumb **Uredi sadržaj** na materijalu, poglavlju, obavijestima, zadacima ili kalendaru vodi na odgovarajući editor. Izmjena materijala uključuje naslov, tekst i poveznicu na datoteku. Datoteke ostaju na Google Disku; zamjenu i dopuštenja dijeljenja uređujete tamo.

Spremljeni podaci su zajednički u Firestoreu. Korisnici vide spremljene promjene nakon osvježavanja stranice. Nacrti ostaju dostupni osoblju; studenti vide samo objavljen sadržaj unutar postojećeg vremena objave. Firestore indeksi, Security Rules i zaštita administratorskih računa nisu promijenjeni.

Mali gumb **Instaliraj aplikaciju** nalazi se dolje desno. Otvara izvorni dijalog kada ga preglednik podržava, inače kratke upute. U instaliranom standalone prikazu se ne prikazuje. Ikone TFPU uključuju zaobljenu standardnu ikonu, zasebnu maskable ikonu i Apple touch ikonu.
