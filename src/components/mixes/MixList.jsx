"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAdmin } from "@/lib/useAdmin";
import { mixFromRow, formatDate } from "@/lib/mixes";
import { fmt } from "@/lib/format";
import { paint } from "@/lib/paint";
import AuthPanel from "@/components/auth/AuthPanel";

// Recherche insensible à la casse et aux accents (« hédi » trouve « Hedi »).
const norm = (v) => (v ?? "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function MixList({ initialQuery = "" }) {
  const auth = useAdmin();
  const { supabase, isAdmin } = auth;
  const [mixes, setMixes] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(initialQuery);

  useEffect(() => {
    if (!supabase || !isAdmin) { setMixes(null); return; }
    let cancelled = false;
    supabase.from("kapci_mixes").select("*").order("mixed_on", { ascending: false }).order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setError(/does not exist|schema cache|relation/i.test(error.message)
            ? "La table kapci_mixes n’existe pas encore : exécutez supabase/kapci_mixes.sql dans Supabase."
            : `Lecture impossible : ${error.message}`);
          return;
        }
        setError(null);
        setMixes(data.map(mixFromRow));
      });
    return () => { cancelled = true; };
  }, [supabase, isAdmin]);

  const shown = useMemo(() => {
    if (!mixes) return [];
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return mixes;
    // Chaque mot doit se retrouver quelque part : client, code, nom, constructeur ou date.
    return mixes.filter((m) => {
      const hay = norm([m.client, m.color.code, m.color.name, m.color.maker, m.mixedOn, formatDate(m.mixedOn)].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }, [mixes, q]);

  const remove = async (m) => {
    if (!confirm(`Supprimer le mélange ${m.color.code}${m.client ? ` de ${m.client}` : ""} ?`)) return;
    const { error } = await supabase.from("kapci_mixes").delete().eq("id", m.id);
    if (error) { setError(`Suppression impossible : ${error.message}`); return; }
    setMixes((list) => list.filter((x) => x.id !== m.id));
  };

  return (
    <div className="importer">
      {!isAdmin && <AuthPanel auth={auth} intro="Les mélanges contiennent des noms de clients : connectez-vous pour les consulter." />}

      {isAdmin && (
        <section aria-labelledby="mixes-title">
          <div className="sectionHead">
            <h2 id="mixes-title" className="sectionTitle">Mélanges enregistrés</h2>
            <p className="count">{mixes ? `${shown.length} sur ${mixes.length}` : ""}</p>
          </div>

          <div className="mixSearch">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un client, un code, une date…" aria-label="Rechercher un mélange" />
            <Link className="primaryBtn mixNew" href="/">Nouveau mélange</Link>
          </div>

          {error && <p className="errMsg" role="alert">{error}</p>}
          {!error && mixes === null && <p className="muted">Chargement…</p>}
          {mixes && !mixes.length && <p className="empty">Aucun mélange enregistré. Calculez une formule sur le <Link className="linkBtn" href="/">nuancier</Link>, puis enregistrez-la.</p>}
          {mixes && mixes.length > 0 && !shown.length && <p className="empty">Aucun résultat pour « {q} ».</p>}

          <ul className="mixCards">
            {shown.map((m) => (
              <li key={m.id} className="mixCard">
                <span className="swatch" style={paint(m.color, 50)} aria-hidden="true" />
                <div className="mixInfo">
                  <strong>{m.client || "Client non renseigné"}</strong>
                  <span><span className="mono">{m.color.code}</span> · {m.color.name || "Sans nom"} · {m.color.maker}</span>
                  <span>{formatDate(m.mixedOn)} · {fmt(m.quantityG)} g{m.extras.length ? ` · ${m.extras.length} ajout${m.extras.length > 1 ? "s" : ""}` : ""}</span>
                </div>
                <div className="mixActions">
                  <Link className="ghostBtn small" href={`/mixes/${m.id}?refaire=1`}>Refaire</Link>
                  <Link className="ghostBtn small" href={`/mixes/${m.id}`}>Modifier</Link>
                  <button type="button" className="ghostBtn small" onClick={() => remove(m)}>Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
