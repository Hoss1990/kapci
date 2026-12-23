"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "@/lib/useAdmin";

const EMPTY = { name: "", password: "", role: "membre" };

export default function Users() {
  const { session } = useAdmin();
  const token = session?.access_token;
  const [users, setUsers] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (method, body) => {
    const res = await fetch("/api/users", {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ error: `Erreur ${res.status}` }));
    if (!res.ok) throw new Error(data.error);
    return data;
  }, [token]);

  const refresh = useCallback(async () => setUsers((await call("GET")).users), [call]);
  useEffect(() => { if (token) refresh().catch((e) => setMsg({ type: "errMsg", text: e.message })); }, [token, refresh]);

  const run = async (method, body, success) => {
    setBusy(true); setMsg(null);
    try {
      await call(method, body);
      if (method === "POST") setForm(EMPTY);
      setMsg({ type: "okMsg", text: success });
      await refresh();
    } catch (e) {
      setMsg({ type: "errMsg", text: e.message });
    }
    setBusy(false);
  };
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <details className="overpour">
      <summary>Utilisateurs</summary>
      <form onSubmit={(e) => { e.preventDefault(); run("POST", form, `Compte « ${form.name.trim()} » créé.`); }}>
        <div className="fields">
          <label>Nom<input type="text" value={form.name} onChange={set("name")} autoComplete="off" autoCapitalize="none" required /></label>
          <label>Mot de passe<input type="text" value={form.password} onChange={set("password")} autoComplete="off" autoCapitalize="none" minLength={8} required /></label>
          <label>Rôle
            <select value={form.role} onChange={set("role")}>
              <option value="membre">Membre (mélanges, perso)</option>
              <option value="admin">Admin (tout)</option>
            </select>
          </label>
        </div>
        <div className="actions"><button type="submit" className="primaryBtn" disabled={busy}>Ajouter l’utilisateur</button></div>
      </form>
      {msg && <p className={msg.type} role="status">{msg.text}</p>}
      <ul className="mixCards">
        {users?.map((u) => (
          <li key={u.id} className="mixCard">
            <span className="swatch userMark" aria-hidden="true">{u.name.charAt(0).toUpperCase()}</span>
            <div className="mixInfo">
              <strong>{u.name}</strong>
              <span>{u.role === "admin" ? "Admin" : "Membre"}{u.me ? " (vous)" : ""}</span>
            </div>
            {!u.me && (
              <div className="mixActions">
                <button type="button" className="ghostBtn small" disabled={busy} onClick={() => confirm(`Supprimer le compte ${u.name} ?`) && run("DELETE", { id: u.id }, "Compte supprimé.")}>Supprimer</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
