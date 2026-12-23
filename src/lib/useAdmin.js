"use client";

import { useEffect, useState } from "react";
import { toEmail } from "@/lib/username";
import { getSupabase } from "@/lib/supabase";

// Session Supabase + droit d'écriture (compte listé dans `kapci_admins`).
export function useAdmin() {
  const supabase = getSupabase();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState({ uid: null, role: null });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMsg, setAuthMsg] = useState(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !session) return;
    let cancelled = false;
    const uid = session.user.id;
    supabase.from("kapci_admins").select("*").eq("user_id", uid).maybeSingle()
      .then(({ data }) => { if (!cancelled) setAccount({ uid, role: data ? data.role || "admin" : null }); });
    return () => { cancelled = true; };
  }, [supabase, session]);

  // isAdmin : compte associé ou admin (mélanges, perso). canImport : admin seul.
  const role = session && account.uid === session.user.id ? account.role : undefined;
  const isAdmin = Boolean(role);
  const canImport = role === "admin";
  const loading = !ready || Boolean(session && role === undefined);

  const signIn = async (e) => {
    e?.preventDefault();
    setSigningIn(true);
    setAuthMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: toEmail(email), password });
    if (error) setAuthMsg("Connexion refusée : nom ou mot de passe incorrect.");
    else setPassword("");
    setSigningIn(false);
  };
  const signOut = () => supabase.auth.signOut();

  return { supabase, session, ready, loading, isAdmin, canImport, email, setEmail, password, setPassword, authMsg, signingIn, signIn, signOut };
}
