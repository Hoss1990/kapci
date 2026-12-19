import Header from "@/components/layout/Header";
import MixList from "@/components/mixes/MixList";

export const metadata = { title: "Mélanges enregistrés – Kapci" };

// `searchParams` est une Promesse dans Next 15 ; `await` fonctionne aussi dans Next 14.
export default async function MixesPage({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const q = typeof sp.q === "string" ? sp.q : "";
  return (
    <main>
      <Header
        current="mixes"
        eyebrow="Historique des mélanges"
        title="Vos mélanges, par client."
        lead="Retrouvez chaque mélange enregistré avec son client et sa date de mix, et modifiez-le quand vous voulez."
      />
      <MixList initialQuery={q} />
    </main>
  );
}
