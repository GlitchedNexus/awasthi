import { createElement, type ComponentProps, type ReactElement } from "react";
import { withClassName } from "../../internal/utils/class-name";

type TextTag =
  | "span"
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "strong"
  | "em"
  | "small"
  | "code"
  | "label"
  | "time";
export type TextProps<Tag extends TextTag = "span"> = ComponentProps<Tag> & {
  as?: Tag;
  variant?: "display" | "heading" | "body" | "label" | "caption" | "code";
  size?: "xs" | "sm" | "md" | "lg" | "display";
  weight?: "light" | "regular" | "medium";
  font?: "body" | "mono";
  tone?: "default" | "muted" | "info" | "success" | "warning" | "danger" | "inherit";
};

export function Text<Tag extends TextTag = "span">({
  as,
  variant = "body",
  size,
  weight,
  font,
  tone,
  className,
  style,
  ...props
}: TextProps<Tag>): ReactElement {
  const color = tone === "default" ? "text" : tone === "muted" ? "text-muted" : tone;
  return createElement(as ?? "span", {
    ...props,
    className: withClassName("rai-text", className),
    "data-variant": variant,
    style: {
      fontSize: size && `var(--rai-text-${size})`,
      fontWeight: weight && `var(--rai-weight-${weight})`,
      fontFamily: font && `var(--rai-font-${font})`,
      color: color && color !== "inherit" ? `var(--rai-color-${color})` : color,
      ...style,
    },
  });
}
