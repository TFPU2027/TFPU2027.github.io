# Analiza i migracija izvornog prototipa

Izvornik: `reference/MerlinLight-01.html`, 2744 retka, jedna HTML datoteka. Prikaz, stilovi, podatkovni objekt i svi kontroleri nalaze se zajedno. Tailwind CDN, Phosphor i stari SheetJS učitavaju se iz vanjskih izvora. Podaci žive u `defaultCourseData` / localStorage; sesija i zajednički PIN nisu prava zaštita. Postoji neupotrijebljeni izračun datumskog PIN-a. Nema stvarne Firebase prijave, ocjena ili predaja.

## Inventar

- Kolegij Prototipno 3D modeliranje, šifre DS033 / DAKD309, ak. god. 2026./2027., diplomski studij strojarstva, III. semestar.
- Nositelj prof. dr. sc. Sven Maričić; asistent Mateo Slivar, mag. ing. mech.
- Predavanja petkom 16–18, dvorana 314; vježbe 18–19, dvorana 312. Konzultacije i izvorne kontakt-adrese pohranjene u izdvojenom JSON-u.
- Četiri poglavlja koja grupiraju teme 1–15, 13 poveznica na predavanja/vježbe/podcast, šest ishoda I1–I6.
- Dvije obavijesti, 15 termina od 23.10. do 11.12.2026. Datumi nisu zamijenjeni izmišljenim aktualnim terminima.
- Korijenska Drive mapa, tri podmape, Meet link, onsite/online/hybrid način.
- Izvorni CRUD: obavijesti, poglavlja, materijali, termini i course metadata; premještanje drag/drop i strelicama, pretraživanje, filtri, kalendar i ICS/Google Calendar izvoz.
- Roster import iz XLS/XLSX/CSV ili slobodnog teksta, traženje emailova, oznake DS033/DAKD309, bez sigurnog backend upisa. Izvorni allowedStudents je prazan.
- HTML/JSON izvoz, reset demo podataka, upute za GitHub. Izvorne upute navode vanjski JSON dohvat, ali runtime ga ne implementira.

## Postupak

`npm run extract` parsira samo literalni objekt između COURSE_DATA oznaka kroz Acorn AST. Ne izvršava izvorni JavaScript. Dodaje ishode iz HTML-a i SHA-256 izvornika; rezultat je lokalni `data/reference-course.json`. Izvorne poveznice i nazivi ostaju identični.

`npm run seed` koristi Admin SDK i Zod modele. Stvara kolegij `p3dm-2026`, poglavlja `week-*`, materijale `mat-*`, obavijesti `ann-*` i termine `ev-*`. Termin se iz Europe/Zagreb pretvara u UTC uz DST. Postojeći dokumenti ne prepisuju se. Grupirane teme iz izvornika nisu izmišljeno rastavljene u 15 novih akademskih tekstova; editor podržava dodatne teme kad ih nastavnik unese.

## Kontrolni popis

- [x] Pregled strukture i funkcija izvornika.
- [x] Netaknut izvorni HTML i očuvan postojeći ignore zapis.
- [x] Izdvajanje 4 poglavlja, 13 materijala, 6 ishoda, 2 obavijesti i 15 termina.
- [x] Očuvanje kontaktnih, Drive i Meet podataka u lokalnom migracijskom izvoru.
- [x] Odvojeni server seed i zabrana javnog bundlanja privatnog sadržaja.
- [x] Novi sigurnosni model bez PIN-a i localStorage baze.
- [ ] Izvršiti produkcijski seed nakon Firebase setupa.
- [ ] Nastavnik potvrđuje Drive dopuštenja, raspored i aktualnost materijala.
- [ ] Ako postoje kasnije lokalne promjene u starom prototipu, prvo ih izvesti i pregledati; trenutačna migracija čita samo dostavljeni izvorni HTML.
