"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

// Session Supabase + droit d'écriture (compte listé dans `kapci_admins`).
export function useAdmin() {
  const supabase = getSupabase();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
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
    if (!supabase || !session) { setIsAdmin(false); return; }
    let cancelled = false;
    supabase.from("kapci_admins").select("user_id").eq("user_id", session.user.id).maybeSingle()
      .then(({ data }) => { if (!cancelled) setIsAdmin(Boolean(data)); });
    return () => { cancelled = true; };
  }, [supabase, session]);

  const signIn = async (e) => {
    e?.preventDefault();
    setSigningIn(true);
    setAuthMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setAuthMsg("Connexion refusée : e-mail ou mot de passe incorrect.");
    else setPassword("");
    setSigningIn(false);
  };
  const signOut = () => supabase.auth.signOut();

  return { supabase, session, ready, isAdmin, email, setEmail, password, setPassword, authMsg, signingIn, signIn, signOut };
}
