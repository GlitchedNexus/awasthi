import type { ComponentProps, CSSProperties } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type SkeletonProps = Omit<ComponentProps<"span">, "children"> & {
  /** `text` matches a line of body text; `block` fills a box; `circle` suits avatars. */
  variant?: "text" | "block" | "circle";
  /** A CSS length. Numbers are pixels. */
  width?: CSSProperties["inlineSize"];
  height?: CSSProperties["blockSize"];
  /** Number of text lines. The last line is shorter so the shape reads as a paragraph. */
  lines?: number;
};

/**
 * A placeholder that keeps the layout while content loads. It is hidden from assistive
 * technology: mark the loading region with `aria-busy="true"` and give it a text alternative,
 * such as a `Loader` or a visually hidden "Loading applications".
 */
export function Skeleton({
  variant = "text",
  width,
  height,
  lines = 1,
  className,
  style,
  ...props
}: SkeletonProps) {
  const size = { inlineSize: width, blockSize: height, ...style };
  if (variant === "text" && lines > 1) {
    return (
      <span
        aria-hidden="true"
        {...props}
        className={withClassName("rai-skeleton-lines", className)}
        style={{ inlineSize: width, ...style }}
      >
        {Array.from({ length: lines }, (_, index) => (
          <span key={index} className="rai-skeleton" data-variant="text" />
        ))}
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      {...props}
      className={withClassName("rai-skeleton", className)}
      data-variant={variant}
      style={size}
    />
  );
}
