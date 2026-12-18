import Header from "@/components/layout/Header";
import Mixer from "@/components/mixer/Mixer";
import Catalog from "@/components/catalog/Catalog";

export default function Page() {
  return (
    <main>
      <Header />
      <Mixer />
      <Catalog />
    </main>
  );
}
