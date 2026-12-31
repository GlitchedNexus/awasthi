/** @file Test one archive from the verified build and prepare it for manual distribution. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { archiveName, packRelease } from "./pack-release.ts";

/** Return the SHA-512 integrity string npm uses for a package tarball. */
function integrity(archive: string) {
  return "sha512-" + createHash("sha512").update(readFileSync(archive)).digest("base64");
}

/** Check the identity and bytes npm would publish without contacting the registry. */
export function checkPreview(preview: Record<string, unknown>, expected: string) {
  // npm versions return either a single report or a report keyed by package name.
  const report = preview[pkg.name] ?? preview;
  assert.ok(typeof report === "object" && report !== null);
  assert.ok("id" in report && report.id === pkg.name + "@" + pkg.version, "Unexpected npm package");
  assert.ok("integrity" in report && report.integrity === expected, "Archive integrity mismatch");
}

if (import.meta.main) {
  execFileSync("pnpm", ["verify"], { stdio: "inherit" });
  const directory = join("artifacts", "verified");
  mkdirSync(directory, { recursive: true });
  const staging = mkdtempSync(join(directory, ".verify-"));
  try {
    const archive = resolve(staging, archiveName);
    packRelease(archive, { alreadyBuilt: true });
    const expected = integrity(archive);
    execFileSync(process.execPath, ["scripts/check-next.ts", archive], { stdio: "inherit" });
    const preview = execFileSync(
      "npm",
      [
        "publish",
        archive,
        "--dry-run",
        "--offline",
        // Keep local previews independent of cached registry versions, including prior releases.
        "--cache",
        resolve(staging, "npm-cache"),
        "--ignore-scripts",
        "--json",
        "--access",
        "public",
      ],
      { encoding: "utf8" },
    );
    checkPreview(JSON.parse(preview), expected);
    assert.equal(integrity(archive), expected, "Archive changed during verification");

    const destination = join(directory, archiveName);
    renameSync(archive, destination);
    console.log(`Verified ./${destination}\n${expected}\nGitHub release tag: rai-v${pkg.version}`);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
