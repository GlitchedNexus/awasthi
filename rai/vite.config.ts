import { defineConfig } from "vite-plus";

export default defineConfig({
  build: {
    // The Vite consumer is a browser build. Pack preserves the library directive.
    rolldownOptions: { checks: { moduleLevelDirective: false } },
  },
  pack: {
    entry: "src/index.ts",
    format: "esm",
    fixedExtension: true,
    dts: true,
    banner: { js: '"use client";' },
  },
  lint: {
    plugins: ["typescript", "react", "jsx-a11y", "import"],
    categories: { correctness: "error" },
    overrides: [
      {
        files: ["src/**/*.{ts,tsx}"],
        rules: {
          // ARC-007. Type-only dependencies disappear from the runtime graph.
          "import/no-cycle": ["error", { ignoreTypes: true, ignoreExternal: true }],
          "import/no-self-import": "error",
        },
      },
    ],
    options: { typeAware: true, typeCheck: true },
    // Consumer projects resolve Rai only after the package has been built.
    ignorePatterns: ["test/consumer/**", "test/next/**", "test/package.test.ts"],
  },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "storybook-static/**",
      "test/consumer/dist/**",
      "test/next/.next/**",
      "test/next/next-env.d.ts",
      "test/next/pnpm-lock.yaml",
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
  },
});
