"use client";

import { useState } from "react";
import { useAdmin } from "@/lib/useAdmin";
import styles from "./UserMenu.module.css";

// Profil connecté et déconnexion, affichés dans l'en-tête de toutes les pages.
export default function UserMenu() {
  const { session, loading, isAdmin, canImport, signOut } = useAdmin();
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!session) return null;

  const { user } = session;
  const name = user.user_metadata?.name?.trim() || user.email?.split("@")[0] || "Mon compte";
  const role = loading ? "Connecté" : canImport ? "Administrateur" : isAdmin ? "Membre" : "Non autorisé";

  const logout = async () => {
    setLeaving(true);
    setFailed(false);
    const { error } = await signOut();
    if (error) {
      setFailed(true);
      setLeaving(false);
      return;
    }
    // Rechargement complet : aucune donnée client ne reste affichée après la déconnexion.
    window.location.assign("/");
  };

  return (
    <div className={styles.account} data-account>
      <span className={styles.avatar} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
      <p className={styles.who} title={name}>
        <strong>{name}</strong>
        <small>{role}</small>
      </p>
      <button type="button" className={styles.logout} onClick={logout} disabled={leaving}>
        <svg className={styles.icon} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
        {leaving ? "Patientez…" : "Déconnexion"}
      </button>
      {failed && <p className={styles.error} role="alert">Déconnexion impossible. Vérifiez la connexion internet, puis réessayez.</p>}
    </div>
  );
}
