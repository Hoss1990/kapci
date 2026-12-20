"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { makersOf, FINISHES } from "@/lib/catalog";
import { PAINT_LINES } from "@/data/toners";
import ColorChip from "./ColorChip";
import ColorDetail from "./ColorDetail";

const ALL = "Tous";

export default function Catalog({ catalog }) {
  const makers = useMemo(() => makersOf(catalog), [catalog]);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState(ALL);
  const [line, setLine] = useState(ALL);
  const [finish, setFinish] = useState(ALL);
  const [selectedId, setSelectedId] = useState(catalog[0]?.id);
  const [pos, setPos] = useState(50);
  const [page, setPage] = useState(1);
  const pageSize = 18;
  const [sheetOpen, setSheetOpen] = useState(false); // fiche détail en feuille basse (téléphone)

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const select = (id) => {
    setSelectedId(id);
    setSheetOpen(true);
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((c) => {
      const text = `${c.code} ${c.name} ${c.maker}`.toLowerCase();
      return (!q || text.includes(q)) &&
        (maker === ALL || c.maker === maker) &&
        (line === ALL || c.line === line) &&
        (finish === ALL || c.finish === finish);
    });
  }, [catalog, query, maker, line, finish]);

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paginatedResults = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = catalog.find((c) => c.id === selectedId);

  useEffect(() => { setPage(1); }, [query, maker, line, finish]);

  if (!catalog.length) {
    return (
      <section aria-label="Catalogue">
        <h2 className="sectionTitle">Nuancier</h2>
        <p className="empty">Aucune formule pour l’instant. <Link href="/import">Importez vos formules Kapci</Link> : elles apparaîtront ici.</p>
      </section>
    );
  }

  return (
    <div className="layout">
      {selected && <ColorDetail color={selected} pos={pos} onPosChange={setPos} open={sheetOpen} onClose={() => setSheetOpen(false)} />}
      <div className="scrim" data-open={sheetOpen ? "true" : "false"} onClick={() => setSheetOpen(false)} aria-hidden="true" />

      <section aria-label="Catalogue">
        <div className="sectionHead">
          <h2 className="sectionTitle">Nuancier</h2>
          <p className="count" aria-live="polite">{results.length} formule{results.length > 1 ? "s" : ""}</p>
        </div>
        <div className="filters">
          <input
            type="search"
            placeholder="Code, nom ou constructeur"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Rechercher une teinte"
          />
          <select value={maker} onChange={(e) => setMaker(e.target.value)} aria-label="Constructeur">
            <option value={ALL}>Constructeurs</option>
            {makers.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select value={line} onChange={(e) => setLine(e.target.value)} aria-label="Gamme">
            <option value={ALL}>Gammes</option>
            {Object.values(PAINT_LINES).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select value={finish} onChange={(e) => setFinish(e.target.value)} aria-label="Finition">
            <option value={ALL}>Finitions</option>
            {FINISHES.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>

        {results.length === 0 ? (
          <p className="empty">Aucune teinte ne correspond. Essayez un autre code ou retirez un filtre.</p>
        ) : (
          <>
            <ul className="grid">
              {paginatedResults.map((c) => (
                <ColorChip key={c.id} color={c} selected={c.id === selectedId} onSelect={select} />
              ))}
            </ul>
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Pagination du nuancier">
                <button type="button" className="pageControl" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>Précédent</button>
                <span className="pageStatus" aria-live="polite">Page {currentPage} / {pageCount}</span>
                <button type="button" className="pageControl" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount}>Suivant</button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
