# Component promotion and releases

[Rai documentation](../README.md)

Open **Foundations → Maturity → Catalog** to look up component families. Register each family once in `src/maturity.json`. Package tests compare the catalog with the public entry point.

- **Preview** components can change in a minor release. Note changes and migration steps in the changelog.
- **Established** components follow semantic versioning. Document a replacement and deprecate an API before removing it in a major release.

## Promoting a component to Established

- Review the public props, types and defaults against a real usage example. Resolve API changes while the family is in Preview.
- Cover meaningful states and edge cases in Storybook. Check light and dark themes, density settings and narrow layouts with the shared tokens.
- Test user-visible behaviour, including accessible names, keyboard and pointer interaction, focus and relevant disabled or invalid states. Run the relevant browser checks and review accessibility results.
- Document usage and migration steps, move the family from Preview to Established in `src/maturity.json`, update the changelog and run `pnpm verify` to check the package and catalog.

## Preparing a release

Run the commands from `rai/`. For a local installation test, skip to [packing a standalone archive](#packing-a-standalone-archive). For a public release, follow the steps below in order.

On the release branch, [review the documentation](documentation.md#reviewing-and-maintaining-documentation) and add user-facing changes and migration steps under **Unreleased** in [CHANGELOG.md](../../CHANGELOG.md). Choose `patch` for fixes, `minor` for new features or `major` for breaking changes. For a minor release, preview the dated entry before writing it.

```sh
pnpm release:prepare minor
pnpm release:prepare minor --write
git diff -- package.json CHANGELOG.md
```

Check that the version and notes agree. Run `pnpm verify` and the [browser checks](testing.md#browser-checks). Commit the manifest and changelog together and merge the reviewed release into `main`. The preparation command only updates local files.

## Verifying a release candidate

Install npm, tar and [Playwright Chromium](testing.md#browser-checks). The release check runs `pnpm verify`, packs the tested build once, installs that archive in the [Next.js consumer](testing.md#nextjs-package-check) and checks the package identity and SHA-512 integrity from an offline npm publish dry run. The preview cannot confirm registry permissions or version availability.

A successful run prints the archive path under `./artifacts/verified/`, its integrity string and the suggested GitHub tag. The command leaves versioning, tagging and publishing to the maintainer. A failed run leaves the previous archive in place.

Build the final archive from a clean checkout of the approved merge commit. Confirm the commit and version before continuing. Use the same shell for the remaining steps.

```sh
git status --short
git log -1 --oneline
vp install --frozen-lockfile
pnpm release:verify
```

Stop if verification fails. After success, record the printed integrity string separately. Confirm the commit matches the approved merge and compare the tag, archive path and checksum below with the verification output.

```sh
commit=$(git rev-parse HEAD)
version=$(node -p 'require("./package.json").version')
tag="rai-v$version"
archive="./artifacts/verified/glitchednexus-rai-$version.tgz"
printf '%s\n' "$commit" "$tag" "$archive"
node -e 'console.log("sha512-" + require("node:crypto").hash("sha512", require("node:fs").readFileSync(process.argv[1]), "base64"))' "$archive"
```

## Publishing the verified archive

Confirm the npm and GitHub accounts with `npm whoami` and `gh auth status`. Check `npm view @glitchednexus/rai versions --json` and `git ls-remote --tags origin "refs/tags/$tag"` before proceeding. If the version or tag already exists, see [resuming a release](#resuming-a-release).

Keep the leading `./` in the archive path. [Publish the tarball](https://docs.npmjs.com/cli/v11/commands/npm-publish/) and compare the returned registry integrity with the string recorded during verification. Stop on a mismatch.

```sh
npm publish "$archive" --access public
npm view "@glitchednexus/rai@$version" dist.integrity
```

Copy only this version’s changelog entry into `artifacts/release-notes.md`. [Create the GitHub release](https://cli.github.com/manual/gh_release_create) with the same archive and pin the tag to the verified commit.

```sh
gh release create "$tag" "$archive" --target "$commit" \
  --title "Rai v$version" --notes-file artifacts/release-notes.md
```

## Checking the published release

Confirm that the tag points to the recorded commit. [Download the attached package](https://cli.github.com/manual/gh_release_download) and compare it byte for byte with the local archive.

```sh
git ls-remote --tags origin "refs/tags/$tag"
download=$(mktemp -d)
gh release download "$tag" --pattern "${archive##*/}" --dir "$download"
cmp "$archive" "$download/${archive##*/}"
```

A successful `cmp` prints nothing. Check the release notes and the named `.tgz` asset on GitHub. The automatic source archives contain the entire repository. In a clean React 19 app, install `@glitchednexus/rai` at the exact released version and run the [README example](../../README.md#install).

## Resuming a release

- If npm already has the version, compare its `dist.integrity` with the recorded value. If they match, skip publishing and continue with GitHub. Stop and investigate any mismatch.
- If the tag exists, verify its commit first. For an existing tag without a release, replace `--target "$commit"` with `--verify-tag` in the creation command.
- If the release exists but the asset is missing, run `gh release upload "$tag" "$archive"` with the saved archive. If the asset already exists, compare it before taking any further action. Avoid rebuilding or overwriting a published file.

## Packing a standalone archive

Run `pnpm release:pack` from `rai/` with `tar` available on your PATH. The existing `prepack` hook builds Rai. The command checks the archive’s package name, version, exports and file list before writing `artifacts/glitchednexus-rai-<version>.tgz`. It uses the current package version without changing it, creating a tag or publishing.

Keep `package.json`’s `files` list narrow. The [archive check](../../scripts/pack-release.ts) expects public export targets, the fonts referenced by `fonts.css`, both font licenses, the package manifest, README and license. Missing, extra or duplicate files fail the check. If a run fails, any previous archive stays in place. Use the path printed by a successful run.

For an installation check, follow [testing a local package](testing.md#testing-a-local-package).
