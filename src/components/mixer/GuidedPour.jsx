"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { correctOverpour } from "@/lib/overpour";
import { parseAmount } from "@/lib/mixer";
import { fmt } from "@/lib/format";
import { TONERS } from "@/data/toners";

export default function GuidedPour({ rows, extras, onKeep }) {
  const [run, setRun] = useState(null); // { plan, i, max, k }
  const [reading, setReading] = useState("");
  const [msg, setMsg] = useState("");
  const open = Boolean(run);

  // Garde l'écran allumé et bloque le défilement de la page pendant la pesée.
  useEffect(() => {
    if (!open) return;
    let lock;
    const wake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); };
    wake();
    document.addEventListener("visibilitychange", wake);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("visibilitychange", wake);
      document.body.style.overflow = "";
      lock?.release().catch(() => {});
    };
  }, [open]);

  const start = () => {
    let cumul = 0;
    setRun({ plan: [...rows, ...extras].map((r) => ({ code: r.code, add: r.grams, cumul: (cumul += r.grams) })), i: 0, max: 0, k: 1 });
    setReading(""); setMsg("");
  };
  const go = (i) => { setRun({ ...run, i, max: Math.max(run.max, i) }); setReading(""); setMsg(""); };
  const close = () => {
    if (run.max > 0 && run.i < run.plan.length && !confirm("Quitter la pesée ? La progression sera perdue.")) return;
    setRun(null);
  };
  const recalc = () => {
    const r = correctOverpour(run.plan, run.i, parseAmount(reading));
    if (!r) { setMsg("La balance ne dépasse pas la cible."); return; }
    setRun({ plan: r.plan, i: r.done, max: r.done, k: run.k * r.k });
    setReading(""); setMsg(`Recalculé. Nouveau total : ${fmt(r.total)} g.`);
  };

  const step = run?.plan[run.i];

  return (
    <>
      <button type="button" className="primaryBtn guidedStart" onClick={start}>Pesée guidée</button>
      {open && createPortal(
        <div className="guided" role="dialog" aria-modal="true" aria-label="Pesée guidée">
          <div className="guidedTop">
            <span>{step ? `Teinte ${run.i + 1} sur ${run.plan.length}` : "Terminé"}</span>
            <button type="button" className="ghostBtn" onClick={close}>Fermer</button>
          </div>
          {msg && <p className="guidedMsg" role="status">{msg}</p>}
          {step ? (
            <>
              <div className="guidedBody">
                <span className="guidedDot" style={{ background: TONERS[step.code]?.hex }} aria-hidden="true" />
                <strong className="guidedCode">{step.code}</strong>
                <span>{TONERS[step.code]?.name}</span>
                <span className="muted">Ajoutez {fmt(step.add)} g. La balance doit afficher</span>
                <span className="guidedTarget">{fmt(step.cumul)}</span>
                <span>grammes</span>
              </div>
              <div className="guidedActions">
                <button type="button" className="ghostBtn" onClick={() => go(run.i - 1)} disabled={run.i === 0}>Précédent</button>
                <button type="button" className="primaryBtn" onClick={() => go(run.i + 1)}>Fait</button>
              </div>
              {run.i === run.max && (
                <details className="overpour">
                  <summary>J’ai trop versé</summary>
                  <div className="overpourInputs">
                    <label>La balance affiche (g)<input type="text" inputMode="decimal" value={reading} onChange={(e) => setReading(e.target.value)} /></label>
                    <button type="button" className="ghostBtn" onClick={recalc} disabled={!reading}>Recalculer</button>
                  </div>
                </details>
              )}
            </>
          ) : (
            <div className="guidedBody">
              <span className="guidedTarget">{fmt(run.plan[run.plan.length - 1]?.cumul ?? 0)}</span>
              <span>grammes au total</span>
              <button type="button" className="primaryBtn" onClick={() => { if (run.k > 1) onKeep(run.k); setRun(null); }}>
                {run.k > 1 ? "Garder ce total" : "Terminer"}
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
