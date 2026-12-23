"use client";

import Link from "next/link";
import { paint } from "@/lib/paint";
import { useAdmin } from "@/lib/useAdmin";
import { PAINT_LINES } from "@/data/toners";

export default function ColorDetail({ color, pos, onPosChange, open, onClose }) {
  const { isAdmin, canImport } = useAdmin();
  return (
    <section
      className="detail"
      data-open={open ? "true" : "false"}
      role="dialog"
      aria-modal={open ? "true" : undefined}
      aria-label="Teinte sélectionnée"
    >
      <span className="grabber" aria-hidden="true" />
      <button type="button" className="closeBtn" onClick={onClose} aria-label="Fermer">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div className="big" style={paint(color, pos)} role="img" aria-label={`Aperçu ${color.name}, finition ${color.finish}`} />
      <label className="light">
        <span>Angle de la lumière</span>
        <input type="range" min="0" max="100" value={pos} onChange={(e) => onPosChange(+e.target.value)} />
      </label>
      <h2>{color.name}</h2>
      <dl>
        <dt>Code couleur</dt><dd className="mono">{color.code}</dd>
        <dt>Constructeur</dt><dd>{color.maker}</dd>
        <dt>Gamme</dt><dd>{PAINT_LINES[color.line].name}</dd>
        <dt>Finition</dt><dd>{color.finish}</dd>
        {color.years && <><dt>Années</dt><dd>{color.years}</dd></>}
        <dt>HEX calculé (Kapci)</dt><dd className="mono">{color.calculatedHex} <small>(approximatif)</small></dd>
        <dt>HEX de référence</dt><dd className="mono">{color.referenceHex || "Non renseigné"}</dd>
        <dt>Couleur affichée</dt><dd className="mono">{color.hex}{color.referenceHex ? " (référence)" : " (calcul Kapci)"}</dd>
      </dl>
      <button type="button" className="primaryBtn" onClick={() => navigator.clipboard?.writeText(color.code)}>
        Copier le code couleur
      </button>
      {isAdmin && (
        <div className="detailAdmin">
          {canImport && <Link className="ghostBtn small" href={`/nuances/catalogue/${color.id}`}>Modifier cette nuance</Link>}
          <Link className="ghostBtn small" href={`/nuances/nouvelle?base=${color.id}`}>Créer une variante perso</Link>
        </div>
      )}
    </section>
  );
}
