import { Field } from "@base-ui/react/field";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export function FieldRoot({ className, ...props }: ComponentProps<typeof Field.Root>) {
  return <Field.Root {...props} className={withClassName("zai-field", className)} />;
}

export function FieldLabel({ className, ...props }: ComponentProps<typeof Field.Label>) {
  return <Field.Label {...props} className={withClassName("zai-field-label", className)} />;
}

export function FieldDescription({
  className,
  ...props
}: ComponentProps<typeof Field.Description>) {
  return (
    <Field.Description {...props} className={withClassName("zai-field-description", className)} />
  );
}

export function FieldError({ className, ...props }: ComponentProps<typeof Field.Error>) {
  return <Field.Error {...props} className={withClassName("zai-field-error", className)} />;
}
