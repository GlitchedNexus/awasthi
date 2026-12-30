import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type SplitPaneProps = Omit<ComponentProps<"div">, "children"> & {
  primary: ReactNode;
  secondary: ReactNode;
  /** Accessible name of the pane being resized. */
  label: string;
  /** Primary pane width as a percentage of the available space. */
  defaultSize?: number;
  size?: number;
  onSizeChange?: (percent: number) => void;
};

const min = 15;
const max = 85;
function clamp(value: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : 50;
}

export function SplitPane({
  primary,
  secondary,
  label,
  defaultSize = 50,
  size,
  onSizeChange,
  className,
  ...props
}: SplitPaneProps) {
  const id = useId();
  const [internal, setInternal] = useState(() => clamp(defaultSize));
  const percent = size === undefined ? internal : clamp(size);
  const drag = useRef<{ pointer: number; start: number; initial: number; scale: number } | null>(
    null,
  );

  function resize(value: number) {
    const next = clamp(value);
    if (next === percent) return;
    if (size === undefined) setInternal(next);
    onSizeChange?.(next);
  }

  return (
    <div {...props} className={withClassName("rai-split-pane", className)}>
      <div id={id} className="rai-split-panel" style={{ flexGrow: percent }}>
        {primary}
      </div>
      <BaseSeparator
        className="rai-split-handle"
        tabIndex={0}
        aria-label={label}
        aria-controls={id}
        orientation="vertical"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        onKeyDown={(event) => {
          const step = getComputedStyle(event.currentTarget).direction === "rtl" ? -5 : 5;
          switch (event.key) {
            case "ArrowLeft":
              resize(percent - step);
              break;
            case "ArrowRight":
              resize(percent + step);
              break;
            case "Home":
              resize(min);
              break;
            case "End":
              resize(max);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          const handle = event.currentTarget;
          const width = (handle.parentElement?.clientWidth ?? 0) - handle.offsetWidth;
          if (width <= 0) return;
          handle.focus();
          handle.setPointerCapture(event.pointerId);
          drag.current = {
            pointer: event.pointerId,
            start: event.clientX,
            initial: percent,
            scale: (getComputedStyle(handle).direction === "rtl" ? -100 : 100) / width,
          };
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (active?.pointer === event.pointerId)
            resize(active.initial + (event.clientX - active.start) * active.scale);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      />
      <div className="rai-split-panel" style={{ flexGrow: 100 - percent }}>
        {secondary}
      </div>
    </div>
  );
}
