# Sigurnost i privatnost

Pravila su deny-by-default. Novi profil izrađuje callable `createProfile` kao student/pending, bez prihvaćanja role/status iz klijenta. E-pošta se uzima iz Firebase Autha. Ne postoji prvi-korisnik-admin ni PIN prijava.

Privilegirane uloge zahtijevaju **i** aktualni Firestore profil **i** podudarni Auth custom claim. Account status i pripadnost kolegiju provjeravaju se iz baze pri svakom pristupu; stari token ne može poništiti suspenziju ili opoziv upisa. Klijentski UI nije sigurnosna granica. Bootstrap i sve privilegirane funkcije koriste Admin SDK u pouzdanom okruženju.

`manageUser` u transakciji održava broj aktivnih administratora, sprečava gubitak posljednjeg i stvara audit zapis. Nakon promjene uloge korisnik treba osvježiti token. Ako sinkronizacija custom claima nakon transakcije zakaže, operaciju ponovite: provjere baze ostaju restriktivne.

Student ne može pisati sadržaj, ocjene, status, role, upis ni audit. Asistent uređuje samo dodijeljene kolegije. Predaje se zapisuju putem funkcije uz serversku provjeru roka, vrste zadatka, vlasnika, putanja, ekstenzija i veličine. Storage koristi privatne putanje bez trajnih download URL-ova. Preuzimanje je autentificirani `getBlob`; za produkciju podesite CORS na konkretnu frontend domenu.

**Preostale mjere prije institucionalnog produkcijskog rada:**

- Uključite Firebase App Check s reCAPTCHA Enterprise i nakon validacije klijenata postavite functions parametar `ENFORCE_APP_CHECK=true`; uključite enforcement za Firestore/Storage u konzoli.
- Ograničite API key prema potrebnim Firebase API-jima; zadržite Auth authorized domains točne. Javni Firebase API key nije administratorska tajna.
- Dogovorite retenciju studentskih radova, brisanje računa, pravo pristupa/ispravka podataka, administratorove procedure i EU lokacije s ustanovom. Nije dana tvrdnja o formalnoj GDPR usklađenosti.
- Postavite budžete/alarme i pratite kvote. Funkcije imaju maxInstances, ali posebni per-user rate limiter i antivirusna analiza priloga nisu implementirani.
- Sadržaj datoteke nije dokazan samo MIME tipom/ekstenzijom. Nepouzdane priloge otvarajte u odgovarajuće izoliranom programu.
- Uvedite periodično čišćenje nepovezanih privatnih objekata (otkazani upload i zamijenjene predaje). Ne brišite datoteke koje su još navedene u submission dokumentima.
- Prije korištenja stvarnih podataka testirajte CORS, Auth email predloške, oporavak računa, App Check i stvarna Storage dopuštenja.

Nema analitike ni praćenja trećih strana po zadanim postavkama. App Check po uključivanju dodaje Google reCAPTCHA obradu. PWA cache sadrži samo aplikacijski kod i statičke resurse. Osjetljive Firestore/API odgovore ne sprema u Cache API ili localStorage. localStorage čuva samo temu.

Službeni izvori: [Firebase callable funkcije](https://firebase.google.com/docs/functions/callable), [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/rules-conditions), [Storage Rules](https://firebase.google.com/docs/reference/security/storage).
