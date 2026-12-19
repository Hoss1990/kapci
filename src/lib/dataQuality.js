import { TONERS } from "@/data/toners";

const clean = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : v);
const HEX = /^#?[0-9a-f]{6}$/i;

// Formule : ne garde que des pourcentages numériques > 0, avec des codes de teinte normalisés (ex. « c 010 » -> « C010 »).
export function cleanRecipe(recipe) {
  const out = {};
  if (!recipe || typeof recipe !== "object") return out;
  for (const [rawCode, rawPct] of Object.entries(recipe)) {
    const code = String(rawCode).toUpperCase().replace(/\s/g, "");
    const pct = typeof rawPct === "string" ? parseFloat(rawPct.replace(",", ".")) : Number(rawPct);
    if (code && Number.isFinite(pct) && pct > 0) out[code] = (out[code] ?? 0) + pct;
  }
  return out;
}

// Nettoie une teinte (forme interne) : espaces, casse du constructeur, couleur de référence, formule.
// Renvoie null si la teinte est inutilisable (sans id, constructeur ou code).
export function cleanColor(c) {
  if (!c || !c.id || !clean(c.maker) || !clean(c.code)) return null;
  const ref = clean(c.referenceHex);
  return {
    ...c,
    id: clean(c.id),
    maker: clean(c.maker).toUpperCase(),
    code: clean(c.code),
    name: clean(c.name) ?? "",
    years: clean(c.years) ?? "",
    referenceHex: ref && HEX.test(ref) ? `#${ref.replace("#", "").toUpperCase()}` : undefined,
    recipe: cleanRecipe(c.recipe),
  };
}

// Contrôles de cohérence (n'empêchent jamais l'affichage) : formule vide, toner inconnu, total ≠ 100 %.
export function auditColor(c) {
  const warnings = [];
  const entries = Object.entries(c.recipe || {});
  if (!entries.length) warnings.push("Formule vide");
  const unknown = entries.map(([code]) => code).filter((code) => !TONERS[code]);
  if (unknown.length) warnings.push(`Toner inconnu : ${unknown.join(", ")}`);
  const total = entries.reduce((s, [, pct]) => s + pct, 0);
  if (entries.length && Math.abs(total - 100) > 0.5) warnings.push(`Total de la formule : ${total.toFixed(2)} % (attendu 100 %)`);
  return warnings;
}

// Tri naturel : constructeur puis code (« 36 » avant « 100 », sans tenir compte de la casse).
const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
export const compareColors = (a, b) => collator.compare(a.maker, b.maker) || collator.compare(a.code, b.code) || collator.compare(a.name || "", b.name || "");

// Pipeline complet : nettoyage, suppression des doublons d'id (la dernière version gagne), audit, tri.
export function prepareColors(list) {
  const byId = new Map();
  for (const raw of list ?? []) {
    const c = cleanColor(raw);
    if (c) byId.set(c.id, c);
  }
  return [...byId.values()]
    .map((c) => ({ ...c, warnings: auditColor(c) }))
    .sort(compareColors);
}
