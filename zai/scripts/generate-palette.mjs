// Writes src/styles/palette.css from scripts/palette.mjs. With --check, fails if the file is stale.
import { readFileSync, writeFileSync } from "node:fs";
import { paletteCss } from "./palette.mjs";

const target = new URL("../src/styles/palette.css", import.meta.url);
const css = paletteCss();

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(target, "utf8");
  } catch {
    // A missing file is stale.
  }
  if (current !== css) {
    console.error("src/styles/palette.css is out of date. Run `pnpm palette`.");
    process.exit(1);
  }
  console.log("palette.css is up to date.");
} else {
  writeFileSync(target, css);
  console.log("Wrote src/styles/palette.css.");
}
