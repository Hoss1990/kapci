"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TONERS, PAINT_LINES } from "@/data/toners";
import { previewHex, finishOf } from "@/lib/catalog";
import { checkDraft } from "@/lib/importer";
import { findColors, parseAmount } from "@/lib/mixer";
import { useAdmin } from "@/lib/useAdmin";
import { fmt, sentenceCase } from "@/lib/format";
import AuthPanel from "@/components/auth/AuthPanel";

export const PREFILL_KEY = "kapci-shade-prefill";

let rowSeq = 0;
const nextRid = () => `r${rowSeq++}`;
const emptyPart = () => ({ rid: nextRid(), code: "", grams: "" });
const partsFromRecipe = (recipe) =>
  Object.entries(recipe ?? {}).map(([code, pct]) => ({ rid: nextRid(), code, grams: String(pct) }));

const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const explain = (message = "") => {
  if (/row-level security|permission/i.test(message)) return "ce compte n’est pas autorisé";
  if (/(does not exist|schema cache|relation)/i.test(message)) return "la table n’existe pas encore : exécutez supabase/kapci_nuances.sql dans Supabase";
  if (/duplicate key/i.test(message)) return "cet identifiant existe déjà";
  return message || "erreur inconnue";
};

const NOT_ALLOWED = "aucune ligne modifiée : exécutez supabase/kapci_nuances.sql (droits de modification) et vérifiez que vous êtes administrateur";

// Formulaire de nuance.
//  mode "custom"  : nuance personnalisée liée à un client (table kapci_custom_colors, privée)
//  mode "catalog" : modification d'une nuance du nuancier public (table kapci_colors)
export default function ShadeForm({ mode = "custom", shadeId = null, catalog = [], baseColor = null, prefill = false, justSaved = false }) {
  const router = useRouter();
  const auth = useAdmin();
  const { supabase, isAdmin } = auth;
  const isCustom = mode === "custom";
  const TABLE = isCustom ? "kapci_custom_colors" : "kapci_colors";
  const editing = Boolean(shadeId);

  const [f, setF] = useState(() => ({
    client: "", maker: isCustom ? "PERSO" : "", code: "", name: "", years: "", line: "670", referenceHex: "", note: "",
    parts: [emptyPart()],
  }));
  const [load, setLoad] = useState(editing ? "wait" : "ok"); // wait | loading | ok | missing | error
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(justSaved ? { type: "ok", text: "Nuance enregistrée. Vous pouvez la modifier ici à tout moment." } : null);
  const [baseCode, setBaseCode] = useState("");
  const [baseId, setBaseId] = useState("");
  const set = (patch) => setF((s) => ({ ...s, ...patch }));

  const fromColor = (c) => ({
    client: c.client ?? "", maker: c.maker ?? "", code: c.code ?? "", name: c.name ?? "", years: c.years ?? "",
    line: c.line ?? "670", referenceHex: c.referenceHex ?? "", note: c.note ?? "", parts: partsFromRecipe(c.recipe),
  });

  // Nouvelle nuance : départ à vide, depuis une nuance du nuancier (?base=…) ou depuis un mélange (?prefill=1).
  const started = useRef(false);
  useEffect(() => {
    if (editing || started.current) return;
    started.current = true;
    if (baseColor) {
      setF({ ...fromColor(baseColor), maker: isCustom ? "PERSO" : baseColor.maker, name: `${baseColor.name} (perso)` });
    } else if (prefill) {
      try {
        const p = JSON.parse(sessionStorage.getItem(PREFILL_KEY) || "null");
        sessionStorage.removeItem(PREFILL_KEY);
        if (p) setF({
          client: p.client ?? "", maker: p.maker ?? "PERSO", code: p.code ?? "", name: p.name ?? "", years: p.years ?? "",
          line: p.line ?? "670", referenceHex: p.referenceHex ?? "", note: "",
          parts: (p.parts ?? []).map((x) => ({ rid: nextRid(), code: x.code, grams: String(x.grams) })),
        });
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Modification : chargement de la nuance existante.
  useEffect(() => {
    if (!editing || !supabase || !isAdmin) return;
    let cancelled = false;
    setLoad("loading");
    supabase.from(TABLE).select("*").eq("id", shadeId).maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (error) { setLoad("error"); setStatus({ type: "error", text: `Lecture impossible : ${explain(error.message)}.` }); return; }
      if (!data) { setLoad("missing"); return; }
      setF(fromColor({
        client: data.client, maker: data.maker, code: data.code, name: data.name, years: data.years, line: data.line,
        referenceHex: data.reference_hex ?? "", note: data.note, recipe: data.recipe,
      }));
      setLoad("ok");
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, shadeId, supabase, isAdmin]);

  // Contrôle : mêmes règles que l'import (gamme, doublons de toner, poids, HEX…).
  const active = f.parts.filter((p) => p.code.trim() || String(p.grams).trim());
  const check = useMemo(() => {
    const prefixes = new Set(active.map((p) => p.code.trim().toUpperCase()[0]).filter(Boolean));
    return checkDraft({
      maker: f.maker, code: f.code, name: f.name, years: f.years, line: f.line, referenceHex: f.referenceHex,
      mixedLines: prefixes.size > 1, infoLine: null, loose: false,
      parts: active.map((p) => ({ code: p.code.trim().toUpperCase(), weight: parseAmount(String(p.grams)) })),
    }, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  const calculatedHex = previewHex(check.recipe);
  const shownHex = /^#[0-9A-F]{6}$/i.test(f.referenceHex) ? f.referenceHex : calculatedHex;
  const prefix = PAINT_LINES[f.line]?.prefix ?? "";
  const tonerCodes = useMemo(() => Object.keys(TONERS).filter((c) => !prefix || c.startsWith(prefix)), [prefix]);

  const setPart = (rid, patch) => setF((s) => ({ ...s, parts: s.parts.map((p) => (p.rid === rid ? { ...p, ...patch } : p)) }));
  const addPart = () => setF((s) => ({ ...s, parts: [...s.parts, emptyPart()] }));
  const removePart = (rid) => setF((s) => ({ ...s, parts: s.parts.length > 1 ? s.parts.filter((p) => p.rid !== rid) : [emptyPart()] }));

  const baseMatches = isCustom && !editing ? findColors(catalog, baseCode) : [];
  const copyBase = () => {
    const c = baseMatches.find((m) => m.id === baseId) ?? baseMatches[0];
    if (!c) return;
    setF((s) => ({ ...fromColor(c), client: s.client, maker: "PERSO", name: `${c.name} (perso)` }));
    setStatus({ type: "ok", text: `Formule de ${c.code} copiée : ajustez les poids ci-dessous.` });
  };

  const save = async () => {
    if (!check.ok) { setStatus({ type: "error", text: "Corrigez d’abord les points signalés en rouge." }); return; }
    setSaving(true);
    setStatus(null);
    try {
      const row = {
        maker: f.maker.trim().toUpperCase(),
        code: f.code.trim().toUpperCase(),
        name: f.name.trim(),
        line: f.line,
        years: f.years.trim(),
        reference_hex: f.referenceHex ? f.referenceHex.toUpperCase() : null,
        recipe: check.recipe,
        ...(isCustom ? { client: f.client.trim(), note: f.note.trim() } : {}),
      };
      if (editing) {
        const { data, error } = await supabase.from(TABLE).update(row).eq("id", shadeId).select("id");
        if (error) throw new Error(error.message);
        if (!data?.length) throw new Error(NOT_ALLOWED);
        setStatus({ type: "ok", text: "Modifications enregistrées." });
        router.refresh();
      } else {
        const id = `perso-${slug(`${f.client || row.maker}-${row.code}`) || "nuance"}-${Date.now().toString(36)}`;
        const { error } = await supabase.from(TABLE).insert({ id, ...row });
        if (error) throw new Error(error.message);
        router.push(`/nuances/${id}?saved=1`);
      }
    } catch (e) {
      setStatus({ type: "error", text: `Enregistrement impossible : ${explain(e.message)}.` });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const msg = isCustom ? "Supprimer définitivement cette nuance personnalisée ?" : "Supprimer cette nuance du nuancier public ? Les mélanges déjà enregistrés gardent leur copie de la formule.";
    if (!confirm(msg)) return;
    setSaving(true);
    const { data, error } = await supabase.from(TABLE).delete().eq("id", shadeId).select("id");
    if (error || !data?.length) {
      setStatus({ type: "error", text: `Suppression impossible : ${error ? explain(error.message) : NOT_ALLOWED}.` });
      setSaving(false);
      return;
    }
    router.push(isCustom ? "/nuances" : "/");
    router.refresh();
  };

  if (!isAdmin || (editing && load !== "ok")) {
    return (
      <div className="importer">
        {!isAdmin && <AuthPanel auth={auth} intro="Connectez-vous pour créer ou modifier une nuance." />}
        {isAdmin && load === "missing" && (
          <p className="panel muted">Cette nuance n’existe pas. <Link className="linkBtn" href={isCustom ? "/nuances" : "/"}>Retour</Link></p>
        )}
        {isAdmin && load === "error" && status && <p className="errMsg" role="alert">{status.text}</p>}
        {isAdmin && (load === "wait" || load === "loading") && <p className="panel muted">Chargement…</p>}
      </div>
    );
  }

  return (
    <div className="importer">
      <section className="panel shadeForm" aria-labelledby="shade-title">
        <div className="sectionHead">
          <h2 id="shade-title" className="sectionTitle">
            {isCustom ? (editing ? "Modifier la nuance personnalisée" : "Nouvelle nuance personnalisée") : "Modifier la nuance du nuancier"}
          </h2>
          <Link className="ghostBtn small shadeBack" href={isCustom ? "/nuances" : "/"}>← Retour</Link>
        </div>
        {!isCustom && <p className="muted">Cette nuance est publique : les changements s’affichent tout de suite sur le nuancier.</p>}

        {isCustom && !editing && (
          <div className="shadeBase">
            <label>Partir d’une nuance du nuancier (facultatif)
              <input className="mono" list="base-codes" value={baseCode} onChange={(e) => { setBaseCode(e.target.value); setBaseId(""); }} placeholder="ex. LB9A" autoComplete="off" autoCapitalize="characters" spellCheck="false" />
            </label>
            <datalist id="base-codes">{[...new Set(catalog.map((c) => c.code))].sort().map((c) => <option key={c} value={c} />)}</datalist>
            {baseMatches.length > 1 && (
              <select value={baseId || baseMatches[0].id} onChange={(e) => setBaseId(e.target.value)} aria-label="Variante à copier">
                {baseMatches.map((c) => <option key={c.id} value={c.id}>{c.maker} · {c.name}{c.years ? ` · ${c.years}` : ""}</option>)}
              </select>
            )}
            <button type="button" className="ghostBtn" onClick={copyBase} disabled={!baseMatches.length}>Copier la formule</button>
          </div>
        )}

        <div className="fields">
          {isCustom && <label className="wide">Client<input value={f.client} onChange={(e) => set({ client: e.target.value })} placeholder="ex. Garage Ben Salah" autoComplete="off" /></label>}
          <label>Constructeur<input value={f.maker} onChange={(e) => set({ maker: e.target.value.toUpperCase() })} /></label>
          <label>Code<input className="mono" value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="ex. LB9A-P" autoComplete="off" /></label>
          <label className="wide">Nom<input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="ex. Blanc cassé du client" /></label>
          <label>Années<input value={f.years} onChange={(e) => set({ years: e.target.value })} placeholder="2014 - 2018" /></label>
          <label>Gamme
            <select value={f.line} onChange={(e) => set({ line: e.target.value })}>
              {Object.values(PAINT_LINES).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label className="wide">HEX de référence (facultatif)
            <span className="hexRow">
              <input type="color" value={shownHex} onChange={(e) => set({ referenceHex: e.target.value.toUpperCase() })} aria-label="Choisir le HEX de référence" />
              <input className="mono" value={f.referenceHex} onChange={(e) => set({ referenceHex: e.target.value.toUpperCase() })} placeholder="Aucune référence" />
            </span>
          </label>
          {isCustom && (
            <label className="full">Note
              <textarea value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="ex. Un peu plus clair que l’original, validé sur carte d’essai le 12/12." />
            </label>
          )}
        </div>

        <div className="shadePreview">
          <span className="swatch" style={{ background: shownHex }} aria-hidden="true" />
          <div>
            <strong className="mono">{shownHex}</strong>
            <span className="muted">{f.referenceHex ? "référence saisie" : "aperçu calculé, approximatif"} · {finishOf(check.recipe)} · {PAINT_LINES[f.line]?.name}</span>
          </div>
        </div>

        <h3 className="codeTitle">Formule : toners et poids</h3>
        <p className="muted">Entrez les poids en grammes, dans n’importe quel volume : seules les proportions comptent, les pourcentages sont calculés.</p>
        <datalist id="toner-codes">{tonerCodes.map((c) => <option key={c} value={c}>{sentenceCase(TONERS[c].name)}</option>)}</datalist>
        <div className="partsWrap">
          <table className="parts shadeParts">
            <thead><tr><th>Toner</th><th>Désignation</th><th className="num">Poids (g)</th><th className="num">%</th><th><span className="srOnly">Retirer</span></th></tr></thead>
            <tbody>
              {f.parts.map((p) => {
                const code = p.code.trim().toUpperCase();
                return (
                  <tr key={p.rid}>
                    <td data-label="Toner"><input className="mono" list="toner-codes" value={p.code} onChange={(e) => setPart(p.rid, { code: e.target.value.toUpperCase() })} placeholder={`${prefix}010`} autoComplete="off" spellCheck="false" aria-label="Code toner" /></td>
                    <td className="tonerName">{TONERS[code] ? sentenceCase(TONERS[code].name) : code ? <span className="warnTxt">inconnu</span> : ""}</td>
                    <td data-label="Poids (g)"><input className="mono num" inputMode="decimal" value={p.grams} onChange={(e) => setPart(p.rid, { grams: e.target.value })} placeholder="0,0" autoComplete="off" aria-label="Poids en grammes" /></td>
                    <td className="num mono" data-label="Part (%)">{check.recipe[code] != null ? fmt(check.recipe[code], 2) : "—"}</td>
                    <td>
                      <button type="button" className="iconBtn" onClick={() => removePart(p.rid)} aria-label="Retirer ce toner">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr><td colSpan="2">Total</td><td className="num mono">{fmt(check.total)} g</td><td className="num mono">{fmt(check.pctSum, 2)}</td><td /></tr></tfoot>
          </table>
        </div>
        <div className="actions"><button type="button" className="ghostBtn" onClick={addPart}>+ Ajouter un toner</button></div>

        {(check.errors.length > 0 || check.warnings.length > 0) && (
          <ul className="issues">
            {check.errors.map((m) => <li key={m} className="errTxt">{m}</li>)}
            {check.warnings.map((m) => <li key={m} className="warnTxt">{m}</li>)}
          </ul>
        )}

        <div className="actions shadeActions">
          <button type="button" className="primaryBtn" onClick={save} disabled={saving || !check.ok}>
            {saving ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Enregistrer la nuance"}
          </button>
          {editing && <button type="button" className="ghostBtn" onClick={remove} disabled={saving}>Supprimer</button>}
        </div>
        {status && <p className={status.type === "ok" ? "okMsg" : "errMsg"} role="status">{status.text}</p>}
      </section>
    </div>
  );
}
