import { Field } from "@base-ui/react/field";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type TextareaProps = Omit<ComponentProps<"textarea">, "children" | "className" | "style"> &
  Pick<Field.Control.Props, "className" | "style" | "onValueChange">;

export function Textarea({
  className,
  style,
  id,
  name,
  value,
  defaultValue,
  disabled,
  onValueChange,
  rows = 3,
  ...props
}: TextareaProps) {
  return (
    <Field.Control
      render={<textarea rows={rows} {...props} />}
      className={withClassName("rai-input rai-textarea", className)}
      style={style}
      id={id}
      name={name}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={onValueChange}
    />
  );
}
