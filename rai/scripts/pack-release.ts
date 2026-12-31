/** @file Pack Rai locally and validate the archive before making it available for distribution. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import pkg from "../package.json" with { type: "json" };

/** Require every public entry and its supporting assets, with no extra files or duplicate paths. */
export function checkContents(paths: string[], fontsCss: string) {
  const expected = new Set(["package.json", "README.md", "LICENSE"]);
  for (const entry of Object.values(pkg.exports)) {
    for (const target of typeof entry === "string" ? [entry] : Object.values(entry)) {
      expected.add(target.replace(/^\.\//, ""));
    }
  }

  // Font subsets are referenced by CSS, so they have no individual package exports.
  const fonts = [...fontsCss.matchAll(/url\(["']?\.\/(files\/[\w.-]+\.woff2)["']?\)/g)];
  assert.ok(fonts.length, "Expected local WOFF2 references in fonts.css");
  for (const font of fonts) expected.add("dist/" + font[1]);
  expected.add("dist/files/geist-LICENSE");
  expected.add("dist/files/geist-mono-LICENSE");

  const required = [...expected].map((path) => "package/" + path).sort();
  assert.deepEqual([...paths].sort(), required, "Unexpected Rai archive contents");
}

/** Name both local and verified archives from the current package metadata. */
export const archiveName =
  pkg.name.replace(/^@/, "").replace("/", "-") + "-" + pkg.version + ".tgz";

/** Skip prepack only when the caller has already built and tested dist. */
export function packRelease(destination: string, { alreadyBuilt = false } = {}) {
  const directory = dirname(destination);
  mkdirSync(directory, { recursive: true });
  const staging = mkdtempSync(join(directory, ".pack-"));
  try {
    const archive = resolve(staging, "rai.tgz");
    const args = ["pack", "--out", archive];
    if (alreadyBuilt) args.unshift("--ignore-scripts");
    execFileSync("pnpm", args, { stdio: "inherit" });
    const paths = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" })
      .trimEnd()
      .split("\n");
    /** Read one member directly from the compressed archive without extracting files to disk. */
    const read = (path: string) =>
      execFileSync("tar", ["-xOzf", archive, "package/" + path], { encoding: "utf8" });

    const manifest = JSON.parse(read("package.json"));
    assert.equal(manifest.name, pkg.name);
    assert.equal(manifest.version, pkg.version);
    assert.deepEqual(manifest.exports, pkg.exports);
    checkContents(paths, read("dist/fonts.css"));
    renameSync(archive, destination);
    console.log(`Verified ${paths.length} files in ${destination}`);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  packRelease(join("artifacts", archiveName));
}
