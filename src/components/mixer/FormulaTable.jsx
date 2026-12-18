import { fmt, sentenceCase } from "@/lib/format";

export default function FormulaTable({ rows, extras = [], totalG, onRemove }) {
  // Les ajouts manuels continuent le cumul à la balance, juste après la formule officielle.
  const base = rows.length ? rows[rows.length - 1].cumul : 0;
  let run = base;
  const extraRows = extras.map((x) => {
    run += x.grams;
    return { ...x, cumul: run };
  });
  const grandTotal = totalG + extras.reduce((s, x) => s + x.grams, 0);

  return (
    <table className="formula">
      <thead>
        <tr>
          <th scope="col">Teinte</th>
          <th scope="col">Désignation</th>
          <th scope="col" className="num">Grammes</th>
          <th scope="col" className="num">Cumul à la balance</th>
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
            <td className="c-grams num">{fmt(r.grams)}</td>
            <td className="c-cumul num">{fmt(r.cumul)}</td>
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
            <td className="c-grams num">{fmt(x.grams)}</td>
            <td className="c-cumul num">{fmt(x.cumul)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td className="c-name" colSpan="2">Total</td>
          <td className="c-grams num">{fmt(grandTotal)}</td>
          <td className="c-cumul" aria-hidden="true"></td>
        </tr>
      </tfoot>
    </table>
  );
}
