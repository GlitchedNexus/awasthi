import type { LucideIcon, LucideProps } from "lucide-react";
import { withClassName } from "../../internal/utils/class-name";

export type { LucideIcon };

export type IconProps = Omit<LucideProps, "size" | "strokeWidth" | "absoluteStrokeWidth"> & {
  /** A Lucide icon component, for example `CheckIcon` from `lucide-react`. */
  icon: LucideIcon;
  /**
   * Names the icon for assistive technology. Leave it out when visible text beside the icon
   * already says the same thing, which is almost always: the icon is then hidden.
   */
  label?: string;
  /** Mirrors the icon in right-to-left text, for arrows and chevrons that point along the line. */
  directional?: boolean;
};

/**
 * Renders a Lucide icon at the surrounding font size with Rai's thin stroke. Change the stroke
 * with the `--rai-icon-stroke` custom property.
 */
export function Icon({ icon: Glyph, label, directional, className, ...props }: IconProps) {
  return (
    <Glyph
      focusable="false"
      {...props}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      nonScalingStroke
      className={withClassName("rai-icon", className)}
      data-directional={directional || undefined}
    />
  );
}
