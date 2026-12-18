import { TONERS, PAINT_LINES } from "@/data/toners";

// ---------- Lecture du texte copié depuis kapcimix.com ----------

const TONER_CODE = /^[BC]\d{3,4}[A-Z]?$/i;
const YEARS = /^(\d{4}\s*-\s*\d{4}|\d{4}\s*-?|-)$/;
const LINE_NAME = /kapci\s*(base|cryl)\s*(6[67]0)/i;

// « 490.8 », « 490,8 », « 1,234.5 » -> nombre
export function toNumber(s) {
  if (s == null) return NaN;
  let t = String(s).trim().replace(/\s/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
  else t = t.replace(",", ".");
  return /^\d*\.?\d+$/.test(t) ? parseFloat(t) : NaN;
}

const cellsOf = (line) => line.split("\t").map((c) => c.trim());

function parseTonerRow(line) {
  if (line.includes("\t")) {
    const cells = cellsOf(line).filter((c, i) => i < 2 || c !== "");
    if (!TONER_CODE.test(cells[0] || "")) return null;
    const weight = toNumber(cells[2]);
    if (!Number.isFinite(weight)) return null;
    return { code: cells[0].toUpperCase(), name: cells[1] || "", weight, accum: toNumber(cells[3]) };
  }
  const m = line.trim().match(/^([BC]\d{3,4}[A-Z]?)\s+(.*?)\s+(\d[\d.,]*)(?:\s+(\d[\d.,]*))?\s*$/i);
  if (!m) return null;
  const weight = toNumber(m[3]);
  if (!Number.isFinite(weight)) return null;
  return { code: m[1].toUpperCase(), name: m[2], weight, accum: toNumber(m[4]) };
}

// Ligne d'infos : « AUDI  LB9A  CORTINAWEISS  2014 - 2018 » (fenêtre Formula)
// ou ligne de résultats : « AUDI  LB9A  CORTINAWEISS  Kapcibase 670  2014 - 2018  2022-09-07 … »
function parseInfoRow(line) {
  if (/^manufacturer\b/i.test(line.trim())) return null;
  if (line.includes("\t")) {
    const cells = cellsOf(line).filter(Boolean);
    const y = cells.findIndex((c, i) => i >= 3 && YEARS.test(c));
    if (y < 0) return null;
    const lineCell = cells.find((c) => LINE_NAME.test(c));
    return {
      maker: cells[0], code: cells[1], name: cells[2], years: cells[y],
      line: lineCell ? lineCell.match(LINE_NAME)[2] : null, loose: false,
    };
  }
  const m = line.trim().match(/^(\S+)\s+(\S+)\s+(.+?)\s+(?:(kapci\s*(?:base|cryl)\s*6[67]0)\s+)?(\d{4}\s*-\s*\d{4})(?:\s|$)/i);
  if (!m) return null;
  return {
    maker: m[1], code: m[2], name: m[3], years: m[5],
    line: m[4] ? m[4].match(LINE_NAME)[2] : null, loose: true,
  };
}

// Certains collages mettent chaque cellule sur sa propre ligne :
//   « C010<TAB>White<TAB> » / « 1291.7 » / « 1291.7<TAB> »
// On recolle ces lignes en « C010<TAB>White<TAB>1291.7<TAB>1291.7 ».
const NUM_ONLY = /^\d[\d.,]*$/;
function joinSplitRows(rawLines) {
  const lines = rawLines.map((l) => l.replace(/\u00a0/g, " ")).filter((l) => l.trim());
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (TONER_CODE.test(cellsOf(line)[0] || "") && !parseTonerRow(line)) {
      const cells = cellsOf(line).filter(Boolean);
      const nums = [];
      let j = i + 1;
      while (j < lines.length && nums.length < 2 && NUM_ONLY.test(lines[j].trim())) nums.push(lines[j++].trim());
      if (nums.length) {
        out.push([cells[0], cells[1] || "", ...nums].join("\t"));
        i = j - 1;
        continue;
      }
    }
    out.push(line);
  }
  return out;
}

// Découpe le texte en formules : chaque formule = un tableau de toners + une ligne d'infos (ordre libre).
export function parsePaste(text) {
  const blocks = [];
  let cur = null;
  // infoAfter : la ligne d'infos est venue après des toners, donc le prochain toner ouvre une nouvelle formule.
  const fresh = () => ({ info: null, parts: [], infoAfter: false });
  const push = () => { if (cur && (cur.parts.length || cur.info)) blocks.push(cur); cur = fresh(); };
  cur = fresh();

  for (const line of joinSplitRows(text.split(/\r?\n/))) {
    if (/^\s*toner\b/i.test(line)) { if (cur.parts.length) push(); continue; }

    const toner = parseTonerRow(line);
    if (toner) {
      const prev = cur.parts[cur.parts.length - 1];
      const accumRestarts = prev && Number.isFinite(prev.accum) && Number.isFinite(toner.accum) && toner.accum < prev.accum;
      if ((cur.info && cur.infoAfter) || accumRestarts) push();
      cur.parts.push(toner);
      continue;
    }
    const info = parseInfoRow(line);
    if (info) {
      if (cur.info) push();
      cur.info = info;
      cur.infoAfter = cur.parts.length > 0;
    }
  }
  push();
  return blocks.map(toDraft);
}

// ---------- Brouillon de formule (modifiable dans la page d'import) ----------

let seq = 0;
function toDraft({ info, parts }) {
  const prefixes = new Set(parts.map((p) => p.code[0]));
  const lineFromToners = prefixes.size === 1 ? (prefixes.has("B") ? "670" : "660") : null;
  return {
    key: `d${Date.now().toString(36)}${seq++}`,
    maker: info?.maker?.toUpperCase() ?? "",
    code: info?.code?.toUpperCase() ?? "",
    name: info?.name ?? "",
    years: (info?.years ?? "").replace(/\s*-\s*/, " - "),
    line: lineFromToners ?? info?.line ?? "",
    referenceHex: "",
    loose: !!info?.loose,
    mixedLines: prefixes.size > 1,
    infoLine: info?.line ?? null,
    parts,
  };
}

const round4 = (n) => Math.round(n * 10000) / 10000;

// Contrôles + pourcentages. `existing` = teintes déjà dans colors.js / recipes.js.
export function checkDraft(d, existing = []) {
  const errors = [];
  const warnings = [];
  const total = d.parts.reduce((s, p) => s + p.weight, 0);

  if (!d.parts.length) errors.push("Aucune ligne de toner trouvée pour cette formule.");
  if (d.mixedLines) errors.push("La formule mélange des toners B (Kapcibase 670) et C (Kapcicryl 660).");
  if (!d.maker.trim()) errors.push("Constructeur manquant.");
  if (!d.code.trim()) errors.push("Code couleur manquant.");
  if (!PAINT_LINES[d.line]) errors.push("Gamme inconnue.");
  if (d.parts.some((p) => !(p.weight > 0))) errors.push("Un poids est nul ou illisible.");

  const dup = new Set();
  for (const p of d.parts) {
    if (dup.has(p.code)) errors.push(`Le toner ${p.code} apparaît deux fois.`);
    dup.add(p.code);
    if (!TONERS[p.code]) warnings.push(`Toner ${p.code} absent de toners.js : vérifiez le code.`);
  }
  if (d.infoLine && d.line && d.infoLine !== d.line) warnings.push(`La ligne d'infos indique la gamme ${d.infoLine}, les toners indiquent ${d.line}.`);

  const last = d.parts[d.parts.length - 1];
  if (last && Number.isFinite(last.accum) && Math.abs(last.accum - total) > 0.15) {
    errors.push(`Somme des poids (${total.toFixed(1)} g) différente du cumul Kapci (${last.accum.toFixed(1)} g) : une ligne manque ou est mal copiée.`);
  }
  const referenceHex = d.referenceHex ?? d.hex ?? "";
  if (referenceHex && !/^#[0-9A-F]{6}$/i.test(referenceHex)) errors.push("HEX de référence invalide (format #RRGGBB).");
  if (d.loose) warnings.push("Infos lues sans tabulations : vérifiez constructeur, code et nom.");

  const recipe = {};
  for (const p of d.parts) recipe[p.code] = total ? round4((p.weight / total) * 100) : 0;
  const pctSum = Object.values(recipe).reduce((s, v) => s + v, 0);

  const same = existing.find((c) =>
    c.maker === d.maker && c.code === d.code && c.line === d.line &&
    JSON.stringify(c.recipe) === JSON.stringify(recipe));
  if (same) warnings.push(`Formule identique déjà présente (${same.id}) : elle ne sera pas ajoutée.`);

  return { errors, warnings, total, recipe, pctSum, duplicateOf: same?.id ?? null, ok: errors.length === 0 };
}

// ---------- Génération de code ----------

const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function assignIds(drafts, takenIds) {
  const taken = new Set(takenIds);
  return drafts.map((d) => {
    const base = slug(`${d.maker}-${d.code}-${d.line}`) || "teinte";
    let id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
    taken.add(id);
    return { ...d, id };
  });
}

const q = JSON.stringify;
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k));

export const colorLine = (c) =>
  `  { id: ${q(c.id)}, maker: ${q(c.maker)}, code: ${q(c.code)}, name: ${q(c.name)}, line: ${q(c.line)}, years: ${q(c.years)}${(c.referenceHex ?? c.hex) ? `, referenceHex: ${q((c.referenceHex ?? c.hex).toUpperCase())}` : ""} },`;

export const recipeLine = (id, recipe) =>
  `  ${q(id)}: { ${Object.entries(recipe).map(([k, v]) => `${key(k)}: ${v}`).join(", ")} },`;

export function colorsFile(colors) {
  return `// Nuancier : formules réelles importées depuis kapcimix.com (page /import).
// Format d'une entrée :
//   { id, maker, code, name, line, years, referenceHex? }
//   - id    : clé unique, reprise dans recipes.js
//   - line  : "670" (Kapcibase 670) ou "660" (Kapcicryl 660)
//   - referenceHex : facultatif ; référence constructeur/manuel, séparée du calcul
//   - sans référence, l’aperçu calculé est fourni par catalog.js
export const COLORS = [
${colors.map(colorLine).join("\n")}
];
`;
}

export function recipesFile(entries) {
  return `// Formules réelles Kapci, en pourcentage du poids total (somme = 100 %).
// Clé = id de la teinte dans colors.js. Générées par la page /import.
export const RECIPES = {
${entries.map(([id, r]) => recipeLine(id, r)).join("\n")}
};
`;
}
