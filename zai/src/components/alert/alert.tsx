import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../class-name";
import { Icon, type IconName } from "../../icons";

export type AlertTone = "neutral" | "info" | "success" | "warning" | "danger";

export type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  tone?: AlertTone;
  title?: ReactNode;
  /** A button or link that resolves the alert, such as "Review changes". */
  action?: ReactNode;
};

const icons: Record<AlertTone, IconName> = {
  neutral: "info",
  info: "info",
  success: "check",
  warning: "warning",
  danger: "error",
};

/**
 * A persistent message about the page or a form. Use a toast for brief confirmations instead.
 * Danger alerts use `role="alert"` so assistive technology announces them; others use `status`.
 */
export function Alert({
  tone = "info",
  title,
  action,
  children,
  className,
  role,
  ...props
}: AlertProps) {
  return (
    <div
      role={role ?? (tone === "danger" ? "alert" : "status")}
      {...props}
      className={withClassName("zai-alert", className)}
      data-tone={tone}
    >
      <Icon name={icons[tone]} className="zai-alert-icon" />
      <div className="zai-alert-content">
        {title != null && <p className="zai-alert-title">{title}</p>}
        {children != null && <div className="zai-alert-description">{children}</div>}
      </div>
      {action != null && <div className="zai-alert-action">{action}</div>}
    </div>
  );
}
