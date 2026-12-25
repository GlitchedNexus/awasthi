import { create } from "storybook/theming";

export const preference = window.matchMedia("(prefers-color-scheme: dark)");

export function isDark(theme: unknown) {
  return theme === "dark" || (theme !== "light" && preference.matches);
}

export function raiTheme(dark: boolean) {
  const text = dark ? "#f7f7f4" : "#151513";
  const surface = dark ? "#1c1c1a" : "#ffffff";
  const background = dark ? "#100f0d" : "#f7f7f4";
  return create({
    base: dark ? "dark" : "light",
    brandTitle: "Rai",
    brandImage: "./identity/favicon.svg",
    brandUrl: "./?path=/story/start-here--overview",
    brandTarget: "_self",
    fontBase: "Geist, system-ui, sans-serif",
    colorPrimary: text,
    colorSecondary: dark ? "#94b6ff" : "#1b4efb",
    appBg: background,
    appContentBg: surface,
    appPreviewBg: surface,
    appBorderColor: dark ? "#434240" : "#e0e0dd",
    appBorderRadius: 4,
    textColor: text,
    barBg: surface,
    barTextColor: dark ? "#bebebb" : "#565553",
  });
}
