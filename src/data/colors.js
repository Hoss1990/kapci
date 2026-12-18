// Nuancier : formules réelles importées depuis kapcimix.com (page /import).
// Format d'une entrée :
//   { id, maker, code, name, line, years, referenceHex? }
//   - id    : clé unique, reprise dans recipes.js
//   - line  : "670" (Kapcibase 670) ou "660" (Kapcicryl 660)
//   - referenceHex : facultatif ; référence constructeur/manuel, séparée du calcul
//   - sans référence, l’aperçu calculé est fourni par catalog.js
export const COLORS = [
  { id: "volkswagen-lb9a-y-l-660", maker: "VOLKSWAGEN", code: "LB9A (Y.L)", name: "CANDYWEISS", line: "660", years: "1993 - 2010" },
  { id: "bmw-036-660", maker: "BMW", code: "036", name: "RIVIERA", line: "660", years: "1970 - 1974" },
];
