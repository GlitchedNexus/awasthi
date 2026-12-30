import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Alert } from "../alert/alert";
import { Button } from "../button/button";
import { FieldDescription, FieldError, FieldLabel, FieldRoot } from "../field/field";
import { Input } from "../input/input";
import { Textarea } from "../textarea/textarea";

export const AlertDialogRoot = AlertDialog.Root;
export const AlertDialogTrigger = AlertDialog.Trigger;
export const AlertDialogClose = AlertDialog.Close;

export function AlertDialogContent({
  className,
  ...props
}: ComponentProps<typeof AlertDialog.Popup>) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Backdrop className="rai-dialog-backdrop" />
      <AlertDialog.Popup {...props} className={withClassName("rai-dialog", className)} />
    </AlertDialog.Portal>
  );
}

export function AlertDialogTitle({
  className,
  ...props
}: ComponentProps<typeof AlertDialog.Title>) {
  return <AlertDialog.Title {...props} className={withClassName("rai-dialog-title", className)} />;
}

export function AlertDialogDescription({
  className,
  ...props
}: ComponentProps<typeof AlertDialog.Description>) {
  return (
    <AlertDialog.Description
      {...props}
      className={withClassName("rai-dialog-description", className)}
    />
  );
}

export type ConfirmDialogProps = {
  /** The element that opens the dialog. Leave it out when you control `open` yourself. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Name the action, for example "Reject application", rather than "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  /** Asks for a written reason, which `onConfirm` receives. */
  reason?: {
    label: string;
    description?: ReactNode;
    required?: boolean;
    requiredMessage?: ReactNode;
  };
  /** Text the person must type before confirming, such as the application code. */
  confirmationText?: string;
  /**
   * Runs the action. The dialog closes when it resolves. If it rejects, the dialog stays open and
   * shows `errorMessage`, so report the error details yourself.
   */
  onConfirm: (result: { reason: string }) => void | Promise<unknown>;
  errorMessage?: ReactNode;
};

/** Confirms a destructive or irreversible decision, such as rejecting or suspending. */
export function ConfirmDialog({
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  reason,
  confirmationText,
  onConfirm,
  errorMessage = "Something went wrong. Try again.",
}: ConfirmDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [reasonText, setReasonText] = useState("");
  const [typed, setTyped] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const phraseField = useRef<HTMLInputElement>(null);
  const open = openProp ?? uncontrolledOpen;

  const reasonMissing = reason?.required === true && reasonText.trim() === "";
  const phraseMismatch = confirmationText != null && typed !== confirmationText;

  function setOpen(next: boolean) {
    if (!next && pending) return;
    if (openProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  function reset() {
    setReasonText("");
    setTyped("");
    setSubmitted(false);
    setFailed(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (reasonMissing || phraseMismatch || pending) return;
    setPending(true);
    setFailed(false);
    try {
      await onConfirm({ reason: reasonText.trim() });
      setPending(false);
      if (openProp === undefined) setUncontrolledOpen(false);
      onOpenChange?.(false);
    } catch {
      setPending(false);
      setFailed(true);
    }
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) reset();
      }}
    >
      {trigger != null && <AlertDialog.Trigger render={trigger} />}
      <AlertDialogContent
        className="rai-confirm-dialog"
        initialFocus={() => reasonField.current ?? phraseField.current ?? cancel.current}
      >
        <AlertDialogTitle>{title}</AlertDialogTitle>
        {description != null && <AlertDialogDescription>{description}</AlertDialogDescription>}
        <form className="rai-confirm-form" noValidate onSubmit={handleSubmit}>
          {reason && (
            <FieldRoot invalid={submitted && reasonMissing}>
              <FieldLabel>{reason.label}</FieldLabel>
              <Textarea
                ref={reasonField}
                value={reasonText}
                onValueChange={setReasonText}
                required={reason.required}
              />
              {reason.description != null && (
                <FieldDescription>{reason.description}</FieldDescription>
              )}
              {submitted && reasonMissing && (
                <FieldError match>{reason.requiredMessage ?? "Enter a reason."}</FieldError>
              )}
            </FieldRoot>
          )}
          {confirmationText != null && (
            <FieldRoot invalid={submitted && phraseMismatch}>
              <FieldLabel>
                Type <span className="rai-confirm-phrase">{confirmationText}</span> to confirm
              </FieldLabel>
              <Input
                ref={phraseField}
                value={typed}
                onValueChange={setTyped}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              {submitted && phraseMismatch && (
                <FieldError match>Type {confirmationText} exactly to continue.</FieldError>
              )}
            </FieldRoot>
          )}
          {failed && <Alert tone="danger" title={errorMessage} />}
          <div className="rai-confirm-actions">
            <AlertDialog.Close
              render={<Button ref={cancel} variant="secondary" />}
              disabled={pending}
            >
              {cancelLabel}
            </AlertDialog.Close>
            <Button
              type="submit"
              variant={tone}
              disabled={pending}
              focusableWhenDisabled
              aria-busy={pending || undefined}
            >
              {confirmLabel}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog.Root>
  );
}
