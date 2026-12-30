import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { DialogContent } from "../dialog/dialog";
export {
  DialogRoot as SheetRoot,
  DialogTrigger as SheetTrigger,
  DialogClose as SheetClose,
  DialogTitle as SheetTitle,
  DialogDescription as SheetDescription,
} from "../dialog/dialog";
export type SheetContentProps = ComponentProps<typeof DialogContent> & { side?: "left" | "right" };
export function SheetContent({ className, side = "right", ...props }: SheetContentProps) {
  return (
    <DialogContent {...props} data-side={side} className={withClassName("rai-sheet", className)} />
  );
}
