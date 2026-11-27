# Sigurnost

Firestore pravila su obavezna. Klijentska kontrola uloga i Zod nisu sigurnosna granica. Svaki upis direktno u bazu provjerava se pravilima.

Novi račun stvara samo vlastiti student/pending profil s praznim courseIds i vlastitom Auth e-poštom. Potvrda e-pošte nije potrebna. Vlasnik može uređivati ime, prezime i postavke, ali ne ulogu/status/upise. Administrator upravlja odobrenjima, a svoju ili tuđu postojeću administratorsku ulogu/status ne može smanjiti iz aplikacije. Takve promjene zahtijevaju pouzdanu Firebase konzolu.

Asistent uređuje sadržaj i ocjene samo svojih kolegija. Student vidi samo objavljeni sadržaj unutar vremena objave i vlastite predaje, objavljene ocjene i evidenciju. Rok predaje provjerava serverski request.time. Pregledana predaja zaključana je studentu. Ne dopušta se promjena vlasnika predaje ni ocjene. Bodovi ne smiju prelaziti maksimum zadatka.

Google Disk poveznice za predaju prihvaćaju samo HTTPS drive.google.com/docs.google.com. Ne prihvaćaju se slične lažne domene. To ne jamči da datoteka postoji ili da nastavnik ima pristup: dijeljenje se postavlja na Disku. Firestore zaštita ne upravlja Drive dopuštenjima.

Audit je pomoćni klijentski dnevnik s provjerom autora i serverskog vremena; nije neizostavljiv serverski zapis. Import je ograničen na 200 redaka po potvrdi, s ključem izvedenim iz emaila. Prava se ne dodjeljuju automatski uvozom roster podataka.

Privatni podaci nisu u javnom bundleu, service workeru ili trajnoj Firestore offline pohrani. Izvorni HTML i generirani seed podaci su git-ignored. Service account ključeve ne objavljujte. Testove pravila pokreće `npm run test:rules` bez Functions ili Storage emulatora.
