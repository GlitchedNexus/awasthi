import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type ProgressProps = Omit<ComponentProps<typeof BaseProgress.Root>, "children"> & {
  label: string;
};

export function Progress({ label, className, ...props }: ProgressProps) {
  return (
    <BaseProgress.Root {...props} className={withClassName("rai-progress", className)}>
      <BaseProgress.Label className="rai-progress-label">{label}</BaseProgress.Label>
      <BaseProgress.Value className="rai-metadata" />
      <BaseProgress.Track className="rai-progress-track">
        <BaseProgress.Indicator className="rai-progress-indicator" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
