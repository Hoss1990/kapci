import { promises as fs } from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// Écrit colors.js et recipes.js dans src/data/. Uniquement en local (npm run dev).
export async function POST(request) {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Enregistrement disponible uniquement en mode développement (npm run dev)." }, { status: 403 });
  }
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Requête invalide." }, { status: 400 }); }
  const { colors, recipes } = body ?? {};
  if (typeof colors !== "string" || typeof recipes !== "string"
      || !colors.includes("export const COLORS") || !recipes.includes("export const RECIPES")) {
    return Response.json({ error: "Contenu des fichiers invalide." }, { status: 400 });
  }
  try {
    const dir = path.join(process.cwd(), "src", "data");
    await fs.writeFile(path.join(dir, "colors.js"), colors, "utf8");
    await fs.writeFile(path.join(dir, "recipes.js"), recipes, "utf8");
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: `Écriture impossible : ${e.message}` }, { status: 500 });
  }
}
