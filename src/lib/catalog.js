import { TONERS, NEUTRAL_TONERS } from "@/data/toners";

// Finition déduite des toners de la formule.
export function finishOf(recipe = {}) {
  const codes = Object.keys(recipe);
  if (codes.some((c) => c === "C333" || c === "C444")) return "Mate";
  if (codes.some((c) => /^B9\d\d$/.test(c))) return "Nacrée";
  if (codes.some((c) => /^B1\d\d$/.test(c))) return "Métallisée";
  return "Unie";
}

// Aperçu approximatif par Kubelka-Munk (une constante), à partir des teintes de masse.
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const gam = (c) => { c = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, c)) * 255); };

export function previewHex(recipe = {}) {
  let total = 0;
  const ks = [0, 0, 0];
  for (const [code, pct] of Object.entries(recipe)) {
    const t = TONERS[code];
    if (!t || NEUTRAL_TONERS.has(code)) continue;
    total += pct;
    [1, 3, 5].forEach((p, i) => {
      const R = Math.min(0.92, Math.max(0.03, lin(parseInt(t.hex.slice(p, p + 2), 16))));
      ks[i] += pct * (1 - R) ** 2 / (2 * R);
    });
  }
  if (!total) return "#CCCCCC";
  return "#" + ks.map((k) => {
    k /= total;
    return gam(1 + k - Math.sqrt(k * k + 2 * k)).toString(16).padStart(2, "0");
  }).join("").toUpperCase();
}

// Ligne de la table `kapci_colors` (Supabase) -> forme interne { id, maker, code, name, line, years, referenceHex, recipe }.
export const fromRow = (r) => ({
  id: r.id,
  maker: r.maker,
  code: r.code,
  name: r.name ?? "",
  line: r.line,
  years: r.years ?? "",
  referenceHex: r.reference_hex || undefined,
  recipe: r.recipe || {},
});

// Forme interne -> ligne de la table `kapci_colors`.
export const toRow = (c) => ({
  id: c.id,
  maker: c.maker,
  code: c.code,
  name: c.name,
  line: c.line,
  years: c.years,
  reference_hex: c.referenceHex ? c.referenceHex.toUpperCase() : null,
  recipe: c.recipe,
});

// `hex` reste accepté comme ancien nom de champ, mais désigne toujours une
// référence saisie/importée (jamais le résultat du calcul).
export const enrich = (c) => {
  const recipe = c.recipe || {};
  const calculatedHex = previewHex(recipe);
  const referenceHex = c.referenceHex || c.hex || null;
  return {
    ...c,
    recipe,
    finish: finishOf(recipe),
    referenceHex,
    calculatedHex,
    // Couleur utilisée par les composants d'aperçu existants.
    hex: referenceHex || calculatedHex,
    hexIsApprox: !referenceHex,
  };
};

export const buildCatalog = (colors) => colors.map(enrich);
export const makersOf = (catalog) => [...new Set(catalog.map((c) => c.maker))].sort();
export const FINISHES = ["Unie", "Métallisée", "Nacrée", "Mate"];
