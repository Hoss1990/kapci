import { CATALOG } from "@/lib/catalog";
import { TONERS, PAINT_LINES } from "@/data/toners";

export const normalizeCode = (input) => input.toUpperCase().replace(/\s/g, "");

export const parseAmount = (qty) => parseFloat(qty.replace(",", "."));

export const toGrams = (amount, unit) => (unit === "kg" ? amount * 1000 : amount);

// Un même code (ex. LB9A) peut avoir plusieurs formules : constructeurs, gammes, variantes.
export const findColors = (code) => {
  const n = normalizeCode(code);
  return n ? CATALOG.filter((c) => normalizeCode(c.code) === n) : [];
};

// Lignes de la formule (teinte Kapci, grammes, cumul à la balance), dans l'ordre de pesée Kapci.
export function computeFormula(color, totalG) {
  const recipe = color.recipe;
  if (!recipe || !(totalG > 0)) return null;

  let cumul = 0;
  const rows = Object.entries(recipe).map(([code, pct]) => {
    const grams = (totalG * pct) / 100;
    cumul += grams;
    return { code, name: TONERS[code]?.name ?? code, hex: TONERS[code]?.hex ?? null, grams, cumul };
  });

  return { line: PAINT_LINES[color.line], rows };
}
