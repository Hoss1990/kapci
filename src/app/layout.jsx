import { Hanken_Grotesk, IBM_Plex_Mono, Fraunces } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/pwa/PwaRegister";

const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata = {
  title: "Kapci – Nuancier de peintures automobiles",
  description: "Recherchez et référencez les teintes de peinture automobile Kapci par code, famille, finition ou constructeur.",
  applicationName: "Kapci",
  appleWebApp: { capable: true, title: "Kapci", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f3ef",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${body.variable} ${mono.variable} ${display.variable}`}>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
