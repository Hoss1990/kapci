// Manifeste de l'application web (PWA) : permet d'installer Kapci sur téléphone, tablette ou ordinateur.
export default function manifest() {
  return {
    id: "/",
    name: "Kapci – Nuancier & formules de mélange",
    short_name: "Kapci",
    description: "Nuancier de peintures automobiles Kapci et formules de mélange au gramme près.",
    lang: "fr",
    dir: "ltr",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#f5f6f8",
    theme_color: "#f5f6f8",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nuancier", short_name: "Nuancier", url: "/" },
      { name: "Mélanges enregistrés", short_name: "Mélanges", url: "/mixes" },
      { name: "Nuances personnalisées", short_name: "Perso", url: "/nuances" },
    ],
  };
}
