import Header from "@/components/layout/Header";
import ShadeForm from "@/components/shade/ShadeForm";
import { loadCatalog } from "@/lib/catalogData";

export const metadata = { title: "Nouvelle nuance – Kapci" };
export const dynamic = "force-dynamic";

export default async function NewShadePage({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const { catalog } = await loadCatalog();
  const baseColor = typeof sp.base === "string" ? catalog.find((c) => c.id === sp.base) ?? null : null;
  return (
    <main>
      <Header
        current="nuances"
        eyebrow="Nuance personnalisée"
        title="Créer une nuance."
        lead="Remplissez les champs et les toners, ou partez d’une formule du nuancier pour l’ajuster."
      />
      <ShadeForm mode="custom" catalog={catalog} baseColor={baseColor} prefill={sp.prefill === "1"} />
    </main>
  );
}
