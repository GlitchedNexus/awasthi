import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { addons } from "storybook/manager-api";
import { isDark, preference, raiTheme } from "./theme";

let dark = preference.matches;
addons.setConfig({
  layoutCustomisations: {
    showPanel: (state, visible) => (state.storyId?.startsWith("start-here--") ? false : visible),
  },
  sidebar: {
    renderLabel: ({ name, type }) =>
      type === "component" || type === "root"
        ? name.replaceAll("-", " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : name,
  },
  theme: raiTheme(dark),
});

addons.register("rai/theme", (api) => {
  let choice: unknown;
  function refresh() {
    const next = isDark(choice);
    if (next === dark) return;
    dark = next;
    addons.setConfig({ theme: raiTheme(dark) });
  }
  function update({ globals }: { globals: { theme?: unknown } }) {
    choice = globals.theme;
    refresh();
  }
  api.on(SET_GLOBALS, update);
  api.on(GLOBALS_UPDATED, update);
  preference.addEventListener("change", refresh);
});
