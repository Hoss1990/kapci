"use client";

import { useState } from "react";
import { parseAmount } from "@/lib/mixer";

const EMPTY = { code: "", grams: "", brand: "", note: "" };

// Formulaire d'ajout manuel : code, grammage, marque et note pour le client.
export default function ManualAdd({ onAdd }) {
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = () => {
    const code = f.code.trim().toUpperCase();
    const grams = parseAmount(f.grams.trim());
    if (!code) return setError("Indiquez un code.");
    if (!(grams > 0)) return setError("Indiquez un grammage supérieur à 0.");
    onAdd({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, code, grams, brand: f.brand.trim(), note: f.note.trim() });
    setF(EMPTY);
    setError("");
  };

  return (
    <div className="manual">
      <div className="manualHead">
        <h3>Ajout manuel</h3>
        <p>Ajoutez une ligne à la formule (additif, diluant, teinte hors formule…).</p>
      </div>

      <div className="manualGrid">
        <label className="fMCode">
          Code
          <input
            className="mono"
            value={f.code}
            onChange={set("code")}
            placeholder="ex. C390"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
          />
        </label>
        <label className="fMGrams">
          Grammage (g)
          <input type="text" inputMode="decimal" value={f.grams} onChange={set("grams")} placeholder="ex. 12,5" autoComplete="off" />
        </label>
        <label className="fBrand">
          Marque
          <input value={f.brand} onChange={set("brand")} placeholder="ex. Kapci, Sikkens, Glasurit…" autoComplete="off" />
        </label>
        <label className="fNote">
          Note pour le client
          <textarea
            value={f.note}
            onChange={set("note")}
            placeholder="ex. Appliquer 2 couches, laisser sécher 15 min entre les passes."
          />
        </label>
      </div>

      <div className="manualActions">
        <button type="button" className="primaryBtn" onClick={submit}>Ajouter à la formule</button>
        {error && <p className="manualErr" role="alert">{error}</p>}
      </div>
    </div>
  );
}
