import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { withClassName } from "../../class-name";

export type RadioGroupProps<Value = string> = BaseRadioGroup.Props<Value>;
export type RadioProps<Value = string> = Omit<BaseRadio.Root.Props<Value>, "children">;

export function RadioGroup<Value = string>({ className, ...props }: RadioGroupProps<Value>) {
  return <BaseRadioGroup {...props} className={withClassName("zai-radio-group", className)} />;
}

export function Radio<Value = string>({ className, ...props }: RadioProps<Value>) {
  return (
    <BaseRadio.Root {...props} className={withClassName("zai-radio", className)}>
      <BaseRadio.Indicator className="zai-radio-indicator" />
    </BaseRadio.Root>
  );
}
