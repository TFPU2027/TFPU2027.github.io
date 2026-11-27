# Objavljivanje: GitHub Pages + Firebase Spark

Frontend se objavljuje GitHub Actions workflowom na main grani. Nema Functions ni Storage deploymenta. Za projekt p3dm-c576a koriste se javne varijable u `.env.example`; to nisu administratorske vjerodajnice.

## Firestore pravila

Firebase Console → Firestore Database → Rules → zamijeniti cijeli sadržaj datotekom `firestore.rules` → Publish. Nakon ove promjene registracija sama upisuje `users/{uid}` s ulogom student i statusom pending. Nikada ne objavljujte otvorena pravila `allow read, write: if true`.

## Indeksi

Najjednostavnije lokalno, nakon prijave u Firebase CLI:

```sh
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes --project p3dm-c576a
```

Ovo objavljuje samo pravila i indekse baze. Alternativno ručno u Firestore → Indexes → Composite dodajte Collection scope indekse:

| Collection ID | Polja (Ascending)               |
| ------------- | ------------------------------- |
| content       | published, expiresAt, publishAt |
| content       | published, publishAt, expiresAt |
| grades        | ownerId, published              |

Pričekajte da indeksi postanu Enabled. Ako Firebase prijavi nedostajući indeks, otvorite poveznicu iz konzole preglednika i kreirajte predloženi indeks. Emulator provjerava pravila, ali ne zahtijeva produkcijske indekse.

## Prvi administrator i stari račun

Prijavite se postojećim računom; nemojte se ponovno registrirati istom e-poštom. Ako Auth račun postoji, a Firestore profil ne postoji, stranica Dovršite profil računa omogućuje izravan siguran upis profila. Zatim u Firestore Data → users → vaš UID promijenite dva string polja:

```text
role = administrator
status = approved
```

Potvrda e-pošte i custom claims nisu potrebni. Novi student ostaje pending sve dok administrator ne odobri pristup i dodijeli kolegije. Uloga/status postojećeg administratora mijenjaju se samo u Firebase konzoli. Dodjelu kolegija studentima radite kroz aplikaciju kako bi se osvježio popis članova kolegija.

## Google Disk

Materijale i radove prenesite ručno u Disk te unesite poveznice u aplikaciju. Dijeljenje i dostupnost datoteke uređuju se u Disku. Firestore pravila štite zapis poveznice u LMS-u, a Drive dopuštenja štite samu datoteku. Povlačenje pristupa kolegiju ne mijenja prethodno dodijeljeno dijeljenje na Disku.

## Plan i stari resursi

Koristite Spark. Kod ne aktivira naplative usluge i ne mijenja billing plan projekta. Ako su ranije već objavljene Functions ili stvoreni Storage resursi, uklanjanje lokalnih datoteka ih ne briše na Google Cloud računu; provjerite postojeće resurse u konzoli. Ovom migracijom nisu brisani udaljeni podaci.

Spark ima kvote; nije neograničena baza. Plan i potrošnju provjerite u Firebase Console. Službeno: https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
