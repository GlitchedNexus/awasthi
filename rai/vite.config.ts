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
    plugins: ["typescript", "react", "jsx-a11y"],
    categories: { correctness: "error" },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ["test/consumer/**"],
  },
  fmt: {
    ignorePatterns: ["dist/**", "storybook-static/**", "test/consumer/dist/**"],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
  },
});
