import { Dialog } from "@base-ui/react/dialog";
import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";

export const DialogRoot = Dialog.Root;
export const DialogTrigger = Dialog.Trigger;
export const DialogClose = Dialog.Close;

export function DialogContent({ className, ...props }: ComponentProps<typeof Dialog.Popup>) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="zai-dialog-backdrop" />
      <Dialog.Popup {...props} className={withClassName("zai-dialog", className)} />
    </Dialog.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof Dialog.Title>) {
  return <Dialog.Title {...props} className={withClassName("zai-dialog-title", className)} />;
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof Dialog.Description>) {
  return (
    <Dialog.Description {...props} className={withClassName("zai-dialog-description", className)} />
  );
}
