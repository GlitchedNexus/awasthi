// Next.js builds and serves this app (`next dev`, `next build`). This file only
// configures Vite+ formatting, linting and type checking (`vp check`).
import { readdirSync } from 'node:fs';

import { defineConfig } from 'vite-plus';
import type { OxlintOverride } from 'vite-plus/lint';

// Every folder in src/features is a feature, so a new one is covered by the
// import rules below as soon as it exists.
const features = readdirSync(new URL('./src/features', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// Oxlint matches only the path itself unless the pattern ends in `/**`, so
// restrict both a module and everything under it.
const withSubpaths = (paths: string[]) => paths.flatMap((path) => [path, `${path}/**`]);

// Reaching out of a folder with `../` would slip past the `@/` rules below.
// Each `no-restricted-imports` override replaces the rule's options, so every
// override repeats this pattern.
const noParentImports = {
  group: ['../*', '../**'],
  message: 'Import from outside this folder through `@/`, not `../`.',
};

// Files the App Router reads by name. Each may export config values such as
// `metadata`, `viewport` or `revalidate` alongside its component.
const routeFiles = [
  'page',
  'layout',
  'template',
  'loading',
  'error',
  'global-error',
  'not-found',
  'forbidden',
  'unauthorized',
  'default',
  'route',
];

export default defineConfig({
  // Lets tests resolve `@/` imports the way Next.js does.
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testing/setup-tests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/testing/**'],
    },
  },

  fmt: {
    ignorePatterns: ['.next/**', 'out/**', 'coverage/**', 'next-env.d.ts'],
    singleQuote: true,
    semi: true,
    sortPackageJson: true,
    sortImports: {
      internalPattern: ['@/**'],
    },

    sortTailwindcss: {
      stylesheet: './src/styles.css',
      functions: ['cn', 'clsx', 'cva'],
    },
  },

  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },

    ignorePatterns: ['.next/**', 'out/**', 'coverage/**', 'next-env.d.ts'],

    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],

    plugins: ['eslint', 'typescript', 'oxc', 'unicorn', 'react', 'jsx-a11y', 'nextjs'],

    categories: {
      correctness: 'error',
    },

    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',

      // Require braces and strict equality.
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],

      // Prefer const when a variable is never reassigned.
      'prefer-const': 'error',

      // Keep type-only imports explicit.
      'typescript/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
        },
      ],

      // Catch missing cases when switching over unions or enums.
      'typescript/switch-exhaustiveness-check': 'error',

      // Anything outside the current folder is imported through `@/`.
      'no-restricted-imports': ['error', { patterns: [noParentImports] }],

      // Disallow debugger statements in code.
      'no-debugger': 'error',

      // Restrict max number of lines in a file.
      'max-lines': [
        'error',
        {
          max: 300,
          skipBlankLines: false,
          skipComments: false,
        },
      ],

      // Only let us use console.warn() and console.error()
      'no-console': ['warn', { allow: ['warn', 'error'] }],

      // Files should be kebabCase
      'unicorn/filename-case': [
        'error',
        {
          case: 'kebabCase',
          multipleFileExtensions: true,
        },
      ],

      // React Hooks
      'react/rules-of-hooks': 'error',
      'react/exhaustive-deps': 'warn',

      // Rendering
      'react/jsx-key': 'error',
      'react/jsx-no-duplicate-props': 'error',

      // Fast Refresh
      'react/only-export-components': ['warn', { allowConstantExport: true }],

      // TypeScript async safety
      'typescript/no-floating-promises': 'error',
      'typescript/no-misused-promises': 'error',
      'typescript/await-thenable': 'error',

      // Accessibility
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/label-has-associated-control': 'error',
      'jsx-a11y/anchor-is-valid': 'error',
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/no-static-element-interactions': 'warn',
    },

    overrides: [
      // Allow the App Router's config exports in route files.
      {
        files: routeFiles.map((name) => `src/app/**/${name}.{ts,tsx}`),
        rules: {
          'react/only-export-components': [
            'warn',
            {
              allowConstantExport: true,
              allowExportNames: [
                'metadata',
                'generateMetadata',
                'viewport',
                'generateViewport',
                'generateStaticParams',
                'dynamic',
                'dynamicParams',
                'revalidate',
                'fetchCache',
                'runtime',
                'preferredRegion',
                'maxDuration',
                'experimental_ppr',
              ],
            },
          ],
        },
      },

      // Tests: no focused or skipped tests may be committed.
      {
        files: ['src/**/*.test.{ts,tsx}'],
        plugins: ['vitest'],
        rules: {
          'vitest/no-focused-tests': 'error',
          'vitest/no-disabled-tests': 'error',
          'vitest/no-identical-title': 'error',
          'vitest/expect-expect': 'error',
          'vitest/no-conditional-tests': 'error',
          'vitest/no-conditional-expect': 'error',
          'vitest/valid-title': 'error',
        },
      },

      // Shared folders cannot depend on app or features.
      {
        files: [
          'src/assets/**/*',
          'src/components/**/*',
          'src/config/**/*',
          'src/hooks/**/*',
          'src/lib/**/*',
          'src/stores/**/*',
          'src/testing/**/*',
          'src/types/**/*',
          'src/utils/**/*',
        ],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                noParentImports,
                {
                  group: withSubpaths(['@/app', '@/features']),
                  caseSensitive: true,
                  message: 'Shared modules cannot import from app or features.',
                },
              ],
            },
          ],
        },
      },

      // Features cannot depend on app or other features.
      ...features.map((feature): OxlintOverride => ({
        files: [`src/features/${feature}/**/*`],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                noParentImports,
                {
                  group: withSubpaths(['@/app']),
                  caseSensitive: true,
                  message: 'Features cannot import from app.',
                },
                {
                  group: withSubpaths(
                    features
                      .filter((other) => other !== feature)
                      .map((other) => `@/features/${other}`),
                  ),
                  caseSensitive: true,
                  message: 'Cross-feature imports are forbidden. Compose features in app.',
                },
              ],
            },
          ],
        },
      })),
    ],
  },
});
