"use client";

import { useState } from "react";
import { correctOverpour } from "@/lib/overpour";
import { parseAmount } from "@/lib/mixer";
import { fmt } from "@/lib/format";

export default function OverpourFix({ rows, extras, onKeep }) {
  const start = () => {
    let cumul = 0;
    return { plan: [...rows, ...extras].map((r) => ({ code: r.code, add: r.grams, cumul: (cumul += r.grams) })), done: 0, k: 1, total: null };
  };
  const [state, setState] = useState(start);
  const [index, setIndex] = useState("");
  const [reading, setReading] = useState("");
  const [msg, setMsg] = useState(null);

  const pending = state.plan.slice(state.done);
  const selected = index === "" ? state.done : Number(index);

  const recalc = () => {
    const r = correctOverpour(state.plan, selected, parseAmount(reading));
    if (!r) { setMsg("La balance ne dépasse pas la cible : rien à recalculer."); return; }
    setState({ ...r, k: state.k * r.k });
    setIndex(""); setReading(""); setMsg(null);
  };

  return (
    <details className="overpour">
      <summary>J’ai trop versé</summary>
      <p className="muted">Sans remettre la balance à zéro, indiquez le poids qu’elle affiche.</p>
      {pending.length > 0 && (
        <div className="overpourInputs">
          <label>Teinte qui a dépassé
            <select value={selected} onChange={(e) => setIndex(e.target.value)}>
              {pending.map((p, i) => <option key={p.code + i} value={state.done + i}>{p.code} (cible {fmt(p.cumul)} g)</option>)}
            </select>
          </label>
          <label>Balance (g)
            <input type="text" inputMode="decimal" value={reading} onChange={(e) => setReading(e.target.value)} />
          </label>
          <button type="button" className="primaryBtn" onClick={recalc} disabled={!reading}>Recalculer</button>
        </div>
      )}
      {msg && <p className="errMsg" role="alert">{msg}</p>}
      {state.total !== null && (
        <div role="status">
          <p><strong>Nouveau total : {fmt(state.total)} g</strong></p>
          <p className="muted">{pending.length ? "Versez dans cet ordre :" : "Plus rien à verser."}</p>
          <ol className="overpourList">
            {pending.map((p, i) => (
              <li key={p.code + i}><span className="mono">{p.code}</span><span>+ {fmt(p.add)} g</span><strong>{fmt(p.cumul)} g</strong></li>
            ))}
          </ol>
          <div className="actions">
            <button type="button" className="ghostBtn" onClick={() => onKeep(state.k)}>Terminé : garder ce total</button>
            <button type="button" className="ghostBtn" onClick={() => { setState(start()); setIndex(""); }}>Annuler la correction</button>
          </div>
        </div>
      )}
    </details>
  );
}
