// main.ts — hand-in program for SLINGSHOT 9.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier the judge reads, built by the kit's own library.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
// The cover is the first screenshot by name; keep the set at four frames:
// the gate decision, the start grid, the garage and the podium.
const SCREENSHOT_FRAMES = ["1-cover.jpg", "2-start.jpg", "3-garage.jpg", "4-finish.jpg"];
console.log(`Handing in ${SCREENSHOT_FRAMES.length} screenshots, cover first: ${SCREENSHOT_FRAMES[0]}`);
cpSync(join(here, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`SLINGSHOT 9 handed in: game, screenshots and a ${dossier.length}-byte dossier in ${outputDir}`);
