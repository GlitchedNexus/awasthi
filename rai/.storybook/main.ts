import type { StorybookConfig } from "@storybook/react-vite";
import tailwind from "@tailwindcss/vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  storySorts: [
    {
      order: [
        "Start here",
        ["Overview", "Installation", "Next.js", "Tailwind"],
        "Brand",
        "Foundations",
        "Layout",
        "components",
        "Data Visualization",
        "Patterns",
        "Templates",
      ],
    },
  ],
  staticDirs: [
    { from: "../src/brand", to: "/identity" },
    { from: "../node_modules/@fontsource-variable/geist/files", to: "/geist" },
  ],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  stories: ["./start.stories.tsx", "../src/**/*.stories.tsx"],
  // Standalone guides and full-page examples already serve as their own documentation.
  experimental_indexers: (indexers = []) =>
    indexers.map((indexer) => ({
      ...indexer,
      async createIndex(fileName, options) {
        const entries = await indexer.createIndex(fileName, options);
        if (!/[\\/]src[\\/](stories|patterns|templates)[\\/]/.test(fileName)) return entries;
        return entries.map((entry) => ({
          ...entry,
          tags: [...(entry.tags ?? []), "!autodocs"],
        }));
      },
    })),
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  viteFinal(config, { configType }) {
    return mergeConfig(config, {
      ...(configType === "PRODUCTION" ? { base: "./" } : {}),
      plugins: [tailwind()],
      build: { rolldownOptions: { checks: { moduleLevelDirective: false } } },
    });
  },
};

export default config;
