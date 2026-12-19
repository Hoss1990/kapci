import Link from "next/link";
import InstallButton from "@/components/pwa/InstallButton";

export default function Header({
  current = "home",
  eyebrow = "Nuancier & formules de mélange",
  title = "La teinte exacte, au gramme près.",
  lead = "Entrez un code couleur et une quantité pour obtenir la formule, ou parcourez le nuancier.",
}) {
  return (
    <header className={`top${current === "home" ? " topHome" : ""}`}>
      <div className="topBar">
        <div className="brand">
          <span className="mark" aria-hidden="true">K</span>
          <span className="brandName">Kapci</span>
        </div>
        <nav className="nav" aria-label="Navigation">
          <Link href="/" aria-current={current === "home" ? "page" : undefined}>Nuancier</Link>
          <Link href="/mixes" aria-current={current === "mixes" ? "page" : undefined}>Mélanges</Link>
          <Link href="/nuances" aria-current={current === "nuances" ? "page" : undefined} title="Nuances personnalisées">Perso</Link>
          <Link href="/import" aria-current={current === "import" ? "page" : undefined}>Importer</Link>
          <InstallButton />
        </nav>
      </div>
      <div className="heroText">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </div>
    </header>
  );
}
