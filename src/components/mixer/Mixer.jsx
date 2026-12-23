"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { findColors, parseAmount, toGrams, computeFormula } from "@/lib/mixer";
import { fmt } from "@/lib/format";
import { paint } from "@/lib/paint";
import { PAINT_LINES } from "@/data/toners";
import { useAdmin } from "@/lib/useAdmin";
import { mixToRow, mixFromRow, todayISO } from "@/lib/mixes";
import { buildCatalog, fromRow } from "@/lib/catalog";
import { PREFILL_KEY } from "@/components/shade/ShadeForm";
import GuidedPour from "./GuidedPour";
import PotLabel from "./PotLabel";
import OverpourFix from "./OverpourFix";
import AuthPanel from "@/components/auth/AuthPanel";
import Num from "@/components/ui/Num";
import FormulaTable from "./FormulaTable";
import ManualAdd from "./ManualAdd";

const variantLabel = (c) => `${c.custom ? `Perso${c.client ? ` (${c.client})` : ""} · ` : ""}${c.maker} · ${c.name} · ${PAINT_LINES[c.line]?.name ?? "?"}${c.years ? ` · ${c.years}` : ""}`;

const explain = (message = "") => {
  if (/row-level security|permission/i.test(message)) return "ce compte n’est pas autorisé à enregistrer les mélanges";
  if (/kapci_mixes/i.test(message) && /(does not exist|schema cache|relation)/i.test(message)) return "la table kapci_mixes n’existe pas encore : exécutez supabase/kapci_mixes.sql dans Supabase";
  return message || "erreur inconnue";
};

// `mixId` : si présent, le mélange enregistré est chargé pour être modifié.
export default function Mixer({ catalog, mixId = null, justSaved = false, copy = false }) {
  const router = useRouter();
  const auth = useAdmin();
  const { supabase, isAdmin, canImport } = auth;
  const editing = Boolean(mixId) && !copy; // copy : « Refaire », enregistre un nouveau mélange

  const [code, setCode] = useState("");
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("500");
  const [unit, setUnit] = useState("g");
  // Ajouts manuels, rangés par formule pour ne pas se mélanger quand on change de code.
  const [extrasById, setExtrasById] = useState({});

  // Fiche du mélange : client et date de mix.
  const [client, setClient] = useState("");
  const [mixedOn, setMixedOn] = useState("");
  const [snapshot, setSnapshot] = useState(null); // couleur telle qu'elle était lors de l'enregistrement
  const [load, setLoad] = useState(mixId ? "wait" : "idle"); // wait | loading | ok | missing | error
  const [saving, setSaving] = useState(false);
  const [knownClients, setKnownClients] = useState([]);
  const [customColors, setCustomColors] = useState([]); // nuances personnalisées (privées, administrateur seulement)
  const [status, setStatus] = useState(justSaved ? { type: "ok", text: "Mélange enregistré. Vous pouvez le modifier ici à tout moment." } : null);

  // La date du jour est posée côté navigateur (évite un écart d'hydratation).
  useEffect(() => { if (!editing) setMixedOn((d) => d || todayISO()); }, [editing]);

  // Clients déjà enregistrés : proposés en autocomplétion dans le champ Client.
  useEffect(() => {
    if (!supabase || !isAdmin) { setKnownClients([]); return; }
    let cancelled = false;
    supabase.from("kapci_mixes").select("client").order("created_at", { ascending: false }).limit(1000)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setKnownClients([...new Set(data.map((r) => (r.client ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")));
      });
    return () => { cancelled = true; };
  }, [supabase, isAdmin]);

  // Nuances personnalisées : utilisables dans le mixeur comme celles du nuancier.
  useEffect(() => {
    if (!supabase || !isAdmin) { setCustomColors([]); return; }
    let cancelled = false;
    supabase.from("kapci_custom_colors").select("*").then(({ data, error }) => {
      if (cancelled || error || !data) return;
      setCustomColors(buildCatalog(data.map((r) => ({ ...fromRow(r), client: r.client ?? "", custom: true }))));
    });
    return () => { cancelled = true; };
  }, [supabase, isAdmin]);

  // Chargement du mélange à modifier (réservé aux administrateurs).
  useEffect(() => {
    if (!mixId || !supabase || !isAdmin) return;
    let cancelled = false;
    setLoad("loading");
    supabase.from("kapci_mixes").select("*").eq("id", mixId).maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (error) { setLoad("error"); setStatus({ type: "error", text: `Lecture impossible : ${explain(error.message)}.` }); return; }
      if (!data) { setLoad("missing"); return; }
      const mix = mixFromRow(data);
      setSnapshot(mix.color);
      setCode(mix.color.code);
      setVariantId(mix.color.id);
      setQty(String(mix.quantityG).replace(".", ","));
      setUnit("g");
      setClient(mix.client);
      setMixedOn(copy ? todayISO() : mix.mixedOn);
      setExtrasById({ [mix.color.id]: copy ? mix.extras.map((x) => ({ ...x, ref: mix.quantityG })) : mix.extras });
      setLoad("ok");
    });
    return () => { cancelled = true; };
  }, [copy, mixId, supabase, isAdmin]);

  // La couleur enregistrée garde sa formule d'origine, même si le nuancier a changé depuis.
  const pool = useMemo(() => {
    const all = customColors.length ? [...catalog, ...customColors] : catalog;
    return snapshot ? [snapshot, ...all.filter((c) => c.id !== snapshot.id)] : all;
  }, [catalog, customColors, snapshot]);
  const CODES = useMemo(() => [...new Set(pool.map((c) => c.code))].sort(), [pool]);

  const matches = findColors(pool, code);
  const color = matches.find((c) => c.id === variantId) ?? matches[0];
  const totalG = toGrams(parseAmount(qty), unit);
  const formula = color && Number.isFinite(totalG) ? computeFormula(color, totalG) : null;

  // En mode « Refaire », les ajouts repris suivent la nouvelle quantité (ref = quantité d'origine).
  const extras = (color ? extrasById[color.id] ?? [] : []).map(({ ref, ...x }) => (ref && totalG > 0 ? { ...x, grams: (x.grams * totalG) / ref } : x));
  const keepTotal = (k) => {
    setQty(String(Math.round(totalG * k * 100) / 100));
    setUnit("g");
    setExtrasById((m) => ({ ...m, [color.id]: extras.map((x) => ({ ...x, grams: x.grams * k })) }));
  };
  const extrasG = extras.reduce((sum, x) => sum + x.grams, 0);
  const notes = extras.filter((x) => x.note);
  const addExtra = (x) => setExtrasById((m) => ({ ...m, [color.id]: [...(m[color.id] ?? []), x] }));
  const removeExtra = (id) => setExtrasById((m) => ({ ...m, [color.id]: (m[color.id] ?? []).filter((x) => x.id !== id) }));

  let message = null;
  if (code && !matches.length) message = `Le code « ${code} » n’est pas encore dans le nuancier.${canImport ? " Importez sa formule depuis la page Importer." : ""}`;
  else if (color && !(totalG > 0)) message = "Entrez une quantité supérieure à 0.";

  const canSave = Boolean(color && formula && totalG > 0 && mixedOn && isAdmin && !saving);

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const row = mixToRow({ client, mixedOn, color, quantityG: totalG, extras });
      if (editing) {
        const { error } = await supabase.from("kapci_mixes").update(row).eq("id", mixId);
        if (error) throw new Error(error.message);
        setStatus({ type: "ok", text: "Modifications enregistrées." });
      } else {
        const { data, error } = await supabase.from("kapci_mixes").insert(row).select("id").single();
        if (error) throw new Error(error.message);
        router.push(`/mixes/${data.id}?saved=1`);
      }
    } catch (e) {
      setStatus({ type: "error", text: `Enregistrement impossible : ${explain(e.message)}.` });
    } finally {
      setSaving(false);
    }
  };

  // Crée une nuance personnalisée à partir de ce mélange : formule + ajouts, poids additionnés par toner.
  const saveAsShade = () => {
    const grams = new Map();
    formula.rows.forEach((r) => grams.set(r.code, (grams.get(r.code) ?? 0) + r.grams));
    extras.forEach((x) => grams.set(x.code, (grams.get(x.code) ?? 0) + x.grams));
    const who = client.trim();
    const prefill = {
      client: who, maker: color.maker, code: color.code, name: who ? `${color.name} (${who})` : color.name,
      line: color.line, years: color.years ?? "", referenceHex: color.referenceHex ?? "",
      parts: [...grams].map(([code, g]) => ({ code, grams: String(Math.round(g * 100) / 100) })),
    };
    try { sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill)); } catch {}
    router.push("/nuances/nouvelle?prefill=1");
  };

  const remove = async () => {
    if (!confirm("Supprimer définitivement ce mélange ?")) return;
    setSaving(true);
    const { error } = await supabase.from("kapci_mixes").delete().eq("id", mixId);
    if (error) {
      setStatus({ type: "error", text: `Suppression impossible : ${explain(error.message)}.` });
      setSaving(false);
      return;
    }
    router.push("/mixes");
    router.refresh();
  };

  // Page de modification : tant que le mélange n'est pas chargé, on n'affiche que l'état de la connexion.
  if (mixId && load !== "ok") {
    return (
      <div className="importer">
        {!isAdmin && <AuthPanel auth={auth} intro="Connectez-vous pour ouvrir et modifier ce mélange." />}
        {isAdmin && load === "missing" && (
          <p className="panel muted">Ce mélange n’existe plus. <Link className="linkBtn" href="/mixes">Retour aux mélanges</Link></p>
        )}
        {isAdmin && load === "error" && status && <p className="errMsg" role="alert">{status.text}</p>}
        {isAdmin && (load === "wait" || load === "loading") && <p className="panel muted">Chargement du mélange…</p>}
      </div>
    );
  }

  return (
    <>
      <section className="mixer" aria-label="Calcul de mélange">
        <div className="mixerHead">
          <h2>{editing ? "Modifier le mélange" : copy ? "Refaire le mélange" : "Formule de mélange"}</h2>
          {mixId ? <Link className="badge" href="/mixes">← Tous les mélanges</Link> : <span className="badge">Calcul en grammes</span>}
        </div>

        <div className="mixInputs">
          <label className="fCode">
            Code couleur
            <input
              list="codes"
              value={code}
              onChange={(e) => { setCode(e.target.value); setVariantId(""); }}
              placeholder={CODES[0] ?? "LB9A"}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
            />
            <datalist id="codes">
              {CODES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </label>
          <label className="fQty">
            Quantité
            <input type="text" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <label className="fUnit">
            Unité
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="g">g</option>
              <option value="kg">kg</option>
            </select>
          </label>
          {matches.length > 1 && (
            <label className="fVariant">
              Variante ({matches.length} formules pour ce code)
              <select value={color.id} onChange={(e) => setVariantId(e.target.value)}>
                {matches.map((c) => <option key={c.id} value={c.id}>{variantLabel(c)}</option>)}
              </select>
            </label>
          )}
        </div>

        <div className="mixInputs mixMeta">
          <label>
            Client
            <input list="clients" value={client} onChange={(e) => setClient(e.target.value)} placeholder="ex. Garage Ben Salah" autoComplete="off" />
            <datalist id="clients">
              {knownClients.map((c) => <option key={c} value={c} />)}
            </datalist>
          </label>
          <label>
            Date de mix
            <input type="date" value={mixedOn} onChange={(e) => setMixedOn(e.target.value)} />
          </label>
        </div>

        {isAdmin && client.trim() && (
          <p className="hint clientLink">
            <Link className="linkBtn" href={`/mixes?q=${encodeURIComponent(client.trim())}`}>Voir les mélanges de « {client.trim()} »</Link>
          </p>
        )}

        {!pool.length && canImport && (
          <p className="hint">Le nuancier est vide. <Link className="linkBtn" href="/import">Importez vos formules Kapci</Link> pour commencer.</p>
        )}
        {pool.length > 0 && !code && (
          <p className="hint">Entrez un code, par exemple <button type="button" className="linkBtn" onClick={() => setCode(CODES[0])}>{CODES[0]}</button>, pour afficher la formule.</p>
        )}
        {message && <p className="alert" role="alert">{message}</p>}

        {formula && (
          <div className="result">
            <div className="resultHead">
              <span className="dot" style={paint(color, 50)} aria-hidden="true" />
              <div className="resultTitle">
                <strong>{color.name}</strong>
                <span className="resultMeta">
                  <span>{color.code}</span>
                  <span>{color.maker}</span>
                  <span>{color.finish}</span>
                  <span className="lineTag">{formula.line.name}</span>
                  {color.custom && <span className="lineTag">Perso{color.client ? ` · ${color.client}` : ""}</span>}
                </span>
              </div>
              <div className="resultTotal">
                <span className="big-num"><Num value={totalG + extrasG} /></span>
                <span className="unit">grammes au total</span>
              </div>
            </div>

            <GuidedPour key={`g-${color.id}-${totalG}-${extras.map((x) => x.id).join()}`} rows={formula.rows} extras={extras} onKeep={keepTotal} />

            <FormulaTable rows={formula.rows} extras={extras} totalG={totalG} onRemove={removeExtra} />
            {extrasG > 0 && (
              <p className="splitNote">Dont {fmt(extrasG)} g d’ajouts manuels (formule Kapci : {fmt(totalG)} g).</p>
            )}

            {notes.length > 0 && (
              <div className="clientNotes">
                <h3>Notes pour le client</h3>
                <ul>
                  {notes.map((x) => (
                    <li key={x.id}><span className="mono">{x.code}</span><span>{x.note}</span></li>
                  ))}
                </ul>
              </div>
            )}

            <OverpourFix
              key={`${color.id}-${totalG}-${extras.map((x) => x.id).join()}`}
              rows={formula.rows}
              extras={extras}
              onKeep={keepTotal}
            />

            <ManualAdd onAdd={addExtra} />

            <div className="saveBar">
              <div className="saveText">
                <h3>{editing ? "Enregistrer les modifications" : "Enregistrer ce mélange"}</h3>
                <p>
                  Client{client.trim() ? <> : <strong>{client.trim()}</strong></> : " non renseigné"}, date de mix {mixedOn ? new Date(`${mixedOn}T00:00:00`).toLocaleDateString("fr-FR") : "—"}, {fmt(totalG)} g, {extras.length} ajout{extras.length > 1 ? "s" : ""} manuel{extras.length > 1 ? "s" : ""}.
                  {" "}Modifiable à tout moment depuis « Mélanges ».
                </p>
              </div>
              <div className="actions">
                <button type="button" className="primaryBtn" onClick={save} disabled={!canSave}>
                  {saving ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Enregistrer le mélange"}
                </button>
                {isAdmin && <button type="button" className="ghostBtn" onClick={saveAsShade} disabled={saving}>Enregistrer comme nuance du client</button>}
                <PotLabel client={client.trim()} color={color} line={formula.line.name} date={mixedOn} total={totalG + extrasG} />
                {editing && <button type="button" className="ghostBtn" onClick={remove} disabled={saving}>Supprimer</button>}
              </div>
              {!isAdmin && <p className="manualErr">{supabase ? "Connectez-vous ci-dessous pour enregistrer." : "Supabase n’est pas configuré."}</p>}
              {status && <p className={status.type === "ok" ? "okMsg" : "errMsg"} role="status">{status.text}</p>}
            </div>

            <p className="note">Formule officielle Kapci ramenée à la quantité demandée. Vérifiez la teinte sur une carte d’essai avant application.</p>
          </div>
        )}
      </section>
      {!isAdmin && <AuthPanel auth={auth} />}
    </>
  );
}
