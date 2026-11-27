# Evidencija provedbe

## Plan

1. Analiza izvornika i determinističko izdvajanje nastavnih podataka.
2. React/Vite/TypeScript, teme, prilagodljiva navigacija, Firebase i PWA.
3. Prijava bez potvrde e-pošte, odobrenje računa i ovlasti na poslužitelju (izmjena prema izričitoj uputi korisnika).
4. Materijali, napredak, obavijesti, raspored, konzultacije i urednički prostor.
5. Zadaci, predaje, ocjene, prisutnost, uvoz studenata i 3D preglednik.
6. Automatizirane provjere, dokumentacija i GitHub Pages workflow.

## Početno stanje

Repozitorij nema commitova. Postoji lokalni `.gitignore` i netaknuti `reference/MerlinLight-01.html` (2744 retka). Nema postojeće React aplikacije ni backend konfiguracije. Izvornik koristi zajednički PIN, sessionStorage i localStorage; ti mehanizmi neće biti preneseni.

Agent nije izvršio produkcijsku objavu, uključivanje naplate ni Git push. Korisnik je tijekom rada sam napravio commit `556ca64`; nastavljeno je na toj radnoj kopiji bez prepisivanja Git povijesti.

## Implementirano i provjereno

- Faza 1: modularna React/Vite/TypeScript aplikacija, teme, navigacija, konfiguracija i deterministička migracija. Izvorni HTML ostao je neizmijenjen.
- Faza 2: Auth, registracija, reset lozinke, administratorovo odobrenje, uloge i upisi, bootstrap, deny-by-default pravila, audit i zaštita posljednjeg administratora.
- Faza 3: stvarni sadržaj kolegija, poglavlja, materijali, ishodi, obavijesti, kalendar, konzultacije, poveznice, editor, poredak te validirani CSV/XLSX/paste uvoz.
- Faza 4: napredak, zadaci, privatni upload predaja, serverska provjera roka, pregled, nacrt/objava bodova, povratne informacije i prisutnost; in-app obavijesti i opcionalni generički push.
- Faza 5: stvarni lokalni STL/OBJ/PLY/GLTF/GLB preglednik, geometrijske mjere, kamera, mreža, osi, boja i fullscreen.
- Faza 6: PWA shell, offline indikator, prompt za update, GitHub Pages workflow, dokumentacija, unit/UI, emulator rules i browser testovi.

Provjere tijekom rada: TypeScript frontend/backend i ESLint prolaze; produkcijski build prolazi; 10 unit/UI testova i 21 Firestore/Storage test prolaze; 27 dodatnih serverskih integracijskih provjera prolazi. Browser smoke testovi pokrivaju šest širina ekrana i teme. Dodatni emulator browser scenariji provjeravaju registraciju bez potvrde e-pošte, oporavak prekinutog stvaranja profila, studentski rad, pending gate i administratorsku objavu. Završno: svih 9 javnih browser scenarija i svih 5 autentificiranih emulator scenarija prošli su (u odvojenim pokretanjima; studentski scenarij ponovljen nakon popravka testnog selektora). Nakon uklanjanja provjere e-pošte ponovno je prošlo svih 21 Security Rules testova.

`npm audit --omit=dev`: 0 poznatih ranjivosti u produkcijskim ovisnostima. Razvojni Firebase CLI lanac još ima moderate advisories; nije korišten prisilan downgrade/major override cijelog CLI-ja. Podržani gRPC override uklanja prijavljenu produkcijsku ranjivost.

## Naknadne ispravke prema korisniku

- Potvrda e-pošte potpuno uklonjena iz registracije, bootstrap skripte, funkcija i Security Rules. Administrator može odobriti račun s `emailVerified=false`. Reset lozinke i dalje šalje e-poštu.
- Registracija ostaje u stanju učitavanja dok traje stvaranje profila. Ako backend odbije pristup ili stvaranje profila zakaže, prikazuje se stanje nedostupnog profila s ponovnim pokušajem, a ne novi prazni obrazac registracije. Podaci za ponovni pokušaj čuvaju se samo u memoriji aktivne sesije.
- Popravljen Firebase HMR singleton i početni prazan cursor u administratorskim paginiranim upitima.

## Produkcijski preduvjeti / blokade

`firebase login:list` nije pronašao autorizirani račun. Nije moguće objaviti backend ili provjeriti produkcijska pravila samo s javnim web API ključem. Korisnikova snimka pokazuje odbijen pristup profilu: prije rada stvarnih računa treba objaviti navedena pravila i callable funkcije u `p3dm-c576a`. Zasebno provjeriti Blaze, Firestore/Storage lokacije, CORS, Auth domene, App Check, VAPID, prvi administrator i produkcijski seed. Odluku o naplati i institucionalnim pravilima donosi vlasnik.

## Preostali opseg iz pune specifikacije

Ova verzija nije završena implementacija svake stavke svih 60 poglavlja. Ostaju: masovna odobrenja/odbijanja, interni razlog odbijanja i automatski roster-match prikaz; dodatne komponente ocjenjivanja i konfigurabilni pragovi; napredna povijest predaja/ocjena; native upload i ugrađeni audio/PDF pregled nastavnih materijala (sada se koriste izvorne vanjske poveznice); izravan prikaz privatnog predanog modela u reviewer UI-u; XLS parser (XLS treba prethodno pretvoriti u XLSX/CSV); napredni JSON import/export; dodatna paginacija iznad navedenih limita; engleski prijevod i centralizacija svih UI poruka; podsjetnici na rokove/zakazane push objave; automatsko čišćenje starih datoteka; puni accessibility/Lighthouse audit, testovi fizičkih mobilnih uređaja i produkcijska FCM provjera.

Nisu izmišljeni službeni pragovi ocjena niti obećana formalna GDPR usklađenost. Nema placeholder gumba koji tvrde da obavljaju neimplementiranu radnju.

