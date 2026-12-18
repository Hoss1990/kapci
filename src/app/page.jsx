import Header from "@/components/layout/Header";
import Mixer from "@/components/mixer/Mixer";
import Catalog from "@/components/catalog/Catalog";
import { loadCatalog } from "@/lib/catalogData";

// Les formules viennent de Supabase : on relit la base à chaque visite.
export const dynamic = "force-dynamic";

export default async function Page() {
  const { catalog } = await loadCatalog();
  return (
    <main>
      <Header />
      <Mixer catalog={catalog} />
      <Catalog catalog={catalog} />
    </main>
  );
}
