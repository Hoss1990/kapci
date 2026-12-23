import AdminOnly from "@/components/auth/AdminOnly";
import Users from "@/components/import/Users";
import Header from "@/components/layout/Header";
import Importer from "@/components/import/Importer";
import { loadCatalog } from "@/lib/catalogData";

export const metadata = { title: "Importer des formules – Kapci" };
export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const { catalog, source } = await loadCatalog();
  return (
    <main>
      <Header
        current="import"
        eyebrow="Import des formules officielles"
        title="Collez, vérifiez, ajoutez."
        lead="Collez les formules copiées sur kapcimix.com. Les pourcentages sont calculés et le total est vérifié, puis les formules sont enregistrées dans la base."
      />
      <AdminOnly><Users /><Importer catalog={catalog} source={source} /></AdminOnly>
    </main>
  );
}
