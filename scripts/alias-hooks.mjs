import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const isFile = (p) => existsSync(p) && statSync(p).isFile();

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const base = path.join(SRC, specifier.slice(2));
    const hit = [base, `${base}.js`, `${base}.jsx`, path.join(base, "index.js")].find(isFile);
    if (hit) return next(pathToFileURL(hit).href, context);
  }
  return next(specifier, context);
}

// Les .js de src/ utilisent la syntaxe ESM sans "type": "module" dans package.json.
export async function load(url, context, next) {
  if (url.startsWith("file:") && url.includes("/src/") && url.endsWith(".js")) {
    return next(url, { ...context, format: "module" });
  }
  return next(url, context);
}
