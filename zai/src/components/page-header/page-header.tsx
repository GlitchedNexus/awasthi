import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../class-name";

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
    <header {...props} className={withClassName("zai-page-header", className)}>
      {breadcrumbs != null && <div className="zai-page-breadcrumbs">{breadcrumbs}</div>}
      <div className="zai-page-heading">
        <h1 className="zai-display">{title}</h1>
        {description != null && <div className="zai-description">{description}</div>}
      </div>
      {actions != null && <div className="zai-page-actions">{actions}</div>}
    </header>
  );
}
