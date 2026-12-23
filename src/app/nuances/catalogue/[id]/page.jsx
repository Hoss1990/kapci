import AdminOnly from "@/components/auth/AdminOnly";
import Header from "@/components/layout/Header";
import ShadeForm from "@/components/shade/ShadeForm";

export const metadata = { title: "Modifier une nuance du nuancier – Kapci" };
export const dynamic = "force-dynamic";

export default async function EditCatalogShadePage({ params }) {
  const { id } = await params;
  return (
    <main>
      <Header current="home" eyebrow="Nuancier" title="Modifier une nuance." lead="Corrigez le nom, les années, la gamme ou la formule d’une nuance du nuancier public." />
      <AdminOnly><ShadeForm mode="catalog" shadeId={id} /></AdminOnly>
    </main>
  );
}
