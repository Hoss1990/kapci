export const fmt = (n, digits = 1) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// « TRANSPARENT BLUISH GREEN » -> « Transparent bluish green »
export const sentenceCase = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
