import { createClient } from "@supabase/supabase-js";
import { toEmail } from "@/lib/username";

export const dynamic = "force-dynamic";

const fail = (error, status) => Response.json({ error }, { status });

// La clé service_role reste sur le serveur. Seul un compte « admin » connecté passe.
async function requireAdmin(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { denied: fail("Variable SUPABASE_SERVICE_ROLE_KEY absente sur le serveur.", 500) };
  if (key.startsWith("sb_publishable_")) return { denied: fail("SUPABASE_SERVICE_ROLE_KEY contient la clé publique : mettez la Secret key (sb_secret_…), puis relancez le serveur.", 500) };
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  const user = token ? (await db.auth.getUser(token)).data?.user : null;
  if (!user) return { denied: fail("Connectez-vous.", 401) };
  const { data: row, error } = await db.from("kapci_admins").select("*").eq("user_id", user.id).maybeSingle();
  if (error) return { denied: fail(`Lecture de kapci_admins impossible : ${error.message}`, 500) };
  if (!row) return { denied: fail("Le serveur ne trouve pas votre compte : vérifiez que SUPABASE_SERVICE_ROLE_KEY est la Secret key de ce projet.", 403) };
  if (!row.role) return { denied: fail("La colonne role n’existe pas : exécutez supabase/kapci_roles.sql dans Supabase.", 500) };
  if (row.role !== "admin") return { denied: fail("Réservé à l’administrateur.", 403) };
  return { db, me: user.id };
}

export async function GET(request) {
  const { db, me, denied } = await requireAdmin(request);
  if (denied) return denied;
  const { data, error } = await db.from("kapci_admins").select("user_id, role");
  if (error) return fail(error.message, 500);
  const users = await Promise.all(data.map(async (r) => {
    const user = (await db.auth.admin.getUserById(r.user_id)).data?.user;
    return { id: r.user_id, role: r.role, name: user?.user_metadata?.name ?? user?.email ?? r.user_id, me: r.user_id === me };
  }));
  return Response.json({ users });
}

export async function POST(request) {
  const { db, denied } = await requireAdmin(request);
  if (denied) return denied;
  const { name, password, role } = await request.json().catch(() => ({}));
  const email = toEmail(name);
  if (!email) return fail("Nom invalide : utilisez des lettres latines ou des chiffres.", 400);
  if (typeof password !== "string" || password.length < 8) return fail("Mot de passe : 8 caractères minimum.", 400);
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: name.trim() } });
  if (error) return fail(/already|exists/i.test(error.message) ? "Ce nom est déjà pris." : error.message, 400);
  const added = await db.from("kapci_admins").insert({ user_id: data.user.id, role: role === "admin" ? "admin" : "membre" });
  if (added.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return fail(added.error.message, 500);
  }
  return Response.json({ ok: true });
}

export async function DELETE(request) {
  const { db, me, denied } = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await request.json().catch(() => ({}));
  if (!id || id === me) return fail("Vous ne pouvez pas supprimer votre propre compte.", 400);
  const removed = await db.from("kapci_admins").delete().eq("user_id", id);
  if (removed.error) return fail(removed.error.message, 500);
  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return fail(`Accès retiré, mais compte non supprimé : ${error.message}`, 500);
  return Response.json({ ok: true });
}