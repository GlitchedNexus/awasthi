import type { StorybookConfig } from "@storybook/react-vite";
import tailwind from "@tailwindcss/vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  stories: ["../src/**/*.stories.tsx"],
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
