import Header from "@/components/layout/Header";
import References from "@/components/references/References";

export const metadata = { title: "Références 670 et 660 – Kapci" };

export default function ReferencesPage() {
  return (
    <main>
      <Header current="references" eyebrow="Références publiques" title="Bases Kapci 670 et 660." lead="Retrouvez un toner par son code ou son nom." />
      <References />
    </main>
  );
}
