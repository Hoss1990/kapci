// Extrait du « Catalogue des codes KAPCI » (PDF) : code|désignation|français
const rows = (text) => text.trim().split("\n").map((l) => { const [code, name, fr] = l.split("|"); return { code, name, fr }; });

export const REFERENCES = {
  "670": rows(`
B0100|Binder|Additif
B390/4|Mixing Black|Noir de mélange
B392/4|Black|Noir
B220|Opaque Light Yellow|Jaune opaque clair
B222|Bright Reddish Yellow|Jaune rougeâtre vif
B223|Opaque Reddish Yellow|Jaune rougeâtre opaque
B229|Opaque Bright Yellow|Jaune vif opaque
B230|Oxide Yellow|Jaune oxyde
B632|Transparent Oxide Red|Rouge oxyde transparent
B640|Opaque Orange Red|Rouge orangé opaque
B641|Transparent Bright Red|Rouge vif transparent
B650|Oxide Red|Rouge oxyde
B655|Brilliant Red|Rouge brillant
B656|Opaque Ultra Bright Red|Rouge ultra vif opaque
B760|Transparent Bluish Green|Vert bleuté transparent
B910|Pearl White Extra Fine|Nacré blanc extra-fin
B915|Pearl White Fine Sparkling|Nacré blanc fin scintillant
B920|Pearl Blue Medium Coarse|Nacré bleu moyen/gros
B925|Pearl Blue Fine|Nacré bleu fin
B930|Pearl Light Gold Medium Coarse|Nacré or clair moyen/gros
B935|Pearl Yellow Gold Medium Coarse|Nacré or jaune moyen/gros
B940|Pearl Yellowish Red Medium Coarse|Nacré rouge jaunâtre moyen/gros
B942|Pearl Red Fine|Nacré rouge fin
B945|Pearl Copper Medium Coarse|Nacré cuivre moyen/gros
B946|Pearl Copper Fine|Nacré cuivre fin
B970|Pearl Bright Green Coarse|Nacré vert vif gros
B975|Pearl Green Medium Coarse|Nacré vert moyen/gros
B976|Pearl Bluish Green Medium Coarse|Nacré vert bleuté moyen/gros
B977|Pearl Blue Green Medium Coarse|Nacré bleu-vert moyen/gros
B979|Pearl Graphite Black Fine|Nacré noir graphite fin`),
  "660": rows(`
C220|Opaque Light Yellow|Jaune opaque clair
C223|Opaque Reddish Yellow|Jaune rougeâtre opaque
C225|Transparent Greenish Yellow|Jaune verdâtre transparent
C226|Transparent Oxide Yellow|Jaune oxyde transparent
C227|Transparent Bright Yellow|Jaune vif transparent
C229|Bright Yellow|Jaune vif
C230/4|Oxide Yellow|Jaune oxyde
C390/4|Mixing Black|Noir de mélange
C392/4|Black|Noir
C632|Transparent Oxide Red|Rouge oxyde transparent
C640/4|Opaque Orange Red|Rouge orangé opaque
C641|Transparent Bright Red|Rouge vif transparent
C650/4|Oxide Red|Rouge oxyde
C653/4|Transparent Pink|Rose transparent
C655|Transparent Maroon|Marron rouge transparent
C657|Transparent Red Brown|Brun rouge transparent
C760|Transparent Bluish Green|Vert bleuté transparent`),
};
