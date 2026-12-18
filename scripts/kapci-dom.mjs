// Fonctions exécutées DANS la page Kapci Mix (via page.evaluate). Elles doivent rester
// autonomes : aucune référence à une variable ou un import du fichier.
//
// Principe : on ne dépend ni des balises ni des classes CSS du site. On repère les lignes
// de résultats par leur texte (gamme Kapcibase/Kapcicryl + date AAAA-MM-JJ) et les toners
// par leurs codes (B010, C650…).

export function PAGE_FN(mode) {
  const norm = (s) => (s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  const txt = (e) => e.innerText || "";
  const hasText = (e) => !!txt(e).trim();
  const blockish = (e) => !String(getComputedStyle(e).display).startsWith("inline");

  // « Cellules » d'un conteneur : éléments feuilles qui portent du texte, dans l'ordre du DOM.
  // Les enfants inline (<span>(Y.L)</span>) restent dans la cellule de leur parent.
  const cellsOf = (root) => {
    const out = [];
    const marked = [];
    for (const e of root.querySelectorAll("*")) {
      if (!hasText(e)) continue;
      if (e.parentElement && e.parentElement.closest("[data-kleaf]")) continue;
      if ([...e.children].some((c) => hasText(c) && blockish(c))) continue;
      e.setAttribute("data-kleaf", "1");
      marked.push(e);
      out.push(norm(txt(e)));
    }
    marked.forEach((e) => e.removeAttribute("data-kleaf"));
    return out;
  };

  if (mode === "rows") {
    const RE_LINE = /kapci\s*(?:base|cryl)\s*6[67]0/i;
    const RE_DATE = /\d{4}-\d{2}-\d{2}/;
    const isRow = (e) => { const t = txt(e); return RE_LINE.test(t) && RE_DATE.test(t); };
    document.querySelectorAll("[data-kscrape]").forEach((e) => e.removeAttribute("data-kscrape"));
    const found = [];
    for (const e of document.body.querySelectorAll("*")) {
      if (!isRow(e) || [...e.children].some(isRow)) continue;
      const cells = cellsOf(e);
      if (cells.length < 4) continue;
      e.setAttribute("data-kscrape", String(found.length));
      found.push({ i: found.length, cells });
    }
    return found;
  }

  if (mode === "formula") {
    const all = cellsOf(document.body);
    const h = all.findIndex((t) => /^toner name$/i.test(t));
    if (h < 0) return null;
    const CODE = /^[BC]\d{3,4}[A-Z]?$/i;
    const NUM = /^\d[\d.,]*$/;
    const rows = [];
    for (let i = h + 1; i < all.length; i++) {
      if (!CODE.test(all[i])) continue;
      let j = i + 1;
      const name = NUM.test(all[j] || "") ? "" : all[j++] || "";
      if (NUM.test(all[j] || "") && NUM.test(all[j + 1] || "")) rows.push([all[i], name, all[j], all[j + 1]]);
    }
    return rows;
  }

  if (mode === "close") {
    const title = [...document.querySelectorAll("*")].find((e) => !e.children.length && norm(e.textContent) === "Formula");
    let n = title;
    for (let k = 0; k < 4 && n && n.parentElement; k++) {
      n = n.parentElement;
      const c = [...n.querySelectorAll("button, [role='button'], svg, i, [class*='close' i]")];
      if (c.length) {
        const t = c[c.length - 1];
        (t.closest("button, [role='button']") || t).dispatchEvent(new MouseEvent("click", { bubbles: true }));
        return true;
      }
    }
    return false;
  }
  return null;
}
