# Objava i okruženja

## Firebase

Firebase CLI nalazi se u devDependencies. Prijavite se kao vlasnik projekta: `npx firebase login`. Kreiranje projekata/baza/bucketova i promjena billing plana nisu automatizirani. Odaberite EU lokacije u konzoli prema institucionalnoj politici; lokaciju postojeće baze nemojte pretpostaviti iz konfiguracije frontenda.

```powershell
npm ci
npm run typecheck
npx firebase deploy --only firestore:rules,firestore:indexes,storage --project p3dm-c576a
npx firebase deploy --only functions --project p3dm-c576a
```

Za funkcije se može tražiti Blaze plan. Runtime je Node 22; `europe-west1` je postavljen u funkcijama i frontend defaultu. Ako mijenjate regiju, promijenite oba. Firebase će pri deployu tražiti cross-service dopuštenje Storage Rules → Firestore lookup; pregledajte i odobrite ga za ovaj projekt.

Prvo uključite Email/Password, Firestore i Storage. Dodajte GitHub hostname u Auth authorized domains. Za privatne Storage preuzimanja konfigurirajte CORS prema stvarnom originu, npr. datotekom izvan repozitorija:

```json
[{ "origin": ["https://VAS-HOST.github.io"], "method": ["GET"], "maxAgeSeconds": 3600 }]
```

Primijenite `gcloud storage buckets update gs://p3dm-c576a.firebasestorage.app --cors-file=PUTANJA_DO_CORS_JSON`. Prije izvršavanja provjerite stvarni naziv bucketa. CORS ne mijenja Security Rules autorizaciju.

Admin SDK skripte koriste Application Default Credentials; ne šaljite privatni ključ u chat ili Git. Bootstrap argument je e-pošta već registriranog računa (potvrda e-pošte nije potrebna). Za produkcijske skripte obavezno postavite `GCLOUD_PROJECT` i `--production`. Ne ostavljajte emulator varijable u tom terminalu.

## App Check i push

Registrirajte reCAPTCHA Enterprise provider za stvarnu domenu. Postavite javni `VITE_APP_CHECK_SITE_KEY`, rebuildajte frontend, zatim postavite `ENFORCE_APP_CHECK=true` u konfiguraciju funkcija i ponovno ih objavite. Enforcement uključite i za Firestore i Storage nakon provjere registracije klijenata. Nema sigurnosnog bypassa u produkcijskom buildu.

Za FCM kreirajte Web Push certificate u Firebase Cloud Messagingu; javni VAPID key postavite u `VITE_FIREBASE_VAPID_KEY`. Korisnik sam uključuje push u Postavkama. Service worker prima generičnu obavijest bez imena, bodova ili privatnog teksta. Firestore trigger šalje notifikacije pri novoj trenutno objavljenoj obavijesti/zadatku, a objavljena ocjena i promjena statusa stvaraju zasebne in-app zapise. **Planirane buduće objave ne pokreću push kada dođe datum bez nove izmjene dokumenta; deadline reminder scheduler nije implementiran.**

Push nije podržan jednako u svim preglednicima. iOS zahtijeva podržanu verziju OS-a i instaliranu web aplikaciju; dostupnost provjerava Firebase SDK. Stvarnu isporuku push poruka testirajte na uređaju poslije deploya. Lokalni emulator ne emulira FCM isporuku.

## PWA i GitHub Pages

Vite base, manifest scope/start_url, ikone i service worker prate `VITE_BASE_PATH`. URL mora imati početni i završni `/`. Service worker koristi injectManifest, cacheira samo statički build, a navigaciju vraća na aplikacijski shell. HashRouter radi i u projektnoj podmapi. Nema runtime cachiranja Firebase podataka. Nova verzija traži korisnikov klik, kako reload ne bi prekinuo unos.

Settings → Pages mora koristiti GitHub Actions. Workflow provjerava kod, pravila, browser smoke testove, build i objavljuje samo `dist/`. Rules i Functions deploy ostaju zasebni. GitHub Environment može dodatno zahtijevati odobrenje vlasnika repozitorija.

Za provjeru subpath builda lokalno: postavite `VITE_BASE_PATH=/provjera/`, pokrenite build i preview pa otvorite `/provjera/#/login`. Poslije provjere vratite stvarnu putanju. Na prilagođenoj domeni koristite `/`; DNS/CNAME nije automatski postavljen.

Službeni izvori: [Vite setup](https://vite.dev/guide/), [Firebase callable setup](https://firebase.google.com/docs/functions/callable), [Storage uvjeti pristupa](https://firebase.google.com/docs/storage/security/rules-conditions).
