#!/usr/bin/env node
// Scraper des formules Kapci Mix (https://kapcimix.com/FormulaSearch).
//
//   node --import ./scripts/register-alias.mjs scripts/scrape-kapci.mjs [options]
//
// Modes
//   (défaut)       ouvre Chrome, tu te connectes + tu lances ta recherche, puis le script
//                  ouvre chaque ligne de résultat, lit la formule et la contrôle.
//   --discover     ne scrape rien : enregistre le HTML / texte / captures + les appels réseau
//                  (utile pour affiner les sélecteurs ou passer à un scraper 100 % HTTP).
//   --from-raw F   saute le navigateur : retraite un fichier raw.txt déjà produit.
//
// Options
//   --out DIR              dossier de sortie (défaut : scraper-out)
//   --write                fusionne les formules valides dans src/data/colors.js et recipes.js
//   --max N                nombre max de formules (défaut : illimité)
//   --pages N              nombre max de pages de résultats (défaut : 1000)
//   --delay MS             pause entre deux formules (défaut : 600)
//   --dblclick             double-clic au lieu d'un clic pour ouvrir une formule
//   --row-selector SEL     lignes de résultats
//   --dialog-selector SEL  fenêtre qui affiche la formule
//   --next-selector SEL    bouton « page suivante »
//   --no-resume            ignore la progression sauvegardée

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { parsePaste, checkDraft, assignIds, colorsFile, recipesFile } from "../src/lib/importer.js";
import { COLORS } from "../src/data/colors.js";
import { RECIPES } from "../src/data/recipes.js";

// ---------- Options ----------
const argv = process.argv.slice(2);
const has = (n) => argv.includes(`--${n}`);
const opt = (n, d) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d;
};

const CFG = {
  url: "https://kapcimix.com/FormulaSearch",
  out: opt("out", "scraper-out"),
  max: Number(opt("max", Infinity)),
  pages: Number(opt("pages", 1000)),
  delay: Number(opt("delay", 600)),
  rowSel: opt("row-selector", 'tbody tr, [role="row"]'),
  dialogSel: opt(
    "dialog-selector",
    '[role="dialog"], dialog, .modal, .MuiDialog-root, .ant-modal, .p-dialog, .k-window, [class*="modal" i], [class*="dialog" i], [class*="popup" i]',
  ),
  nextSel: opt(
    "next-selector",
    'button[aria-label*="next" i], [aria-label*="suivant" i], [title*="next" i], button:has-text("Next"), button:has-text("›"), button:has-text(">")',
  ),
};

const TONER_LINE = /^[BC]\d{3,4}[A-Z]?$/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (ms) => ms + Math.random() * ms * 0.4;
const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });

// ---------- Extraction DOM (tables <table> ET grilles role="row") ----------
// Exécutée dans la page : renvoie une ligne de texte par rangée, cellules séparées par \t.
const EXTRACT = (root) => {
  const clean = (s) => (s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  const out = [];
  for (const r of root.querySelectorAll("tr, [role='row']")) {
    if (r.parentElement && r.parentElement.closest("tr, [role='row']")) continue;
    const cells = [...r.querySelectorAll("td, th, [role='gridcell'], [role='cell'], [role='columnheader']")];
    if (!cells.length) continue;
    out.push(cells.map((c) => clean(c.innerText ?? c.textContent)).join("\t"));
  }
  return out;
};

// Texte d'une seule rangée (même format que EXTRACT), évalué dans la page.
const ROW_TEXT = (r) => [...r.querySelectorAll("td, th, [role='gridcell'], [role='cell']")]
  .map((c) => (c.innerText ?? c.textContent ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim()).join("\t");

const tonerLines = (lines) =>
  lines.filter((l) => /^toner\b/i.test(l.trim()) || TONER_LINE.test((l.split("\t")[0] || "").trim()));

const looksLikeResultRow = (line) => {
  const cells = line.split("\t").map((c) => c.trim()).filter(Boolean);
  return cells.length >= 3 && !/^manufacturer\b/i.test(cells[0]) && !/^toner\b/i.test(cells[0]) && !TONER_LINE.test(cells[0]);
};

// ---------- Traitement : texte brut -> formules contrôlées -> fichiers ----------
function processChunks(chunks) {
  const existing = COLORS.map((c) => ({ ...c, recipe: RECIPES[c.id] }));
  const accepted = [];
  const report = [];

  chunks.forEach((text, i) => {
    const drafts = parsePaste(text);
    if (drafts.length !== 1) report.push(`#${i + 1} : ${drafts.length} formule(s) détectée(s) au lieu de 1 — à vérifier à la main`);
    for (const d of drafts) {
      const check = checkDraft(d, existing);
      const label = `${d.maker} ${d.code} ${d.name} (${d.line || "?"})`;
      check.errors.forEach((e) => report.push(`ERREUR   ${label} : ${e}`));
      check.warnings.forEach((w) => report.push(`ATTENTION ${label} : ${w}`));
      if (check.ok && !check.duplicateOf) {
        accepted.push({ ...d, check });
        existing.push({ maker: d.maker, code: d.code, line: d.line, id: "(nouveau)", recipe: check.recipe });
      }
    }
  });
  return { accepted, report };
}

function writeOutputs(chunks) {
  ensureDir(CFG.out);
  const { accepted, report } = processChunks(chunks);
  const withIds = assignIds(accepted, COLORS.map((c) => c.id));

  fs.writeFileSync(path.join(CFG.out, "formulas.json"), JSON.stringify(
    withIds.map(({ check, ...d }) => ({ ...d, recipe: check.recipe, total: check.total })), null, 2));
  fs.writeFileSync(path.join(CFG.out, "report.txt"), report.join("\n") + "\n");

  console.log(`\n${chunks.length} bloc(s) lus → ${withIds.length} nouvelle(s) formule(s) valide(s), ${report.length} remarque(s).`);
  console.log(`Détails : ${path.join(CFG.out, "formulas.json")} et ${path.join(CFG.out, "report.txt")}`);

  if (has("write") && withIds.length) {
    const dataDir = path.resolve("src", "data");
    for (const f of ["colors.js", "recipes.js"]) fs.copyFileSync(path.join(dataDir, f), path.join(dataDir, `${f}.bak`));
    const colors = [...COLORS, ...withIds.map(({ id, maker, code, name, line, years, hex }) => ({ id, maker, code, name, line, years, hex }))];
    const entries = [...Object.entries(RECIPES), ...withIds.map((d) => [d.id, d.check.recipe])];
    fs.writeFileSync(path.join(dataDir, "colors.js"), colorsFile(colors), "utf8");
    fs.writeFileSync(path.join(dataDir, "recipes.js"), recipesFile(entries), "utf8");
    console.log(`src/data/colors.js et recipes.js mis à jour (+${withIds.length}, sauvegardes .bak créées).`);
  } else if (withIds.length) {
    console.log("Relance avec --write pour les ajouter à src/data/, ou colle raw.txt dans la page /import.");
  }
}

// ---------- Mode --from-raw ----------
function loadRawFile(file) {
  return fs.readFileSync(file, "utf8").split(/^# ---\s*$/m).map((s) => s.trim()).filter(Boolean);
}

// ---------- Navigateur ----------
async function loadPlaywright() {
  try { return await import("playwright"); }
  catch {
    console.error("Playwright est absent. Installe-le :\n  npm i -D playwright\n  npx playwright install chromium");
    process.exit(1);
  }
}

async function openBrowser() {
  const { chromium } = await loadPlaywright();
  ensureDir(CFG.out);
  // Profil persistant : tu te connectes une seule fois.
  const ctx = await chromium.launchPersistentContext(path.join(CFG.out, ".profile"), {
    headless: false, viewport: { width: 1400, height: 900 },
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());

  // Capture des réponses JSON : sert à repérer l'API interne du site.
  const netDir = path.join(CFG.out, "network");
  ensureDir(netDir);
  let n = 0;
  page.on("response", async (res) => {
    try {
      const type = res.headers()["content-type"] || "";
      if (!/json|text\/plain/i.test(type) || !["fetch", "xhr"].includes(res.request().resourceType())) return;
      const body = await res.text();
      const hit = /\b[BC]\d{3,4}[A-Z]?\b/.test(body);
      fs.appendFileSync(path.join(CFG.out, "network-urls.txt"),
        `${res.request().method()} ${res.status()} ${res.url()}${hit ? "  <-- contient des codes toner" : ""}\n`);
      if (hit && n < 500) fs.writeFileSync(path.join(netDir, `${String(++n).padStart(3, "0")}.json`),
        JSON.stringify({ url: res.url(), method: res.request().method(), postData: res.request().postData(), body }, null, 2));
    } catch { /* réponse non lisible : on ignore */ }
  });

  await page.goto(CFG.url, { waitUntil: "domcontentloaded" });
  return { ctx, page };
}

const ask = async (q) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = await rl.question(q);
  rl.close();
  return a;
};

async function discover() {
  const { ctx, page } = await openBrowser();
  const dir = path.join(CFG.out, "discover");
  ensureDir(dir);
  let i = 0;
  console.log("Mode découverte : connecte-toi, fais une recherche, ouvre une formule…");
  for (;;) {
    const a = await ask("Entrée = enregistrer l'état de la page, q = quitter : ");
    if (a.trim().toLowerCase() === "q") break;
    const id = String(++i).padStart(2, "0");
    fs.writeFileSync(path.join(dir, `${id}.html`), await page.content());
    fs.writeFileSync(path.join(dir, `${id}.txt`), (await page.locator("body").evaluate(EXTRACT)).join("\n"));
    await page.screenshot({ path: path.join(dir, `${id}.png`), fullPage: true });
    console.log(`  → ${dir}/${id}.html / .txt / .png`);
  }
  await ctx.close();
  console.log(`Appels réseau repérés : ${path.join(CFG.out, "network-urls.txt")}`);
}

async function closeDialog(page, dialog) {
  await page.keyboard.press("Escape").catch(() => {});
  if (await dialog.waitFor({ state: "hidden", timeout: 1500 }).then(() => true).catch(() => false)) return;
  const btn = dialog.locator('button[aria-label*="close" i], button[aria-label*="fermer" i], button:has-text("×"), button:has-text("Close"), button:has-text("Fermer")').first();
  await btn.click({ timeout: 1000 }).catch(() => {});
}

async function scrape() {
  const { ctx, page } = await openBrowser();
  console.log(`\n1. Connecte-toi à Kapci Mix si besoin.\n2. Lance ta recherche (constructeur, gamme, année…) jusqu'à voir la liste de résultats.`);
  await ask("3. Appuie sur Entrée ici pour démarrer le scraping… ");

  const rawFile = path.join(CFG.out, "raw.jsonl");
  const done = new Map();
  if (!has("no-resume") && fs.existsSync(rawFile)) {
    for (const l of fs.readFileSync(rawFile, "utf8").split("\n").filter(Boolean)) { const o = JSON.parse(l); done.set(o.key, o.text); }
    console.log(`Reprise : ${done.size} formule(s) déjà lues.`);
  }
  const seen = new Set(done.keys());
  let count = 0, emptyPages = 0, pageNo = 1;

  const dumpDir = path.join(CFG.out, "debug");
  const rows = () => page.locator(CFG.rowSel);

  pages: while (pageNo <= CFG.pages) {
    let progressed = false;
    for (let idle = 0; idle < 3; ) {
      const total = await rows().count();
      let handledNow = 0;
      for (let i = 0; i < total; i++) {
        if (count >= CFG.max) break pages;
        const row = rows().nth(i);
        const line = (await row.evaluate(ROW_TEXT).catch(() => null));
        if (!line || !looksLikeResultRow(line) || seen.has(line)) continue;
        seen.add(line);
        handledNow++;

        await row.scrollIntoViewIfNeeded().catch(() => {});
        await (has("dblclick") ? row.dblclick() : row.click()).catch(() => {});
        const dialog = page.locator(`:is(${CFG.dialogSel}):visible`).last();
        const opened = await dialog.waitFor({ state: "visible", timeout: 4000 }).then(() => true).catch(() => false);
        const scope = opened ? dialog : page.locator("body");
        const toners = tonerLines(await scope.evaluate(EXTRACT));

        if (!toners.length) {
          ensureDir(dumpDir);
          const f = path.join(dumpDir, `sans-toner-${Date.now()}`);
          fs.writeFileSync(`${f}.html`, await page.content());
          await page.screenshot({ path: `${f}.png` });
          console.warn(`  ! aucune ligne de toner pour : ${line.replace(/\t/g, " | ")} (voir ${f}.*)`);
        } else {
          const text = [line, ...toners].join("\n");
          done.set(line, text);
          fs.appendFileSync(rawFile, JSON.stringify({ key: line, text }) + "\n");
          count++;
          console.log(`  ${String(count).padStart(4)}  ${line.split("\t").slice(0, 3).join(" ")}  (${toners.filter((t) => TONER_LINE.test(t.split("\t")[0])).length} toners)`);
        }
        if (opened) await closeDialog(page, dialog);
        await sleep(jitter(CFG.delay));
      }
      // Grille virtualisée / défilement infini : on descend et on regarde si de nouvelles lignes apparaissent.
      await rows().last().scrollIntoViewIfNeeded().catch(() => {});
      await sleep(500);
      if (handledNow) { progressed = true; idle = 0; } else idle++;
    }

    emptyPages = progressed ? 0 : emptyPages + 1;
    if (emptyPages >= 2) break;
    const next = page.locator(CFG.nextSel).last();
    if (!(await next.isVisible().catch(() => false)) || !(await next.isEnabled().catch(() => false))) break;
    await next.click().catch(() => {});
    pageNo++;
    console.log(`→ page ${pageNo}`);
    await sleep(1200);
  }

  await ctx.close();
  const chunks = [...done.values()];
  fs.writeFileSync(path.join(CFG.out, "raw.txt"), chunks.join("\n# ---\n") + "\n");
  writeOutputs(chunks);
}

// ---------- Main ----------
const rawIn = opt("from-raw");
if (rawIn) writeOutputs(loadRawFile(rawIn));
else if (has("discover")) await discover();
else await scrape();
