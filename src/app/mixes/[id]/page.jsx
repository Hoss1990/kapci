import Header from "@/components/layout/Header";
import Mixer from "@/components/mixer/Mixer";
import { loadCatalog } from "@/lib/catalogData";

export const metadata = { title: "Modifier un mélange – Kapci" };
export const dynamic = "force-dynamic";

// `params` et `searchParams` sont des Promesses dans Next 15 ; `await` fonctionne aussi dans Next 14.
export default async function EditMixPage({ params, searchParams }) {
  const { id } = await params;
  const sp = (await searchParams) ?? {};
  const { catalog } = await loadCatalog();
  const copy = sp.refaire === "1";
  return (
    <main>
      <Header
        current="mixes"
        eyebrow="Mélange enregistré"
        title={copy ? "Refaire le mélange." : "Modifier le mélange."}
        lead="Changez le client, la date de mix, la quantité ou les ajouts, puis enregistrez."
      />
      <Mixer key={`${id}-${copy}`} copy={copy} catalog={catalog} mixId={id} justSaved={sp.saved === "1"} />
    </main>
  );
}
