# Dizajn

Zadana tema je Svijetla, neovisno o OS-u. Tople krem površine, prirodni smeđi tonovi i kadulja definirani su u `src/styles/global.css` kao semantički tokeni. Tamna tema koristi topli grafit i maslinasto zelenu. Primarni gumb je potamnjen u odnosu na početnu paletu radi kontrasta; tekstualna sekundarna boja također je prilagođena.

Desktop: bočna navigacija 232 px, sažimanje na 78 px, mirna gornja traka, sadržaj maksimalno 1400 px. Mobilno: 5 primarnih stavki pri dnu, dodatna navigacija u Radix dijalogu i sigurna zona uređaja. Složeni zadaci imaju zasebne stranice.

Tipografija koristi lokalni sistemski sans-serif s Inter/Geist fallback imenima; ne preuzima fontove trećih strana. Numerički podaci koriste monospace stack. Primarni naslovi su umjereni, površine imaju minimalne rubove, bez hladnih plavih akcenata.

Kontrole imaju vidljiv fokus, povezane labele, najmanje 44 px dodirne površine, semantičke statuse i greške. Sortiranje je dostupno pointerom, tipkovnicom i zasebnim gore/dolje gumbima. Dijalozi imaju focus trap i Escape. Reduced-motion media query uklanja pokrete. 3D scena renderira se na zahtjev i nije potrebna za autentifikaciju.

WCAG AA je cilj, ne certifikat: ručni test čitačem zaslona i puna institucionalna accessibility provjera ostaju prije produkcijske uporabe.
