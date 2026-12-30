import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { Icon, type LucideIcon } from "../icon/icon";

export type AlertTone = "neutral" | "info" | "success" | "warning" | "danger";

export type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  tone?: AlertTone;
  title?: ReactNode;
  /** A button or link that resolves the alert, such as "Review changes". */
  action?: ReactNode;
};

const icons: Record<AlertTone, LucideIcon> = {
  neutral: InfoIcon,
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleAlertIcon,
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
      className={withClassName("rai-alert", className)}
      data-tone={tone}
    >
      <Icon icon={icons[tone]} className="rai-alert-icon" />
      <div className="rai-alert-content">
        {title != null && <p className="rai-alert-title">{title}</p>}
        {children != null && <div className="rai-alert-description">{children}</div>}
      </div>
      {action != null && <div className="rai-alert-action">{action}</div>}
    </div>
  );
}
