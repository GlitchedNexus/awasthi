import { useRender } from "@base-ui/react/use-render";
import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../class-name";

export type BreadcrumbsProps = ComponentProps<"nav">;

/** A trail of links to the current page. Place `BreadcrumbItem`s inside, the last one `current`. */
export function Breadcrumbs({
  children,
  className,
  "aria-label": label = "Breadcrumb",
  ...props
}: BreadcrumbsProps) {
  return (
    <nav {...props} aria-label={label} className={withClassName("zai-breadcrumbs", className)}>
      <ol className="zai-breadcrumbs-list">{children}</ol>
    </nav>
  );
}

export type BreadcrumbItemProps = {
  children: ReactNode;
  href?: string;
  /** Render your router's link instead of an `a`, for example `render={<Link to="/apps" />}`. */
  render?: useRender.RenderProp;
  /** Marks the current page. It is rendered as text with `aria-current="page"`. */
  current?: boolean;
  className?: string;
};

export function BreadcrumbItem({
  children,
  href,
  render,
  current,
  className,
}: BreadcrumbItemProps) {
  const link = useRender({
    defaultTagName: "a",
    render,
    props: { href, children, className: "zai-breadcrumb-link" },
    enabled: !current,
  });
  return (
    <li className={withClassName("zai-breadcrumb", className)}>
      {current ? (
        <span aria-current="page" className="zai-breadcrumb-current">
          {children}
        </span>
      ) : (
        link
      )}
    </li>
  );
}
