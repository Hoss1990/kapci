import Header from "@/components/layout/Header";
import ShadeList from "@/components/shade/ShadeList";

export const metadata = { title: "Nuances personnalisées – Kapci" };

export default async function ShadesPage({ searchParams }) {
  const sp = (await searchParams) ?? {};
  return (
    <main>
      <Header
        current="nuances"
        eyebrow="Nuances personnalisées"
        title="Vos teintes sur mesure."
        lead="Créez des nuances à part, liées à un client, avec leurs propres toners et pourcentages. Elles restent privées et utilisables dans le mixeur."
      />
      <ShadeList initialQuery={typeof sp.q === "string" ? sp.q : ""} />
    </main>
  );
}
