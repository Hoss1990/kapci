"use client";

// Bloc de connexion administrateur, partagé par le mixeur et la liste des mélanges.
export default function AuthPanel({ auth, title = "Connexion", intro }) {
  const { supabase, session, isAdmin, email, setEmail, password, setPassword, authMsg, signingIn, signIn, signOut } = auth;

  return (
    <section className="panel authPanel" aria-labelledby="auth-title">
      <h2 id="auth-title" className="sectionTitle">{title}</h2>
      {!supabase ? (
        <p className="errMsg">Supabase n’est pas configuré (variables <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> absentes) : l’enregistrement des mélanges est impossible.</p>
      ) : session ? (
        <>
          <p className="muted">Connecté : <strong>{session.user.user_metadata?.name ?? session.user.email}</strong>{isAdmin ? " · accès à l’enregistrement" : " · compte non autorisé"}</p>
          {!isAdmin && <p className="errMsg">Ce compte n’est pas dans <code>kapci_admins</code> : demandez à l’administrateur de l’ajouter.</p>}
          <div className="actions"><button type="button" className="ghostBtn" onClick={signOut}>Se déconnecter</button></div>
        </>
      ) : (
        <form onSubmit={signIn}>
          <p className="muted">{intro ?? "Connectez-vous pour enregistrer et retrouver vos mélanges."}</p>
          <div className="fields">
            <label className="wide">Nom ou e-mail<input type="text" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
            <label>Mot de passe<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
          </div>
          <div className="actions"><button type="submit" className="primaryBtn" disabled={signingIn}>{signingIn ? "Connexion…" : "Se connecter"}</button></div>
          {authMsg && <p className="errMsg" role="alert">{authMsg}</p>}
        </form>
      )}
    </section>
  );
}
