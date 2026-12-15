import type { Preview } from "@storybook/react-vite";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import "./preview.css";

function Theme({ children, theme }: { children: ReactNode; theme: unknown }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (theme === "light" || theme === "dark") {
      root.dataset.zaiTheme = theme;
    } else {
      delete root.dataset.zaiTheme;
    }
    return () => {
      delete root.dataset.zaiTheme;
    };
  }, [theme]);

  return children;
}

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    options: { storySort: { order: ["Foundations", "components"] } },
    a11y: { test: "error" },
  },
  globalTypes: {
    theme: {
      description: "Color scheme",
      toolbar: { icon: "contrast", items: ["system", "light", "dark"], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light" },
  decorators: [
    (Story, { globals }) => (
      <Theme theme={globals.theme}>
        <Story />
      </Theme>
    ),
  ],
};

export default preview;
