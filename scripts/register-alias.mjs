// Permet d'exécuter hors Next.js les fichiers de src/ qui importent "@/...".
// Usage : node --import ./scripts/register-alias.mjs scripts/scrape-kapci.mjs
import { register } from "node:module";
register("./alias-hooks.mjs", import.meta.url);
