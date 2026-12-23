"use client";

import Link from "next/link";
import { useAdmin } from "@/lib/useAdmin";

export default function NavLinks({ current }) {
  const { isAdmin, canImport } = useAdmin();
  const links = [
    ["home", "/", "Nuancier", true],
    ["references", "/references", "Références", true],
    ["mixes", "/mixes", "Mélanges", isAdmin],
    ["nuances", "/nuances", "Perso", isAdmin],
    ["import", "/import", "Importer", canImport],
  ];
  return links.filter((l) => l[3]).map(([id, href, label]) => (
    <Link key={id} href={href} aria-current={current === id ? "page" : undefined}>{label}</Link>
  ));
}
