/**
 * @file Check gzip budgets for the library entry and the Vite consumer, including its bundled dependencies.
 */
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

const assets = "test/consumer/dist/assets";
const consumer = readdirSync(assets)
  .filter((name) => name.endsWith(".js"))
  .map((name) => `${assets}/${name}`);
if (!consumer.length) throw new Error("Build the consumer before checking bundle sizes.");
const rows: [label: string, files: string[], budget: number][] = [
  ["Library JS", ["dist/index.mjs"], 35],
  ["Consumer JS", consumer, 228],
];
for (const [label, files, budget] of rows) {
  const bytes = files.reduce((total, path) => total + gzipSync(readFileSync(path)).length, 0);
  const passed = bytes <= budget * 1024;
  console.log(
    `${passed ? "PASS" : "FAIL"} ${label}: ${(bytes / 1024).toFixed(2)} KiB gzip / ${budget} KiB`,
  );
  if (!passed) process.exitCode = 1;
}
