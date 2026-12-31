/**
 * @file Preview a version bump and pending notes. Only `--write` updates package.json and CHANGELOG.md.
 */
import { readFileSync, writeFileSync } from "node:fs";

const [bump = "", flag, ...rest] = process.argv.slice(2);
const level = ["major", "minor", "patch"].indexOf(bump);
if (level < 0 || (flag !== undefined && flag !== "--write") || rest.length) {
  throw new Error("Usage: pnpm release:prepare <major|minor|patch> [--write]");
}

const pkg: { name: string; version: string } = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(pkg.version))
  throw new Error("Expected a numeric major.minor.patch version.");
const parts = pkg.version.split(".").map(Number);
const next = parts.map((n, i) => (i < level ? n : i === level ? n + 1 : 0)).join(".");
const log = readFileSync("CHANGELOG.md", "utf8");
const marker = "## Unreleased\n";
const pending = log.split(marker)[1]?.split("\n## ")[0]?.trim();
if (!pending || !pending.includes("- "))
  throw new Error("Add release notes under Unreleased first.");
if (log.includes(`## ${next} `)) throw new Error("Version already in changelog.");
const heading = `## ${next} — ${new Date().toISOString().slice(0, 10)}`;
console.log(`${pkg.name} ${pkg.version} → ${next}\n\n${heading}\n\n${pending}`);
if (flag === "--write") {
  pkg.version = next;
  writeFileSync("CHANGELOG.md", log.replace(marker, `${marker}\n${heading}\n`));
  writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
}
