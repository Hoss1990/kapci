import { createClient } from "@supabase/supabase-js";
import { COLORS } from "@/data/colors";
import { RECIPES } from "@/data/recipes";
import { SUPABASE_URL, SUPABASE_KEY, supabaseConfigured } from "@/lib/supabase";
import { buildCatalog, fromRow } from "@/lib/catalog";
import { prepareColors } from "@/lib/dataQuality";

// Secours : les fichiers colors.js / recipes.js (aussi utilisés pour amorcer la base).
const staticColors = () => COLORS.map((c) => ({ ...c, recipe: RECIPES[c.id] || {} }));

// Nettoie et contrôle les teintes, signale les anomalies dans les logs serveur, puis construit le nuancier.
function finalize(colors, source) {
  const prepared = prepareColors(colors);
  for (const c of prepared) {
    if (c.warnings.length) console.warn(`[Kapci] ${c.maker} ${c.code} (${c.id}) : ${c.warnings.join(" ; ")}`);
  }
  return { catalog: buildCatalog(prepared), source };
}

// Charge le nuancier depuis Supabase (lecture publique). Sans Supabase ou en cas d'erreur,
// on retombe sur les fichiers locaux pour que le site s'affiche toujours.
export async function loadCatalog() {
  if (!supabaseConfigured) return finalize(staticColors(), "static");

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("kapci_colors").select("*").order("maker").order("code");
    if (error) throw new Error(error.message);
    if (!data?.length) return finalize(staticColors(), "static");
    return finalize(data.map(fromRow), "supabase");
  } catch (e) {
    console.error("Supabase kapci_colors :", e.message);
    return finalize(staticColors(), "static");
  }
}
