import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/pwa/PwaRegister";

const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Inter_Tight({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });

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
  themeColor: "#f5f6f8",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${body.variable} ${display.variable}`}>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
