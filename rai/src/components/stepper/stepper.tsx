import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { CheckIcon } from "lucide-react";
import { Icon } from "../icon/icon";
export type StepperProps = Omit<ComponentProps<"ol">, "children"> & {
  steps: readonly string[];
  /** Zero-based current step. */
  current: number;
  orientation?: "horizontal" | "vertical";
  onStepChange?: (index: number) => void;
};
export function Stepper({
  steps,
  current,
  orientation = "horizontal",
  onStepChange,
  className,
  ...props
}: StepperProps) {
  return (
    <ol
      {...props}
      data-orientation={orientation}
      className={withClassName("rai-stepper", className)}
    >
      {steps.map((step, index) => {
        const content = (
          <>
            <span className="rai-step-marker" aria-hidden="true">
              {index < current ? <Icon icon={CheckIcon} /> : index + 1}
            </span>
            {step}
          </>
        );
        return (
          <li
            key={step}
            aria-current={index === current ? "step" : undefined}
            data-complete={index < current || undefined}
          >
            {onStepChange && index < current ? (
              <button type="button" onClick={() => onStepChange(index)}>
                {content}
              </button>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ol>
  );
}
