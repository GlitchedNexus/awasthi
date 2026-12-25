import type { Preview } from "@storybook/react-vite";
import { DocsContainer } from "@storybook/addon-docs/blocks";
import { GLOBALS_UPDATED } from "storybook/internal/core-events";
import { isDark, preference, raiTheme } from "./theme";
import { useLayoutEffect, useSyncExternalStore, type ComponentProps } from "react";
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
    root.dataset.raiDensity = density;
    if (theme === "light" || theme === "dark") {
      root.dataset.raiTheme = theme;
    } else {
      delete root.dataset.raiTheme;
    }
    return () => {
      delete root.dataset.raiDensity;
      delete root.dataset.raiTheme;
    };
  }, [theme, density]);

  return children;
}

function RaiDocs({ context, children }: ComponentProps<typeof DocsContainer>) {
  const dark = useSyncExternalStore(
    (refresh) => {
      context.channel.on(GLOBALS_UPDATED, refresh);
      preference.addEventListener("change", refresh);
      return () => {
        context.channel.off(GLOBALS_UPDATED, refresh);
        preference.removeEventListener("change", refresh);
      };
    },
    () => isDark(context.getStoryContext(context.storyById()).globals.theme),
  );
  return (
    <DocsContainer context={context} theme={raiTheme(dark)}>
      {children}
    </DocsContainer>
  );
}

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    docs: { container: RaiDocs },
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
    theme: "system",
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
