"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { fmt } from "@/lib/format";

export default function PotLabel({ client, color, line, date, total }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const print = () => {
    document.body.classList.add("printingLabel");
    window.addEventListener("afterprint", () => document.body.classList.remove("printingLabel"), { once: true });
    window.print();
  };

  return (
    <>
      <button type="button" className="ghostBtn" onClick={print}>Imprimer l’étiquette</button>
      {mounted && createPortal(
        <div className="potLabel">
          <span>{client || "Client : ____________"}</span>
          <strong>{color.code}</strong>
          <span>{color.name}, {color.maker}</span>
          <span>{line}</span>
          <span>{date ? new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR") : ""} : {fmt(total)} g</span>
        </div>,
        document.body
      )}
    </>
  );
}
