import { ToggleGroup as BaseGroup } from "@base-ui/react/toggle-group";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { withClassName } from "../../internal/utils/class-name";

export type ToggleGroupProps<Value extends string = string> = BaseGroup.Props<Value>;
export type ToggleGroupItemProps = Omit<BaseToggle.Props<string>, "pressed" | "defaultPressed"> & {
  value: string;
};

export function ToggleGroup<Value extends string = string>({
  className,
  ...props
}: ToggleGroupProps<Value>) {
  return <BaseGroup {...props} className={withClassName("rai-toggle-group", className)} />;
}
export function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  return (
    <BaseToggle {...props} className={withClassName("rai-button rai-toggle-item", className)} />
  );
}
