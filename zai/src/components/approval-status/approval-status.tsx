import type { ReactNode } from "react";
import { Icon, type IconName } from "../../icons";
import { Badge, type BadgeProps } from "../badge/badge";

export type ApprovalStatusValue =
  | "draft"
  | "submitted"
  | "changes_requested"
  | "approved"
  | "rejected"
  | "suspended"
  | "decommissioned";

const statuses: Record<
  ApprovalStatusValue,
  { label: string; tone: NonNullable<BadgeProps["tone"]>; icon: IconName }
> = {
  draft: { label: "Draft", tone: "neutral", icon: "draft" },
  submitted: { label: "Submitted", tone: "info", icon: "clock" },
  changes_requested: { label: "Changes requested", tone: "warning", icon: "warning" },
  approved: { label: "Approved", tone: "success", icon: "check" },
  rejected: { label: "Rejected", tone: "danger", icon: "x" },
  suspended: { label: "Suspended", tone: "warning", icon: "pause" },
  decommissioned: { label: "Decommissioned", tone: "neutral", icon: "archive" },
};

export type ApprovalStatusProps = Omit<BadgeProps, "tone" | "children"> & {
  status: ApprovalStatusValue;
  /** Replaces the default English label, for example with a translation. */
  children?: ReactNode;
};

/** Shows an application's approval status with a consistent label, tone, and icon. */
export function ApprovalStatus({ status, children, className, ...props }: ApprovalStatusProps) {
  const { label, tone, icon } = statuses[status];
  return (
    <Badge
      {...props}
      tone={tone}
      className={className ? `zai-approval-status ${className}` : "zai-approval-status"}
      data-status={status}
    >
      <Icon name={icon} />
      {children ?? label}
    </Badge>
  );
}
