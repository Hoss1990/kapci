// Simule l'aspect de la finition ; `pos` (0–100) déplace la lumière.
export function paint(color, pos) {
  const band = `linear-gradient(115deg, transparent calc(${pos}% - 22%), rgba(255,255,255,.5) ${pos}%, transparent calc(${pos}% + 22%))`;
  const grain = "radial-gradient(rgba(255,255,255,.55) .6px, transparent 1.1px) 0 0/5px 5px, radial-gradient(rgba(0,0,0,.28) .6px, transparent 1.1px) 2px 3px/7px 7px";
  const pearl = `conic-gradient(from ${pos * 3.6}deg at 60% 40%, rgba(255,255,255,.28), rgba(120,170,255,.22), rgba(255,200,150,.22), rgba(255,255,255,.28))`;
  const layers = {
    Unie: [band],
    "Métallisée": [band, grain],
    "Nacrée": [band, pearl],
    Mate: ["linear-gradient(160deg, rgba(255,255,255,.08), rgba(0,0,0,.12))"],
  }[color.finish];
  return { backgroundColor: color.hex, backgroundImage: layers.join(", ") };
}
