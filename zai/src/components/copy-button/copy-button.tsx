import { useEffect, useState } from "react";
import { Button, type ButtonProps } from "../button/button";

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
        <svg
          aria-hidden="true"
          className="zai-copy-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          {state === "copied" ? (
            <path d="m2 8 4 4 8-9" />
          ) : state === "failed" ? (
            <path d="M8 2v8m0 2v2" />
          ) : (
            <path d="M5.75 5.75h8.5v8.5h-8.5zM10 4V1.75H1.75V10H4" />
          )}
        </svg>
        {feedback || label}
      </Button>
      <output className="zai-copy-status">{feedback}</output>
    </>
  );
}
