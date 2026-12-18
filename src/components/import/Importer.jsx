"use client";

import { useEffect, useMemo, useState } from "react";
import { COLORS } from "@/data/colors";
import { RECIPES } from "@/data/recipes";
import { TONERS, PAINT_LINES } from "@/data/toners";
import { CATALOG, previewHex, finishOf } from "@/lib/catalog";
import {
  parsePaste, checkDraft, assignIds, colorLine, recipeLine, colorsFile, recipesFile,
} from "@/lib/importer";
import { fmt, sentenceCase } from "@/lib/format";

const STORE = "kapci-import-lot";

const EXAMPLE = `Toner\tToner Name\tWeight\tAccum\tMass Tone
B010\tWhite\t490.8\t490.8\t
B650\tOxide Red\t1.0\t491.8\t
B390\tMixing Black\t2.0\t493.8\t
B230\tOxide YELL.\t6.1\t499.9\t
Manufacturer.\tColor Code.\tColor Name.\tYear.
AUDI\tLB9A\tCORTINAWEISS\t2014 - 2018`;

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Importer() {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState([]);
  const [notice, setNotice] = useState(null);
  const [copied, setCopied] = useState(null);

  // Le lot en cours est gardé dans ce navigateur pour ne rien perdre en cas de rechargement.
  // `loaded` évite d'écraser la sauvegarde par un lot vide avant sa lecture (bug du mode strict de React).
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "[]");
      if (Array.isArray(saved)) setDrafts(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORE, JSON.stringify(drafts)); } catch {}
  }, [drafts, loaded]);

  const add = () => {
    const found = parsePaste(text);
    if (!found.length) {
      setNotice({ type: "error", text: "Aucune formule reconnue. Copiez au moins les lignes de toners (code, nom, poids, cumul)." });
      return;
    }
    setDrafts((d) => [...d, ...found]);
    setText("");
    setNotice({ type: "ok", text: `${found.length} formule${found.length > 1 ? "s" : ""} ajoutée${found.length > 1 ? "s" : ""} au lot.` });
  };

  const update = (k, patch) => setDrafts((ds) => ds.map((d) => (d.key === k ? { ...d, ...patch } : d)));
  const remove = (k) => setDrafts((ds) => ds.filter((d) => d.key !== k));

  // Contrôle de chaque brouillon contre le nuancier et contre les brouillons précédents.
  const checked = useMemo(() => {
    const known = [...CATALOG];
    return drafts.map((d) => {
      const check = checkDraft(d, known);
      if (check.ok && !check.duplicateOf) known.push({ id: `lot #${known.length - CATALOG.length + 1}`, maker: d.maker, code: d.code, line: d.line, recipe: check.recipe });
      return { draft: d, check };
    });
  }, [drafts]);

  const ready = checked.filter(({ check }) => check.ok && !check.duplicateOf);
  const toFix = checked.filter(({ check }) => !check.ok).length;

  const output = useMemo(() => {
    const withIds = assignIds(ready.map(({ draft, check }) => ({
      maker: draft.maker.trim(), code: draft.code.trim(), name: draft.name.trim(),
      line: draft.line, years: draft.years.trim(), referenceHex: draft.referenceHex ?? draft.hex ?? "", recipe: check.recipe,
    })), COLORS.map((c) => c.id));
    return {
      count: withIds.length,
      colors: withIds.map((c) => colorLine(c)).join("\n"),
      recipes: withIds.map((c) => recipeLine(c.id, c.recipe)).join("\n"),
      colorsFull: colorsFile([...COLORS, ...withIds]),
      recipesFull: recipesFile([...Object.entries(RECIPES), ...withIds.map((c) => [c.id, c.recipe])]),
    };
  }, [ready]);

  // Écrit directement colors.js et recipes.js (npm run dev uniquement), puis retire les formules enregistrées du lot.
  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colors: output.colorsFull, recipes: output.recipesFull }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
      const done = new Set(ready.map(({ draft }) => draft.key));
      setDrafts((ds) => ds.filter((d) => !done.has(d.key)));
      setNotice({ type: "ok", text: `${output.count} formule${output.count > 1 ? "s" : ""} enregistrée${output.count > 1 ? "s" : ""} dans le nuancier.` });
    } catch (e) {
      setNotice({ type: "error", text: `Enregistrement impossible : ${e.message}. Utilisez le téléchargement ci-dessous.` });
    } finally {
      setSaving(false);
    }
  };

  const copy = async (what, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setNotice({ type: "error", text: "Copie impossible : sélectionnez le texte et copiez-le à la main." });
    }
  };

  return (
    <div className="importer">
      <section className="panel" aria-labelledby="paste-title">
        <h2 id="paste-title" className="sectionTitle">Coller une ou plusieurs formules</h2>
        <ol className="steps">
          <li>Sur kapcimix.com, ouvrez la formule et sélectionnez le tableau des toners, de « Toner » jusqu’à la dernière ligne. Copiez.</li>
          <li>Copiez aussi la ligne <em>Color Information</em> (constructeur, code, nom, année), ou la ligne de la liste des résultats.</li>
          <li>Collez ici. Vous pouvez coller plusieurs formules à la suite, dans n’importe quel volume : seules les proportions comptent.</li>
        </ol>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"B010\tWhite\t490.8\t490.8\nB650\tOxide Red\t1.0\t491.8\n…\nAUDI\tLB9A\tCORTINAWEISS\t2014 - 2018"}
          spellCheck="false"
          aria-label="Texte copié depuis kapcimix.com"
        />
        <div className="actions">
          <button type="button" className="primaryBtn" onClick={add} disabled={!text.trim()}>Analyser et ajouter au lot</button>
          <button type="button" className="ghostBtn" onClick={() => setText(EXAMPLE)}>Exemple LB9A</button>
        </div>
        {notice && <p className={notice.type === "ok" ? "okMsg" : "errMsg"} role="status">{notice.text}</p>}
      </section>

      {drafts.length > 0 && (
        <section aria-labelledby="lot-title">
          <div className="sectionHead">
            <h2 id="lot-title" className="sectionTitle">Lot en cours</h2>
            <p className="count">{ready.length} prête{ready.length > 1 ? "s" : ""}{toFix ? ` · ${toFix} à corriger` : ""}</p>
          </div>
          <div className="drafts">
            {checked.map(({ draft, check }) => (
              <DraftCard key={draft.key} draft={draft} check={check} onChange={(p) => update(draft.key, p)} onRemove={() => remove(draft.key)} />
            ))}
          </div>
          <button type="button" className="ghostBtn" onClick={() => { if (confirm("Vider tout le lot ?")) setDrafts([]); }}>Vider le lot</button>
        </section>
      )}

      {output.count > 0 && (
        <section className="panel" aria-labelledby="out-title">
          <h2 id="out-title" className="sectionTitle">Code à ajouter</h2>
          <div className="actions">
            <button type="button" className="primaryBtn" onClick={save} disabled={saving}>{saving ? "Enregistrement…" : `Enregistrer ${output.count} formule${output.count > 1 ? "s" : ""} dans le nuancier`}</button>
          </div>
          {notice && <p className={notice.type === "ok" ? "okMsg" : "errMsg"} role="status">{notice.text}</p>}
          <p className="muted">
            Sinon : téléchargez les deux fichiers complets (formules existantes + {output.count} nouvelle{output.count > 1 ? "s" : ""}) et remplacez
            {" "}<code>src/data/colors.js</code> et <code>src/data/recipes.js</code>. Pensez ensuite à vider le lot.
          </p>
          <div className="actions">
            <button type="button" className="primaryBtn" onClick={() => download("colors.js", output.colorsFull)}>Télécharger colors.js</button>
            <button type="button" className="primaryBtn" onClick={() => download("recipes.js", output.recipesFull)}>Télécharger recipes.js</button>
          </div>

          <h3 className="codeTitle">Ou copiez seulement les nouvelles lignes</h3>
          <div className="codeBlock">
            <div className="codeHead"><span>colors.js, dans <code>COLORS = [ … ]</code></span>
              <button type="button" className="ghostBtn small" onClick={() => copy("colors", output.colors)}>{copied === "colors" ? "Copié" : "Copier"}</button></div>
            <pre>{output.colors}</pre>
          </div>
          <div className="codeBlock">
            <div className="codeHead"><span>recipes.js, dans <code>RECIPES = {"{ … }"}</code></span>
              <button type="button" className="ghostBtn small" onClick={() => copy("recipes", output.recipes)}>{copied === "recipes" ? "Copié" : "Copier"}</button></div>
            <pre>{output.recipes}</pre>
          </div>
        </section>
      )}
    </div>
  );
}

function DraftCard({ draft, check, onChange, onRemove }) {
  const calculatedHex = previewHex(check.recipe);
  const referenceHex = draft.referenceHex ?? draft.hex ?? "";
  const displayHex = referenceHex || calculatedHex;
  const status = !check.ok ? ["bad", "À corriger"] : check.duplicateOf ? ["dup", "Doublon"] : ["good", "Prête"];

  return (
    <article className="draft" data-status={status[0]}>
      <header className="draftHead">
        <span className="swatch" style={{ background: displayHex }} aria-hidden="true" />
        <div className="draftTitle">
          <strong>{draft.maker || "?"} · <span className="mono">{draft.code || "?"}</span></strong>
          <span>{draft.name || "Sans nom"} · {PAINT_LINES[draft.line]?.name ?? "gamme ?"} · {finishOf(check.recipe)}</span>
        </div>
        <span className="status">{status[1]}</span>
        <button type="button" className="iconBtn" onClick={onRemove} aria-label="Retirer cette formule">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>

      <div className="fields">
        <label>Constructeur<input value={draft.maker} onChange={(e) => onChange({ maker: e.target.value.toUpperCase() })} /></label>
        <label>Code<input className="mono" value={draft.code} onChange={(e) => onChange({ code: e.target.value.toUpperCase() })} /></label>
        <label className="wide">Nom<input value={draft.name} onChange={(e) => onChange({ name: e.target.value })} /></label>
        <label>Années<input value={draft.years} onChange={(e) => onChange({ years: e.target.value })} placeholder="2014 - 2018" /></label>
        <label>Gamme
          <select value={draft.line} onChange={(e) => onChange({ line: e.target.value })}>
            <option value="">—</option>
            {Object.values(PAINT_LINES).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <div className="wide" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
          <div>
            <label>HEX calculé (Kapci)
              <span className="hexRow">
                <span className="swatch" style={{ background: calculatedHex }} aria-hidden="true" />
                <input className="mono" value={calculatedHex} readOnly aria-label="HEX calculé automatiquement" />
              </span>
            </label>
            <small className="muted">Aperçu mathématique approximatif, non contractuel.</small>
          </div>
          <div>
            <label>HEX de référence (facultatif)
              <span className="hexRow">
                <input type="color" value={/^#[0-9A-F]{6}$/i.test(referenceHex) ? referenceHex : calculatedHex} onChange={(e) => onChange({ referenceHex: e.target.value.toUpperCase() })} aria-label="Choisir le HEX de référence" />
                <input className="mono" value={referenceHex} onChange={(e) => onChange({ referenceHex: e.target.value.toUpperCase() })} placeholder="Aucune référence" />
              </span>
            </label>
            <small className="muted">Saisir ici uniquement une référence vérifiée ou fournie par le constructeur.</small>
          </div>
        </div>
      </div>

      <table className="parts">
        <thead><tr><th>Toner</th><th>Désignation</th><th className="num">Poids</th><th className="num">%</th></tr></thead>
        <tbody>
          {draft.parts.map((p) => (
            <tr key={p.code}>
              <td className="mono">{p.code}</td>
              <td>{TONERS[p.code] ? sentenceCase(TONERS[p.code].name) : <span className="warnTxt">{p.name || "inconnu"}</span>}</td>
              <td className="num mono">{fmt(p.weight)}</td>
              <td className="num mono">{fmt(check.recipe[p.code] ?? 0, 2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan="2">Total</td><td className="num mono">{fmt(check.total)} g</td><td className="num mono">{fmt(check.pctSum, 2)}</td></tr></tfoot>
      </table>

      {(check.errors.length > 0 || check.warnings.length > 0) && (
        <ul className="issues">
          {check.errors.map((m) => <li key={m} className="errTxt">{m}</li>)}
          {check.warnings.map((m) => <li key={m} className="warnTxt">{m}</li>)}
        </ul>
      )}
    </article>
  );
}
