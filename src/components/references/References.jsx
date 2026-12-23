"use client";

import { useState } from "react";
import { REFERENCES } from "@/data/references";
import { PAINT_LINES, TONERS } from "@/data/toners";
import { paint } from "@/lib/paint";

const norm = (v) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// L’ordre compte : un « Nacré rouge » est rangé avec les nacrés.
const FAMILIES = [
  ["Nacrés", /^Nacré/],
  ["Noirs", /Noir/],
  ["Jaunes", /^Jaune/],
  ["Rouges, roses et bruns", /^(Rouge|Rose|Marron|Brun)/],
  ["Verts", /^Vert/],
  ["Additifs", /./],
];
const familyOf = (r) => FAMILIES.find(([, re]) => re.test(r.fr))[0];
const ORDER = ["Jaunes", "Rouges, roses et bruns", "Verts", "Noirs", "Nacrés", "Additifs"];

export default function References() {
  const [line, setLine] = useState("670");
  const [q, setQ] = useState("");
  const shown = REFERENCES[line].filter((r) => norm(`${r.code} ${r.name} ${r.fr}`).includes(norm(q.trim())));

  return (
    <div className="importer">
      <section aria-labelledby="ref-title">
        <div className="sectionHead">
          <h2 id="ref-title" className="sectionTitle">{PAINT_LINES[line].name}</h2>
          <p className="count">{shown.length} référence{shown.length > 1 ? "s" : ""}</p>
        </div>
        <div className="refTools">
          <div className="refTabs" role="group" aria-label="Gamme">
            {["670", "660"].map((id) => (
              <button key={id} type="button" aria-pressed={line === id} onClick={() => setLine(id)}>{id}</button>
            ))}
          </div>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Code ou nom (B220, jaune…)" aria-label="Rechercher une référence" />
        </div>
        <p className="muted">{line === "670" ? "Base solvantée, système 1:1." : "Acrylique 2K : proportions selon la fiche technique, pas le 1:1 du 670."} Couleurs indicatives, liste non exhaustive.</p>
        {!shown.length && <p className="empty">Aucun résultat pour « {q} ».</p>}
        {ORDER.map((family) => {
          const items = shown.filter((r) => familyOf(r) === family);
          if (!items.length) return null;
          return (
            <div key={family}>
              <h3 className="refFamily">{family}</h3>
              <ul className="refGrid">
                {items.map((r) => {
                  const clear = family === "Additifs";
                  const finish = family === "Nacrés" ? "Nacrée" : "Unie";
                  return (
                    <li key={r.code} className="refCard">
                      <span className={clear ? "refChip clear" : "refChip"} style={clear ? undefined : paint({ hex: TONERS[r.code.split("/")[0]]?.hex, finish }, 50)} aria-hidden="true" />
                      <div className="refText">
                        <strong>{r.code}</strong>
                        <span>{r.fr}</span>
                        <small>{r.name}</small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
