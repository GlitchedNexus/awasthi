import { useEffect, useState } from "react";
import { CheckIcon, CircleAlertIcon, CopyIcon } from "lucide-react";
import { Button, type ButtonProps } from "../button/button";
import { Icon } from "../icon/icon";

export type CopyButtonProps = Omit<ButtonProps, "children" | "type"> & {
  text: string;
  label?: string;
};

type CopyAttempt = { text: string; state: "pending" | "copied" | "failed" };

export function CopyButton({ text, label = "Copy", onClick, ...props }: CopyButtonProps) {
  const [attempt, setAttempt] = useState<CopyAttempt>();
  const state = attempt?.text === text ? attempt.state : "idle";

  useEffect(() => {
    if (!attempt || attempt.state === "pending") return;
    const timeout = setTimeout(() => setAttempt(undefined), 2500);
    return () => clearTimeout(timeout);
  }, [attempt]);

  async function copy() {
    const pending: CopyAttempt = { text, state: "pending" };
    setAttempt(pending);
    let result: CopyAttempt;
    try {
      await navigator.clipboard.writeText(text);
      result = { text, state: "copied" };
    } catch {
      result = { text, state: "failed" };
    }
    // A newer copy may already be in flight if the row changed.
    setAttempt((current) => (current === pending ? result : current));
  }

  const feedback = state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "";
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        {...props}
        type="button"
        aria-busy={state === "pending"}
        data-copy-state={state}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented && state !== "pending") void copy();
        }}
      >
        <Icon
          className="zai-copy-icon"
          icon={state === "copied" ? CheckIcon : state === "failed" ? CircleAlertIcon : CopyIcon}
        />
        {feedback || label}
      </Button>
      <output className="zai-copy-status">{feedback}</output>
    </>
  );
}
