import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type EmptyStateProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

export function EmptyState({ title, description, actions, className, ...props }: EmptyStateProps) {
  return (
    <div {...props} className={withClassName("rai-empty-state", className)}>
      <h2>{title}</h2>
      {description != null && <div className="rai-description">{description}</div>}
      {actions != null && <div className="rai-empty-actions">{actions}</div>}
    </div>
  );
}
