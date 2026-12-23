import NavLinks from "./NavLinks";
import InstallButton from "@/components/pwa/InstallButton";
import UserMenu from "@/components/auth/UserMenu";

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
        <div className="topTools">
          <InstallButton />
          <UserMenu />
        </div>
        <nav className="nav" aria-label="Navigation">
          <NavLinks current={current} />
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
