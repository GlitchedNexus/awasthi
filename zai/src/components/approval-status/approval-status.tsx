import type { ReactNode } from "react";
import {
  ArchiveIcon,
  CheckIcon,
  ClockIcon,
  PauseIcon,
  PencilLineIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { Icon, type LucideIcon } from "../icon/icon";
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
  { label: string; tone: NonNullable<BadgeProps["tone"]>; icon: LucideIcon }
> = {
  draft: { label: "Draft", tone: "neutral", icon: PencilLineIcon },
  submitted: { label: "Submitted", tone: "info", icon: ClockIcon },
  changes_requested: { label: "Changes requested", tone: "warning", icon: TriangleAlertIcon },
  approved: { label: "Approved", tone: "success", icon: CheckIcon },
  rejected: { label: "Rejected", tone: "danger", icon: XIcon },
  suspended: { label: "Suspended", tone: "warning", icon: PauseIcon },
  decommissioned: { label: "Decommissioned", tone: "neutral", icon: ArchiveIcon },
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
      <Icon icon={icon} />
      {children ?? label}
    </Badge>
  );
}
