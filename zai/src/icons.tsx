import type { ComponentProps } from "react";

/** Internal 16px stroke icons. They are decorative: always pair them with visible text. */
export type IconName =
  | "info"
  | "check"
  | "warning"
  | "error"
  | "x"
  | "clock"
  | "pause"
  | "draft"
  | "archive"
  | "chevron-start"
  | "chevron-end"
  | "chevron-down";

const paths: Record<IconName, string> = {
  info: "M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM8 7v4.5M8 4.5v.5",
  check: "m2.75 8.5 3.5 3.5 7-8",
  warning: "M8 1.75 1.25 13.75h13.5L8 1.75ZM8 6v3.75M8 11.5v.5",
  error: "M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM5.75 5.75l4.5 4.5m0-4.5-4.5 4.5",
  x: "m4 4 8 8m0-8-8 8",
  clock: "M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM8 4.5V8l2.5 1.5",
  pause: "M5.5 3v10M10.5 3v10",
  draft: "M10.5 2.5 13.5 5.5 6 13H3v-3l7.5-7.5Z",
  archive: "M1.75 2.75h12.5v3H1.75zM2.75 5.75v7.5h10.5v-7.5M6.25 8.75h3.5",
  "chevron-start": "M10 3.5 5.5 8l4.5 4.5",
  "chevron-end": "M6 3.5 10.5 8 6 12.5",
  "chevron-down": "M3.5 6 8 10.5 12.5 6",
};

export function Icon({
  name,
  className,
  ...props
}: Omit<ComponentProps<"svg">, "children"> & { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      {...props}
      className={className ? `zai-icon ${className}` : "zai-icon"}
      data-icon={name}
    >
      <path d={paths[name]} />
    </svg>
  );
}
