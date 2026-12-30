import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";

export type PageHeaderProps = Omit<ComponentProps<"header">, "children" | "title"> & {
  title: ReactNode;
  /** Pass a `Breadcrumbs` element, which provides its own navigation landmark. */
  breadcrumbs?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({
  title,
  breadcrumbs,
  description,
  actions,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header {...props} className={withClassName("rai-page-header", className)}>
      {breadcrumbs != null && <div className="rai-page-breadcrumbs">{breadcrumbs}</div>}
      <div className="rai-page-heading">
        <h1 className="rai-display">{title}</h1>
        {description != null && <div className="rai-description">{description}</div>}
      </div>
      {actions != null && <div className="rai-page-actions">{actions}</div>}
    </header>
  );
}
