import Header from "@/components/layout/Header";
import ShadeForm from "@/components/shade/ShadeForm";
import { loadCatalog } from "@/lib/catalogData";

export const metadata = { title: "Modifier une nuance – Kapci" };
export const dynamic = "force-dynamic";

export default async function EditShadePage({ params, searchParams }) {
  const { id } = await params;
  const sp = (await searchParams) ?? {};
  const { catalog } = await loadCatalog();
  return (
    <main>
      <Header current="nuances" eyebrow="Nuance personnalisée" title="Modifier la nuance." lead="Changez le client, les champs ou les poids des toners, puis enregistrez." />
      <ShadeForm mode="custom" shadeId={id} catalog={catalog} justSaved={sp.saved === "1"} />
    </main>
  );
}
