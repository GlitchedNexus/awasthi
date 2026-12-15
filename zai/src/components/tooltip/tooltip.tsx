import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from "react";

export const TooltipProvider = BaseTooltip.Provider;
export type TooltipProps = Omit<BaseTooltip.Root.Props, "children"> & {
  children: ReactElement<{ "aria-describedby"?: string }>;
  content: ReactNode;
  side?: ComponentProps<typeof BaseTooltip.Positioner>["side"];
  delay?: number;
};

export function Tooltip({ children, content, side = "top", delay, ...props }: TooltipProps) {
  const id = useId();
  const describedBy = [children.props["aria-describedby"], id].filter(Boolean).join(" ");
  const trigger = props.disabled
    ? children
    : cloneElement(children, { "aria-describedby": describedBy });
  return (
    <BaseTooltip.Root {...props}>
      <BaseTooltip.Trigger render={trigger} delay={delay} />
      <BaseTooltip.Portal keepMounted>
        <BaseTooltip.Positioner className="zai-tooltip-positioner" side={side} sideOffset={8}>
          <BaseTooltip.Popup id={id} role="tooltip" className="zai-tooltip">
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
