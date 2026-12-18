# Kapci – Nuancier de peintures automobiles

    npm install
    npm run dev

Ouvrir http://localhost:3000.

## Architecture

    src/
      app/                 layout, page, styles globaux
      components/
        layout/Header.jsx
        catalog/           Catalog, ColorDetail, ColorChip
        mixer/             Mixer, FormulaTable
      data/
        colors.js          nuancier (données simulées), champ `line` = gamme utilisée
        toners.js          teintes réelles Kapcibase 670 (Bxxx) et Kapcicryl 660 (Cxxx)
        recipes.js         formules simulées exprimées avec les codes de toners
      lib/                 logique pure : mixer.js (calcul), paint.js (aperçu), format.js

Alias d'import : `@/` pointe sur `src/` (voir `jsconfig.json`).

## Formules

Chaque teinte du nuancier utilise une gamme : Kapcicryl 660 pour les unies et mates,
Kapcibase 670 pour les métallisées et nacrées. Les codes de toners sont réels, les
pourcentages sont simulés : à remplacer par les formules officielles Kapci.
# kapci
