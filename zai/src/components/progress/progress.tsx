import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export type ProgressProps = Omit<ComponentProps<typeof BaseProgress.Root>, "children"> & {
  label: string;
};

export function Progress({ label, className, ...props }: ProgressProps) {
  return (
    <BaseProgress.Root {...props} className={withClassName("zai-progress", className)}>
      <BaseProgress.Label className="zai-progress-label">{label}</BaseProgress.Label>
      <BaseProgress.Value className="zai-metadata" />
      <BaseProgress.Track className="zai-progress-track">
        <BaseProgress.Indicator className="zai-progress-indicator" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
