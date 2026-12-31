import { withClassName } from "../../internal/utils/class-name";
import { Alert, type AlertProps } from "../alert/alert";
import { Button } from "../button/button";
import { XIcon } from "lucide-react";
import { Icon } from "../icon/icon";
export type BannerProps = AlertProps & { onDismiss?: () => void; dismissLabel?: string };
export function Banner({
  className,
  action,
  onDismiss,
  dismissLabel = "Dismiss announcement",
  ...props
}: BannerProps) {
  return (
    <Alert
      {...props}
      className={withClassName("rai-banner", className)}
      action={
        onDismiss ? (
          <>
            {action}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={dismissLabel}
              onClick={onDismiss}
            >
              <Icon icon={XIcon} />
            </Button>
          </>
        ) : (
          action
        )
      }
    />
  );
}
