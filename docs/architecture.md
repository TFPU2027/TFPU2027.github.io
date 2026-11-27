# Arhitektura

Frontend je statički React/Vite/TypeScript SPA s HashRouterom. GitHub Pages poslužuje samo `dist`; izvorni HTML, seedovi i studentski podaci nisu javni build resursi. Firebase Auth uspostavlja identitet, Firestore pohranjuje stanje, Storage čuva privatne priloge, a Cloud Functions izvode privilegirane mutacije.

AuthProvider sluša identitet i vlastiti profil; status profila provjerava se ponovno u pravilima i svakoj funkciji. AccountGate zaustavlja navigaciju prije učitavanja kolegija. ThemeProvider primjenjuje lokalnu preferenciju prije početnog rendera i sinkronizira je s profilom. TanStack Query čuva samo memorijski cache i čisti ga pri promjeni identiteta/odjavi. Firestore koristi zadani memorijski cache, bez uključene diskovne baze.

CourseProvider odabire dostupni kolegij. `listContent` provjerava pristup na poslužitelju te filtrira nacrte, planirane objave i istekle objave prije vraćanja studentu. Time vrijeme uređaja ne određuje pravo čitanja. Za početni kolegij dohvaća se do 500 sadržajnih zapisa. Globalne korisničke liste i evidencije imaju stranice od 50 zapisa; uvoz je ograničen na 200 redaka. Veliki kolegiji trebaju daljnju paginaciju sadržaja i privatnih evidencija.

Zod ugovori su u `functions/src/domain.ts`; frontend ih uvozi kao čisti modul bez Admin SDK-a. Poslužiteljski ulazi su strict objekti. React renderira običan tekst, bez `dangerouslySetInnerHTML`. Vanjski URL-ovi moraju biti HTTPS.

3D preglednik koristi R3F/Three/Drei. Renderiranje je na zahtjev, s ograničenim pixel ratio; dekoracija se ne vrti kontinuirano. Lokalni modeli ne idu na mrežu. Loader odbija vanjske GLTF resurse. Ograničenje datoteke je 50 MB, ali složeni modeli i dalje mogu trošiti znatnu memoriju.

Motion i dodatni alati instalirani su za daljnji razvoj; dekorativne animacije i administrativni grafikoni nisu dodani bez potrebe. API mutacije nikad ne prikazuju uspjeh prije serverske potvrde.

