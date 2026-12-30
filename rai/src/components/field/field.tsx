import { Field } from "@base-ui/react/field";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export function FieldRoot({ className, ...props }: ComponentProps<typeof Field.Root>) {
  return <Field.Root {...props} className={withClassName("rai-field", className)} />;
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
