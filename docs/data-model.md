# Model podataka

- `users/{uid}`: ime, prezime, email, studentId, program, role, status, courseIds, theme, notifications, createdAt, updatedAt. Novi korisnik može stvoriti samo vlastiti pending/student profil bez kolegija. Notifications je zadržano polje starijih profila; push više nije implementiran.
- `courses/{id}`: metapodaci kolegija, nastavnici, raspored, ishodi, published i poveznice na Disk.
- `courses/{id}/members/{uid}`: ime, prezime, studentId. Minimalni popis za evidenciju nastave; administrator ga ažurira zajedno s upisom studenta. Asistent ne dobiva pristup globalnoj zbirci users.
- `courses/{id}/content/{id}`: chapter/topic/material/announcement/assignment/event/model, naslov, opis, vanjski URL, redoslijed, published, publishAt, expiresAt. Assignment ima deadline, maxPoints, allowLate. Nema postavki upload veličine.
- `courses/{id}/submissions/{uid}_{assignmentId}`: ownerId, studentName, assignmentId, comment, link, reviewed, submittedAt. Link je HTTPS Google Disk poveznica. Datoteke se ne spremaju u Firebase.
- `courses/{id}/grades/{submissionId}`: ownerId, assignmentId, assignmentTitle, points, maxPoints, feedback, published, updatedAt.
- `courses/{id}/attendance/{uid}_{eventId}`: ownerId, eventId, eventTitle, status, note, updatedAt.
- `courses/{id}/progress/{uid}/items/{id}`: completed, openedAt.
- `courses/{id}/roster/{sha256(email)}`: name, email, privateEmail, studentId, group, updatedAt; vidi samo administrator.
- `auditLogs/{id}`: actorId, action, entity, createdAt. Klijentski zapis aktivnosti, uz pravila koja sprečavaju krivotvorenje identiteta i promjenu/brisanje postojećeg zapisa. Nije potpuni serverski audit jer modificirani klijent može izostaviti zapis.
- `importJobs/{id}`: courseId, count, actorId, createdAt.
- `users/{uid}/notifications/{id}`: ranije obavijesti mogu se čitati i označiti pročitanima; nema pozadinskog generiranja niti push slanja.

Vrijeme upisa koristi Firestore serverTimestamp. Rokovi i vrijeme objave su epoch milisekunde, događaji ISO UTC. Kalendar prikazuje Europe/Zagreb.
