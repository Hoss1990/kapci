"use client";

import { useAdmin } from "@/lib/useAdmin";
import AuthPanel from "./AuthPanel";

export default function AdminOnly({ children }) {
  const auth = useAdmin();
  if (auth.canImport) return children;
  return (
    <div className="importer">
      {auth.loading ? <p className="panel muted">Chargement…</p>
        : !auth.session ? <AuthPanel auth={auth} intro="Cette page est réservée à l’administrateur." />
        : <p className="panel muted">Page réservée à l’administrateur. <button type="button" className="linkBtn" onClick={auth.signOut}>Se déconnecter</button></p>}
    </div>
  );
}
