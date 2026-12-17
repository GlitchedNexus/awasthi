import { ToggleGroup as BaseGroup } from "@base-ui/react/toggle-group";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { withClassName } from "../../class-name";

export type ToggleGroupProps<Value extends string = string> = BaseGroup.Props<Value>;
export type ToggleGroupItemProps = Omit<BaseToggle.Props<string>, "pressed" | "defaultPressed"> & {
  value: string;
};

export function ToggleGroup<Value extends string = string>({
  className,
  ...props
}: ToggleGroupProps<Value>) {
  return <BaseGroup {...props} className={withClassName("zai-toggle-group", className)} />;
}
export function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  return (
    <BaseToggle {...props} className={withClassName("zai-button zai-toggle-item", className)} />
  );
}
