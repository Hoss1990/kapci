import { enrich, fromRow } from "@/lib/catalog";

// Date du jour (AAAA-MM-JJ) dans le fuseau de l'appareil.
export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const formatDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

// Mélange (forme interne) -> ligne de `kapci_mixes`. La couleur est copiée au moment de l'enregistrement.
export const mixToRow = ({ client, mixedOn, color, quantityG, extras }) => ({
  client: client.trim(),
  mixed_on: mixedOn,
  color_id: color.id,
  maker: color.maker,
  code: color.code,
  name: color.name ?? "",
  line: color.line ?? null,
  reference_hex: color.referenceHex ? color.referenceHex.toUpperCase() : null,
  recipe: color.recipe,
  quantity_g: quantityG,
  extras: extras.map(({ id, code, grams, brand, note }) => ({ id, code, grams, brand, note })),
});

// Ligne de `kapci_mixes` -> mélange avec sa couleur reconstruite (même forme que le nuancier).
export const mixFromRow = (r) => ({
  id: r.id,
  client: r.client ?? "",
  mixedOn: r.mixed_on,
  quantityG: Number(r.quantity_g),
  extras: Array.isArray(r.extras) ? r.extras : [],
  updatedAt: r.updated_at,
  color: enrich(fromRow({
    id: r.color_id, maker: r.maker, code: r.code, name: r.name, line: r.line,
    years: "", reference_hex: r.reference_hex, recipe: r.recipe,
  })),
});
