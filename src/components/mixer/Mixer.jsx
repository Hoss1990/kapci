"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { findColors, parseAmount, toGrams, computeFormula } from "@/lib/mixer";
import { fmt } from "@/lib/format";
import { paint } from "@/lib/paint";
import { PAINT_LINES } from "@/data/toners";
import FormulaTable from "./FormulaTable";
import ManualAdd from "./ManualAdd";

const variantLabel = (c) => `${c.maker} · ${c.name} · ${PAINT_LINES[c.line].name}${c.years ? ` · ${c.years}` : ""}`;

export default function Mixer({ catalog }) {
  const CODES = useMemo(() => [...new Set(catalog.map((c) => c.code))].sort(), [catalog]);
  const [code, setCode] = useState("");
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("500");
  const [unit, setUnit] = useState("g");
  // Ajouts manuels, rangés par formule pour ne pas se mélanger quand on change de code.
  const [extrasById, setExtrasById] = useState({});

  const matches = findColors(catalog, code);
  const color = matches.find((c) => c.id === variantId) ?? matches[0];
  const totalG = toGrams(parseAmount(qty), unit);
  const formula = color && Number.isFinite(totalG) ? computeFormula(color, totalG) : null;

  const extras = color ? extrasById[color.id] ?? [] : [];
  const extrasG = extras.reduce((sum, x) => sum + x.grams, 0);
  const notes = extras.filter((x) => x.note);
  const addExtra = (x) => setExtrasById((m) => ({ ...m, [color.id]: [...(m[color.id] ?? []), x] }));
  const removeExtra = (id) => setExtrasById((m) => ({ ...m, [color.id]: (m[color.id] ?? []).filter((x) => x.id !== id) }));

  let message = null;
  if (code && !matches.length) message = `Le code « ${code} » n’est pas encore dans le nuancier. Importez sa formule depuis la page Importer.`;
  else if (color && !(totalG > 0)) message = "Entrez une quantité supérieure à 0.";

  return (
    <section className="mixer" aria-label="Calcul de mélange">
      <div className="mixerHead">
        <h2>Formule de mélange</h2>
        <span className="badge">Calcul en grammes</span>
      </div>

      <div className="mixInputs">
        <label className="fCode">
          Code couleur
          <input
            list="codes"
            value={code}
            onChange={(e) => { setCode(e.target.value); setVariantId(""); }}
            placeholder={CODES[0] ?? "LB9A"}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
          />
          <datalist id="codes">
            {CODES.map((c) => <option key={c} value={c} />)}
          </datalist>
        </label>
        <label className="fQty">
          Quantité
          <input type="text" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <label className="fUnit">
          Unité
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="g">grammes</option>
            <option value="kg">kilogrammes</option>
          </select>
        </label>
        {matches.length > 1 && (
          <label className="fVariant">
            Variante ({matches.length} formules pour ce code)
            <select value={color.id} onChange={(e) => setVariantId(e.target.value)}>
              {matches.map((c) => <option key={c.id} value={c.id}>{variantLabel(c)}</option>)}
            </select>
          </label>
        )}
      </div>

      {!catalog.length && (
        <p className="hint">Le nuancier est vide. <Link className="linkBtn" href="/import">Importez vos formules Kapci</Link> pour commencer.</p>
      )}
      {catalog.length > 0 && !code && (
        <p className="hint">Entrez un code, par exemple <button type="button" className="linkBtn" onClick={() => setCode(CODES[0])}>{CODES[0]}</button>, pour afficher la formule.</p>
      )}
      {message && <p className="alert" role="alert">{message}</p>}

      {formula && (
        <div className="result">
          <div className="resultHead">
            <span className="dot" style={paint(color, 50)} aria-hidden="true" />
            <div className="resultTitle">
              <strong>{color.name}</strong>
              <span className="resultMeta">
                <span>{color.code}</span>
                <span>{color.maker}</span>
                <span>{color.finish}</span>
                <span className="lineTag">{formula.line.name}</span>
              </span>
            </div>
            <div className="resultTotal">
              <span className="big-num">{fmt(totalG + extrasG)}</span>
              <span className="unit">grammes au total</span>
            </div>
          </div>

          <FormulaTable rows={formula.rows} extras={extras} totalG={totalG} onRemove={removeExtra} />
          {extrasG > 0 && (
            <p className="splitNote">Dont {fmt(extrasG)} g d’ajouts manuels (formule Kapci : {fmt(totalG)} g).</p>
          )}

          {notes.length > 0 && (
            <div className="clientNotes">
              <h3>Notes pour le client</h3>
              <ul>
                {notes.map((x) => (
                  <li key={x.id}><span className="mono">{x.code}</span><span>{x.note}</span></li>
                ))}
              </ul>
            </div>
          )}

          <ManualAdd onAdd={addExtra} />

          <p className="note">Formule officielle Kapci ramenée à la quantité demandée. Vérifiez la teinte sur une carte d’essai avant application.</p>
        </div>
      )}
    </section>
  );
}
