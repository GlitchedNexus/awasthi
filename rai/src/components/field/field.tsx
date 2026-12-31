import { Field } from "@base-ui/react/field";
import { createContext, type ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

/** Share the field’s disabled state with accessory buttons outside Base UI’s input control. */
export const FieldDisabledContext = createContext(false);

export function FieldRoot({ className, ...props }: ComponentProps<typeof Field.Root>) {
  return (
    <FieldDisabledContext value={props.disabled ?? false}>
      <Field.Root {...props} className={withClassName("rai-field", className)} />
    </FieldDisabledContext>
  );
}

export function FieldLabel({ className, ...props }: ComponentProps<typeof Field.Label>) {
  return <Field.Label {...props} className={withClassName("rai-field-label", className)} />;
}

export function FieldDescription({
  className,
  ...props
}: ComponentProps<typeof Field.Description>) {
  return (
    <Field.Description {...props} className={withClassName("rai-field-description", className)} />
  );
}

export function FieldError({ className, ...props }: ComponentProps<typeof Field.Error>) {
  return <Field.Error {...props} className={withClassName("rai-field-error", className)} />;
}
