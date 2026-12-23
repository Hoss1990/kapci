// Connexion par nom : « Sami » devient sami@kapci.local pour Supabase. Une adresse e-mail reste inchangée.
export function toEmail(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (v.includes("@")) return v;
  const slug = v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "").replace(/\.{2,}/g, ".").replace(/^\.|\.$/g, "");
  return slug ? `${slug}@kapci.local` : "";
}
