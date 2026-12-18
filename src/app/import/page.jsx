import Header from "@/components/layout/Header";
import Importer from "@/components/import/Importer";

export const metadata = { title: "Importer des formules – Kapci" };

export default function ImportPage() {
  return (
    <main>
      <Header
        current="import"
        eyebrow="Import des formules officielles"
        title="Collez, vérifiez, ajoutez."
        lead="Collez les formules copiées sur kapcimix.com. Les pourcentages sont calculés et le total est vérifié, puis le code pour colors.js et recipes.js est généré."
      />
      <Importer />
    </main>
  );
}
