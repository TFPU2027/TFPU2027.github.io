# Prototipno 3D modeliranje — radni prostor kolegija

React + TypeScript aplikacija za TFPU / UNIPU, s Firebase backendom i GitHub Pages frontendom. Naziv aplikacije i putanja objave konfiguriraju se varijablama okruženja. Izvorni profesorov prototip nije izmijenjen.

## Što je implementirano

- Prijava, registracija, potvrda e-pošte, obnova lozinke, sigurna odjava i zaseban prikaz za račune na čekanju, odbijene i obustavljene račune.
- Tri uloge, provjera upisa u kolegij, administrativna odobrenja, dodjela uloga i zaštita posljednjeg administratora.
- Kolegiji, poglavlja, teme, vanjski materijali, napredak, obavijesti, raspored, Google Calendar / ICS izvoz i konzultacije.
- Uređivanje sadržaja, nacrti, planirana objava, povlačenje objave, premještanje mišem i tipkovnicom.
- Zadaci, privatni prilozi, serverska provjera rokova, pregled predaja, nacrti i objavljeni bodovi, evidencija prisutnosti.
- CSV, XLSX i zalijepljene tablice: mapiranje stupaca, provjera, pregled, otkrivanje duplikata, potvrda i izvještaj o pogreškama.
- Lokalni 3D preglednik STL / OBJ / PLY / samostalni GLTF / GLB; orbitiranje, pomak, zum, kadar, mreža, osi, žičani prikaz, boja, perspektivna/ortografska kamera i geometrijske mjere.
- Svijetla/tamna/sistemska tema, mobilna navigacija, PWA okvir, ručno prihvaćanje nadogradnje i opcionalne FCM obavijesti.
- Security Rules, Cloud Functions, audit zapisi, automatizirani testovi i CI/CD za GitHub Pages.

Ovo je prva funkcionalna verzija, **ne tvrdnja da je svih 60 točaka specifikacije potpuno završeno ili da je produkcija već aktivna**. Točne granice navedene su u [evidenciji provedbe](docs/progress.md).

## Brzi početak

Preduvjeti: Node.js 22.12+ (preporuka 22 LTS), npm i Java 21+ za emulatore.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

`.env.example` već sadrži dostavljenu **javnu web konfiguraciju** projekta `p3dm-c576a`. To nije administratorska vjerodajnica. Nemojte unositi service-account ključeve u `VITE_*` varijable. Frontend se otvara bez backend deploya, ali registracija i kolegiji zahtijevaju aktivne Firebase servise i objavljene funkcije.

## Lokalni razvoj bez produkcije

```powershell
Copy-Item .env.emulator.example .env.local
npm run emulators
```

U drugom terminalu:

```powershell
$env:GCLOUD_PROJECT='demo-p3dm'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
npm run extract
npm run seed
npm run dev
```

Izvorni HTML mora biti u `reference/MerlinLight-01.html` za izdvajanje stvarnog kolegija. Ta datoteka i generirani `data/` ostaju lokalni, prema postojećem `.gitignore`; ne ulaze u javni frontend ili Git. Na drugom računalu kopirajte ih sigurnim putem. Bez izvornika administrator može ručno dodati kolegij.

Emulator seed izrađuje `admin@example.test`, `assistant@example.test`, `student@example.test`, `pending@example.test`, `suspended@example.test`, s lozinkom `EmulatorOnly!2026`. **Ti računi nastaju samo za projekt `demo-*`, uz eksplicitno postavljene emulatore.** Ne postoje kao produkcijski pristup.

Emulator UI: [localhost:4000](http://127.0.0.1:4000). Podaci emulatora bez izvoza nestaju nakon gašenja. Promjene `.env.local` zahtijevaju ponovno pokretanje Vitea.

## Firebase produkcijski setup

Detaljni redoslijed nalazi se u [docs/deployment.md](docs/deployment.md). Ukratko:

1. U projektu `p3dm-c576a` uključite Authentication → Email/Password; dodajte stvarni GitHub Pages hostname u Authorized domains.
2. Kreirajte Firestore u odgovarajućoj EU lokaciji i Storage; nemojte koristiti otvorena testna pravila. Provjerite institucionalni odabir regije i naplatu.
3. Objavite Firestore i Storage pravila te Cloud Functions nakon svjesnog odabira billing plana. Lokacija funkcija u ovoj verziji je `europe-west1`.
4. Kopirajte `.env.example` u `.env.local`, pokrenite aplikaciju, registrirajte vlastiti račun i potvrdite e-poštu.
5. Pomoću pouzdanog Admin SDK okruženja postavite prvi administratorski račun:

```powershell
# Najprije gcloud auth application-default login u vašem pouzdanom lokalnom okruženju.
# U ovom terminalu NE smiju biti postavljene varijable emulatora.
$env:GCLOUD_PROJECT='p3dm-c576a'
npm run bootstrap -- --email=VASA_STVARNA_ADRESA --production
npm run extract
npm run seed -- --production
```

Seed nadodaje samo dokumente koji nedostaju; **ne prepisuje već uređeni sadržaj**. Skripta za administratorski račun ne stvara lozinku ni Auth identitet: najprije se registrirajte i potvrdite e-poštu. Nakon bootstrapa kliknite „Osvježi status”.

Cloud Functions i korištenje Cloud Storagea mogu zahtijevati Blaze / povezanu naplatu. U ovom radu nisu aktivirani plaćeni resursi niti izvršen deploy u produkciju. Povezivanje javne konfiguracije samo po sebi ne aktivira backend.

## GitHub Pages

Workflow `.github/workflows/pages.yml` na push u `main` provjerava kod i pravila, gradi `dist` i objavljuje frontend. U GitHub repozitoriju uključite **Settings → Pages → Source: GitHub Actions**. Podesite Actions dopuštenja ako ih organizacija ograničava.

Podržan je root `ime.github.io` i projektni `/repo/` hosting. Workflow automatski prepoznaje naziv repozitorija. Za prilagođenu domenu ili putanju postavite repository variable `VITE_BASE_PATH`, npr. `/` ili `/kolegij/` (obavezno oba kosa znaka). HashRouter čuva direktne poveznice i refresh bez serverskih rewrites.

Javni Firebase podaci u CI-u uzimaju se iz `.env.example`. Za drugi projekt promijenite tu datoteku. Opcionalne repository variables: `VITE_APP_CHECK_SITE_KEY`, `VITE_FIREBASE_VAPID_KEY`. Backend se **ne** objavljuje GitHub Pages workflowom.

```powershell
git add .
git commit -m "Build course workspace with Firebase backend"
git push origin main
```

Push i commit nisu automatski napravljeni. Provjerite `git remote -v` prije pushanja.

## Provjere

```powershell
npm run lint
npm run typecheck
npm test
npm run test:rules
npx playwright install chromium
npm run test:e2e
npm run build
```

Za autentificirane Playwright scenarije pokrenite emulatore, seed i Vite s emulator konfiguracijom, zatim postavite `$env:TEST_EMULATORS='1'` i pokrenite `npm run test:e2e`. Standardni testovi ne trebaju produkcijske vjerodajnice.

## Arhitektura i održavanje

`src/features/` sadrži funkcionalne cjeline, `src/services/` Firebase pristup, `functions/src/` serverske operacije i zajedničke Zod modele. `src/app/` sadrži providere, rute i raspored; `src/components/ui/` Radix/shadcn stilizirane primitive. Stilovi su semantički CSS tokeni povezani s Tailwindom. Teški 3D i administrativni dijelovi učitavaju se po potrebi.

- [Arhitektura](docs/architecture.md)
- [Model podataka](docs/data-model.md)
- [Sigurnost i privatnost](docs/security.md)
- [Dizajn](docs/design-system.md)
- [Migracija izvornika](docs/migration.md)
- [Objava i PWA](docs/deployment.md)
- [Izvedeno, ograničenja i preostali rad](docs/progress.md)
