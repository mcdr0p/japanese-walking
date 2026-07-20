# Japanese Walking PWA — versiunea finală

## Ce conține aplicația
- sesiune totală de 30 de minute;
- 5 runde;
- 3 minute mers lent + 3 minute mers rapid;
- indicații vocale în limba română;
- semnale sonore la schimbarea intervalului;
- vibrații când sunt acceptate de browser;
- funcționare offline după prima încărcare;
- pictogramă verde-roșu pentru ecranul principal;
- interfață adaptată pentru iPhone.

## Fișierele care trebuie încărcate pe GitHub
În repository trebuie să apară direct:
- index.html
- app.js
- styles.css
- sw.js
- manifest.webmanifest
- icon-192.png
- icon-512.png
- icon-1024.png

Nu încărca doar arhiva ZIP.

## Publicare pe GitHub Pages direct de pe iPhone

### 1. Creează cont GitHub
Deschide Safari și intră pe github.com.
Creează un cont gratuit sau autentifică-te.

### 2. Creează repository-ul
1. Apasă semnul +.
2. Alege New repository.
3. Nume recomandat: japanese-walking.
4. Selectează Public.
5. Bifează Add a README file.
6. Apasă Create repository.

### 3. Încarcă fișierele aplicației
1. Descarcă și dezarhivează JapaneseWalking-PWA-Final.zip în aplicația Fișiere.
2. În repository, apasă Add file.
3. Alege Upload files.
4. Alege toate fișierele din folderul extras.
5. Verifică faptul că index.html este la nivelul principal al repository-ului.
6. Apasă Commit changes.

### 4. Activează GitHub Pages
1. Deschide Settings în repository.
2. Intră la Pages.
3. La Source alege Deploy from a branch.
4. La Branch alege main.
5. La Folder alege / (root).
6. Apasă Save.

### 5. Deschide adresa aplicației
Adresa va fi de forma:
https://NUMELE-TAU.github.io/japanese-walking/

Exemplu:
https://ionpopescu.github.io/japanese-walking/

### 6. Instalează aplicația pe iPhone
1. Deschide adresa în Safari.
2. Apasă Share.
3. Alege Add to Home Screen / Adaugă pe ecranul principal.
4. Apasă Add / Adaugă.
5. Deschide aplicația din pictograma nouă.

## Important pentru actualizări
După ce înlocuiești fișierele în GitHub:
- redeschide site-ul în Safari;
- închide și redeschide aplicația instalată;
- dacă pictograma veche rămâne, șterge aplicația de pe ecranul principal și adaug-o din nou.

## Limitare iPhone
iOS poate suspenda vocea și semnalele sonore când ecranul este blocat. Pentru ghidare continuă, ține ecranul activ în timpul antrenamentului. Timpul se recalculează corect când revii în aplicație.
