# 📡 Găsitor Sateliți — Antenă Parabolică (Android)

Aplicație web progresivă (PWA) care te ajută să instalezi o antenă
parabolică: calculează **azimutul**, **elevația** și **rotația LNB**
pentru orice satelit geostaționar, folosind GPS-ul, busola și camera
telefonului. Se instalează pe ecranul de start ca o aplicație nativă.

## Ce face
- Alege satelitul (Hotbird 13°E, Astra 19.2°E, Eutelsat 16°E etc. sau unul personalizat).
- Citește locația ta (GPS) sau o introduci manual (lat/lon).
- Afișează azimut, elevație și rotația LNB.
- **Busolă digitală**: rotește telefonul până când ◆ ajunge deasupra săgeții ↑.
- **Mod Cameră (AR)**: vezi pe cer, prin cameră, unde trebuie îndreptată antena.

## Cum o folosești pe telefon (important)
Busola, înclinarea și camera funcționează pe Android **doar dacă pagina
este deschisă prin HTTPS** (sau `localhost`). Pentru asta trebuie găzduită
online (GitHub Pages, Netlify etc.) sau printr-un tunel HTTPS.

### Pas 1 — Găzduiește fișierele (necesită HTTPS pentru senzori)
**Varianta A — GitHub Pages (gratuit):**
1. Creează un repo nou și încarcă conținutul folderului `sat-finder`.
2. Settings → Pages → sursa `main` / `root`.
3. Deschide `https://<user>.github.io/<repo>` pe telefon.

**Varianta B — Netlify Drop:** aruncă folderul pe https://app.netlify.com/drop .

**Varianta C — test rapid pe telefon (tunel HTTPS):**
```
ngrok http 8000      # apoi deschizi linkul https afișat pe telefon
```

### Pas 2 — Instalează pe ecranul de start
În Chrome Android: meniu (⋮) → **„Adaugă la ecranul de start”** → confirmă.
Aplicația va apărea ca o iconiță și se deschide full-screen, offline.

### Permisiuni de acordat când ți le cere:
- 📍 Locație (pentru GPS) — poți și să o introduci manual.
- 🧭 Senzori (busolă/înclinare).
- 📷 Cameră (doar pentru modul AR).

## Fișiere
- `index.html` — interfața
- `style.css` — stilul
- `app.js` — logica (calcule + senzori + AR)
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `icon.svg` — PWA/instalare

## Note
- Valorile LNB (skew) sunt orientative; micșorează/majorează ușor la reglaj.
- Pentru precizie maximă, calculează azimutul și cu o busolă fizică.
- Funcționează și pe iOS (Safari), dar modul AR necesită permisiunea busolei.
