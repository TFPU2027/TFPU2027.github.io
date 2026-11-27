# Stanje nakon migracije na Firestore + Google Disk

Implementirano: direktna registracija i oporavak profila, odobrenja i uloge u Firestoreu, upravljanje sadržajem/kolegijima, Drive poveznice za predaje, ocjenjivanje, prisutnost, uvoz roster podataka, napredak i lokalni 3D studio.

Uklonjeno: Cloud Functions kod/workspace/deploy, Firebase Storage konfiguracija/pravila/upload/download, push integracija i App Check Enterprise. Potvrda emaila i custom claims nisu potrebni.

Pravila štite privatnost, članstvo, uloge, rokove i bodove. Testovi uključuju izravne pokušaje neovlaštenih upisa. Autoritativna pravila nalaze se u firestore.rules; indeksne definicije u firestore.indexes.json.

Produkcijska pravila/indeksi, billing plan i udaljeni resursi nisu mijenjani. Korisnik ih objavljuje putem Firebase konzole ili Firestore-only CLI naredbe iz deployment uputa. GitHub push nije izvršen.

Granice: Drive sharing se postavlja ručno; nema push niti pozadinskih triggera; pomoćni audit generira klijent; vrijeme objave ima opisanu marginu i interval osvježavanja; quota Spark plana vrijedi za sve čitanje/pisanje.

Provjere ove migracije: lint, TypeScript/build, 10 unit testova, 18 testova Firestore pravila i 15 scenarija u Chromiumu (14 općih + cijela Drive predaja/ocjenjivanje). Produkcijski indeksi zahtijevaju objavu na stvarnom projektu.
