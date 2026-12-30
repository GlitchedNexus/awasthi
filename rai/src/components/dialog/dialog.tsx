import { Dialog } from "@base-ui/react/dialog";
import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";

export const DialogRoot = Dialog.Root;
export const DialogTrigger = Dialog.Trigger;
export const DialogClose = Dialog.Close;

export function DialogContent({ className, ...props }: ComponentProps<typeof Dialog.Popup>) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="rai-dialog-backdrop" />
      <Dialog.Popup {...props} className={withClassName("rai-dialog", className)} />
    </Dialog.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof Dialog.Title>) {
  return <Dialog.Title {...props} className={withClassName("rai-dialog-title", className)} />;
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof Dialog.Description>) {
  return (
    <Dialog.Description {...props} className={withClassName("rai-dialog-description", className)} />
  );
}
