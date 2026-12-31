import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type SwitchProps = Omit<ComponentProps<typeof BaseSwitch.Root>, "children">;

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root {...props} className={withClassName("rai-switch", className)}>
      <BaseSwitch.Thumb className="rai-switch-thumb" />
    </BaseSwitch.Root>
  );
}
