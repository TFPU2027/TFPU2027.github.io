# Lokalni uvoz izvornog kolegija

Izvor `reference/MerlinLight-01.html` ostaje nepromijenjen i nije dio javne objave. `npm run extract` AST parserom izdvaja podatke u ignorirani `data/reference-course.json`.

`npm run seed` lokalno pokreće Admin SDK, bez Cloud Functions. Skripta stvara samo dokumente koji ne postoje. Zadržava izvorne Google Disk/Meet poveznice i prevodi termine iz Europe/Zagreb u UTC. U emulatoru dodatno stvara testne Auth račune i članstvo kolegija.

Za produkcijski uvoz postavite `GCLOUD_PROJECT=p3dm-c576a` i lokalne Application Default Credentials ili `GOOGLE_APPLICATION_CREDENTIALS` na privatnu datoteku izvan repozitorija. Pokrenite:

```sh
npm run extract
npm run seed -- --production
```

To je lokalni administratorski pristup Firestoreu, ne objava dodatne usluge. Uvoz troši uobičajene Firestore upise. Kolegij možete umjesto skripte unijeti kroz administratorsko sučelje.

Prvog administratora postavite u Firebase konzoli promjenom role/status na administrator/approved. Opcionalna lokalna skripta `npm run bootstrap -- --email=ADRESA --production` radi isto za postojeći profil; nije potrebna za rad aplikacije i ne postavlja custom claims.

Kod više ne sadrži Firebase Storage ni upload. Postojeće datoteke na udaljenim uslugama nisu automatski migrirane ili brisane. Ako ih ima, premjestite ih na Disk i zamijenite poveznice. Novi projekt prikazan u razgovoru imao je praznu Firestore bazu.
