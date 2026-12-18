import { createClient } from "@supabase/supabase-js";
import { COLORS } from "@/data/colors";
import { RECIPES } from "@/data/recipes";
import { SUPABASE_URL, SUPABASE_KEY, supabaseConfigured } from "@/lib/supabase";
import { buildCatalog, fromRow } from "@/lib/catalog";

// Secours : les fichiers colors.js / recipes.js (aussi utilisés pour amorcer la base).
const staticColors = () => COLORS.map((c) => ({ ...c, recipe: RECIPES[c.id] || {} }));

// Charge le nuancier depuis Supabase (lecture publique). Sans Supabase ou en cas d'erreur,
// on retombe sur les fichiers locaux pour que le site s'affiche toujours.
export async function loadCatalog() {
  if (!supabaseConfigured) return { catalog: buildCatalog(staticColors()), source: "static" };

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.from("kapci_colors").select("*").order("maker").order("code");
  if (error) {
    console.error("Supabase kapci_colors :", error.message);
    return { catalog: buildCatalog(staticColors()), source: "static" };
  }
  return { catalog: buildCatalog(data.map(fromRow)), source: "supabase" };
}
