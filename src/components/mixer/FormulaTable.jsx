"use client";

import { useEffect, useState } from "react";
import { sentenceCase } from "@/lib/format";
import Num from "@/components/ui/Num";

const VIEW_KEY = "kapci:formulaView";
const VIEWS = [
  { id: "both", label: "Les deux" },
  { id: "grams", label: "Grammes" },
  { id: "cumul", label: "Cumul" },
];

export default function FormulaTable({ rows, extras = [], totalG, onRemove }) {
  // Affichage choisi par l'utilisateur : grammes, cumul à la balance, ou les deux (mémorisé sur l'appareil).
  const [view, setView] = useState("both");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      if (VIEWS.some((v) => v.id === saved)) setView(saved);
    } catch {}
  }, []);
  const choose = (id) => {
    setView(id);
    try { localStorage.setItem(VIEW_KEY, id); } catch {}
  };
  const showGrams = view !== "cumul";
  const showCumul = view !== "grams";

  // Les ajouts manuels continuent le cumul à la balance, juste après la formule officielle.
  const base = rows.length ? rows[rows.length - 1].cumul : 0;
  let run = base;
  const extraRows = extras.map((x) => {
    run += x.grams;
    return { ...x, cumul: run };
  });
  const grandTotal = totalG + extras.reduce((s, x) => s + x.grams, 0);

  return (
    <>
      <div className="viewBar">
        <span className="viewLabel" id="viewLabel">Afficher</span>
        <div className="viewToggle" role="group" aria-labelledby="viewLabel">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => choose(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <table className={`formula${view !== "both" ? " single" : ""}`} data-view={view}>
        <thead>
          <tr>
            <th scope="col">Teinte</th>
            <th scope="col">Désignation</th>
            {showGrams && <th scope="col" className="num">Grammes</th>}
            {showCumul && (
              <th scope="col" className="num"><span className="long">Cumul à la balance</span><span className="short">Cumul</span></th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code}>
              <td className="c-code">
                <span className="tonerDot" style={r.hex ? { background: r.hex } : undefined} aria-hidden="true" />
                {r.code}
              </td>
              <td className="c-name">{sentenceCase(r.name)}</td>
              {showGrams && <td className="c-grams num"><Num value={r.grams} /></td>}
              {showCumul && <td className="c-cumul num"><Num value={r.cumul} /></td>}
            </tr>
          ))}
          {extraRows.map((x) => (
            <tr key={x.id} className="isManual">
              <td className="c-code">
                <span className="tonerDot" aria-hidden="true" />
                {x.code}
              </td>
              <td className="c-name">
                {x.brand || "Ajout manuel"}
                <span className="manualTag">Ajout</span>
                {onRemove && (
                  <button type="button" className="rmBtn" aria-label={`Retirer l’ajout ${x.code}`} onClick={() => onRemove(x.id)}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                      <path d="M3 3l8 8M11 3l-8 8" />
                    </svg>
                  </button>
                )}
              </td>
              {showGrams && <td className="c-grams num"><Num value={x.grams} /></td>}
              {showCumul && <td className="c-cumul num"><Num value={x.cumul} /></td>}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="c-name" colSpan="2">Total</td>
            {showGrams && <td className="c-grams num"><Num value={grandTotal} /></td>}
            {showCumul && (
              <td className={view === "cumul" ? "c-cumul c-total num" : "c-cumul"} aria-hidden={view === "cumul" ? undefined : "true"}>
                {view === "cumul" ? <Num value={grandTotal} /> : null}
              </td>
            )}
          </tr>
        </tfoot>
      </table>
    </>
  );
}
