import type { Preview } from "@storybook/react-vite";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import "./preview.css";

function Theme({
  children,
  theme,
  density,
}: {
  children: ReactNode;
  theme: unknown;
  density: string;
}) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.zaiDensity = density;
    if (theme === "light" || theme === "dark") {
      root.dataset.zaiTheme = theme;
    } else {
      delete root.dataset.zaiTheme;
    }
    return () => {
      delete root.dataset.zaiDensity;
      delete root.dataset.zaiTheme;
    };
  }, [theme, density]);

  return children;
}

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    options: {
      storySort: {
        order: [
          "Brand",
          "Foundations",
          "Layout",
          "components",
          "Data Visualization",
          "Patterns",
          "Templates",
        ],
      },
    },
    a11y: { test: "error" },
  },
  globalTypes: {
    density: {
      description: "Control and panel density",
      toolbar: { icon: "grid", items: ["compact", "default", "comfortable"], dynamicTitle: true },
    },
    theme: {
      description: "Color scheme",
      toolbar: { icon: "contrast", items: ["system", "light", "dark"], dynamicTitle: true },
    },
  },
  initialGlobals: {
    theme: "light",
    density: "default",
    // Let the Playwright suite own the axe run in its dedicated iframe.
    a11y: {
      manual: new URLSearchParams(globalThis.location?.search).get("audit") === "playwright",
    },
  },
  decorators: [
    (Story, { globals }) => (
      <Theme theme={globals.theme} density={globals.density}>
        <Story />
      </Theme>
    ),
  ],
};

export default preview;
