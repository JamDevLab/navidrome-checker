// Copies the extension to .tools/firefox/ with the background entry Firefox needs.
// manifest.json in the repo is for Chrome: Firefox has no extension service workers and wants
// "background.scripts", which Chrome in turn flags as an MV2-only key.
// Usage: node tools/build-firefox.mjs [outDir] [sourceDir]   (sourceDir: e.g. the unzipped release ZIP)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.resolve(process.argv[2] || path.join(ROOT, ".tools", "firefox"));
const SRC = path.resolve(process.argv[3] || ROOT);

export function firefoxManifest(manifest) {
    const { service_worker, ...rest } = manifest.background;
    return { ...manifest, background: { ...rest, scripts: [service_worker] } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    // OUT is deleted first: never let it be the project or the source folder (or one of their parents).
    if ((ROOT + path.sep).startsWith(OUT + path.sep) || (SRC + path.sep).startsWith(OUT + path.sep)) throw new Error(`Refusing to overwrite ${OUT}`);
    fs.rmSync(OUT, { recursive: true, force: true });
    for (const item of ["_locales", "icons", "src", "LICENSE"]) fs.cpSync(path.join(SRC, item), path.join(OUT, item), { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(SRC, "manifest.json"), "utf8"));
    fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(firefoxManifest(manifest), null, 2) + "\n");
    console.log(`Wrote ${path.relative(ROOT, OUT) || OUT}`);
}
