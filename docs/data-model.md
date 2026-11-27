# Model podataka

| Putanja                                         | Namjena i pristup                                                                                                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users/{uid}`                                   | Privatni profil, email, ime, JMBAG/program, role, status, courseIds (max 20), theme, notifications; vlasnik i administrator čitaju. Klijent mijenja samo ime i preference.            |
| `courses/{courseId}`                            | Akademska godina, šifre, opis, ishodi, nastavnici, konzultacije, raspored, modalitet i Drive/Meet poveznice; čitaju dodijeljeni odobreni korisnici.                                   |
| `courses/{id}/content/{contentId}`              | Discriminant `kind`: chapter/topic/material/announcement/assignment/event/model; naslov, tijelo, objava, raspored objave, poredak i poveznice. `chapterId`/`topicId` čuvaju relacije. |
| `courses/{id}/progress/{uid}/items/{itemId}`    | Privatni napredak: completed i openedAt server timestamp. Ne utječe na ocjene.                                                                                                        |
| `courses/{id}/submissions/{uid}_{assignmentId}` | Trenutna predaja, vlasnik, komentar, Storage putanje, vrijeme predaje, reviewed. Nema privatnih nastavničkih bilješki u ovom dokumentu.                                               |
| `courses/{id}/grades/{submissionId}`            | Bodovi, maksimum, povratna informacija i published; student vidi samo vlastite objavljene dokumente.                                                                                  |
| `courses/{id}/attendance/{uid}_{eventId}`       | Status present/absent/excused/late i bilješka; student vidi samo svoj zapis.                                                                                                          |
| `courses/{id}/roster/{sha256(email)}`           | Uvezeni popis, administrator only; idempotentni dokument po normaliziranoj e-pošti. Ne dodjeljuje pristup.                                                                            |
| `users/{uid}/notifications/{id}`                | Obavijesti o računu, sadržaju i rezultatima; samo vlasnik. Klijent mijenja samo read.                                                                                                 |
| `users/{uid}/devices/{hash}`                    | Privatni FCM tokeni; samo vlasnik i pouzdani backend.                                                                                                                                 |
| `auditLogs/{id}` / `importJobs/{id}`            | Neizmjenjivi zapis poslužiteljskih operacija; samo administrator čita.                                                                                                                |
| `system/admins`                                 | Transakcijski broj aktivnih administratora; samo Admin SDK.                                                                                                                           |

Objava sadržaja koristi `published`, `publishAt` i `expiresAt` (epoch milisekunde; 0 = bez ograničenja). Calendar startsAt/endsAt pohranjeni su kao ISO UTC. Rokovi se provjeravaju na poslužitelju. Standardni audit datumi i vrijeme predaje koriste server timestamp.

Studentske liste grade/submission/attendance upita filtriraju ownerId; grades dodatno published. Firestore automatski indeksi pokrivaju trenutačne equality upite. `firestore.indexes.json` nema ručnih kompozitnih indeksa. Sadržaj se dohvaća putem autorizirane funkcije, ne preuzimanjem svih privatnih kolegija.

Računi se suspendiraju, sadržaj se povlači iz objave. Nema trajnog brisanja korisnika u UI-u. Zamjena predaje čuva samo aktualni dokument; stare datoteke ostaju privatne do administratorskog čišćenja. Audit čuva metapodatke promjena, ne potpune povijesne kopije radova.
