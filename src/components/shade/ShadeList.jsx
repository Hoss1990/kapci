"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAdmin } from "@/lib/useAdmin";
import { buildCatalog, fromRow } from "@/lib/catalog";
import { PAINT_LINES } from "@/data/toners";
import { paint } from "@/lib/paint";
import AuthPanel from "@/components/auth/AuthPanel";

const norm = (v) => (v ?? "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function ShadeList({ initialQuery = "" }) {
  const auth = useAdmin();
  const { supabase, isAdmin } = auth;
  const [shades, setShades] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const pageSize = 18;

  useEffect(() => {
    if (!supabase || !isAdmin) { setShades(null); return; }
    let cancelled = false;
    supabase.from("kapci_custom_colors").select("*").order("updated_at", { ascending: false }).then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setError(/does not exist|schema cache|relation/i.test(error.message)
          ? "La table kapci_custom_colors n’existe pas encore : exécutez supabase/kapci_nuances.sql dans Supabase."
          : `Lecture impossible : ${error.message}`);
        return;
      }
      setError(null);
      setShades(buildCatalog(data.map((r) => ({ ...fromRow(r), client: r.client ?? "", note: r.note ?? "" }))));
    });
    return () => { cancelled = true; };
  }, [supabase, isAdmin]);

  const shown = useMemo(() => {
    if (!shades) return [];
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return shades;
    return shades.filter((c) => {
      const hay = norm([c.client, c.code, c.name, c.maker, c.note].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }, [shades, q]);

  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paginatedShades = shown.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setPage(1); }, [q]);

  const remove = async (c) => {
    if (!confirm(`Supprimer la nuance ${c.code}${c.client ? ` de ${c.client}` : ""} ?`)) return;
    const { data, error } = await supabase.from("kapci_custom_colors").delete().eq("id", c.id).select("id");
    if (error || !data?.length) { setError(`Suppression impossible : ${error?.message ?? "aucune ligne supprimée"}`); return; }
    setShades((list) => list.filter((x) => x.id !== c.id));
  };

  return (
    <div className="importer">
      {!isAdmin && <AuthPanel auth={auth} intro="Les nuances personnalisées sont privées : connectez-vous pour les consulter." />}

      {isAdmin && (
        <section aria-labelledby="shades-title">
          <div className="sectionHead">
            <h2 id="shades-title" className="sectionTitle">Nuances personnalisées</h2>
            <p className="count">{shades ? `${shown.length} sur ${shades.length}` : ""}</p>
          </div>

          <div className="mixSearch">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un client, un code, un nom…" aria-label="Rechercher une nuance" />
            <Link className="primaryBtn mixNew" href="/nuances/nouvelle">Nouvelle nuance</Link>
          </div>

          {error && <p className="errMsg" role="alert">{error}</p>}
          {!error && shades === null && <p className="muted">Chargement…</p>}
          {shades && !shades.length && <p className="empty">Aucune nuance personnalisée. <Link className="linkBtn" href="/nuances/nouvelle">Créez la première</Link>.</p>}
          {shades && shades.length > 0 && !shown.length && <p className="empty">Aucun résultat pour « {q} ».</p>}

          <ul className="mixCards">
            {paginatedShades.map((c) => (
              <li key={c.id} className="mixCard">
                <span className="swatch" style={paint(c, 50)} aria-hidden="true" />
                <div className="mixInfo">
                  <strong>{c.client || "Sans client"}</strong>
                  <span><span className="mono">{c.code}</span> · {c.name || "Sans nom"} · {c.maker}</span>
                  <span>{PAINT_LINES[c.line]?.name ?? "gamme ?"} · {c.finish} · {Object.keys(c.recipe).length} toners</span>
                </div>
                <div className="mixActions">
                  <Link className="ghostBtn small" href={`/nuances/${c.id}`}>Modifier</Link>
                  <button type="button" className="ghostBtn small" onClick={() => remove(c)}>Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
          {shown.length > pageSize && (
            <nav className="pagination" aria-label="Pagination des nuances personnalisées">
              <button type="button" className="pageControl" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>Précédent</button>
              <span className="pageStatus" aria-live="polite">Page {currentPage} / {pageCount}</span>
              <button type="button" className="pageControl" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount}>Suivant</button>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
