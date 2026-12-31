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

Follow the [documentation review guidance](documentation.md#reviewing-and-maintaining-documentation) for the release type.

Add release notes to **Unreleased** in [CHANGELOG.md](../../CHANGELOG.md). Run `pnpm release:prepare minor` to preview the next version and dated notes. Use `patch` for fixes or `major` for breaking changes. Append `--write` to update the local package version and move the pending notes under the new heading. Review the diff, run verification and commit both files together. This command leaves publishing and tagging to the maintainer.

## Packing a standalone archive

Run `pnpm release:pack` from `rai/` with `tar` available on your PATH. The existing `prepack` hook builds Rai. The command checks the archive’s package name, version, exports and file list before writing `artifacts/glitchednexus-rai-<version>.tgz`. It uses the current package version without changing it, creating a tag or publishing.

Keep `package.json`’s `files` list narrow. The [archive check](../../scripts/pack-release.ts) expects public export targets, the fonts referenced by `fonts.css`, both font licenses, the package manifest, README and license. Missing, extra or duplicate files fail the check. If a run fails, any previous archive stays in place. Use the path printed by a successful run.

For an installation check, follow [testing a local package](testing.md#testing-a-local-package).

## Verifying a release candidate

Run `pnpm release:verify` from `rai/` with npm, tar and [Playwright Chromium](testing.md#browser-checks) installed. This runs `pnpm verify`, packs the tested build once, installs that archive in the [Next.js consumer](testing.md#nextjs-package-check) and checks the package identity and SHA-512 integrity from an offline npm publish dry run. The preview cannot confirm registry permissions or version availability.

A successful run prints the archive path under `./artifacts/verified/`, its integrity string and the suggested GitHub tag. The command leaves versioning, tagging and publishing to the maintainer. A failed run leaves the previous archive in place.

For an approved release, use the exact path printed by the successful run, including the leading `./`. Publish that file with `npm publish "$archive" --access public` and attach the same file to the matching GitHub release with `gh release upload "$tag" "$archive"`, setting `archive` and `tag` to the printed values. Compare the published package’s `dist.integrity` with the printed string. If an upload fails, retry with the saved archive. Repacking can change its bytes.
