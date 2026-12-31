import { type ComponentProps, useEffect, useRef, useState } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { CopyButton } from "../copy-button/copy-button";
export type CodeBlockProps = Omit<ComponentProps<"figure">, "children"> & {
  code: string;
  language?: "text" | "json";
  label: string;
  copyLabel?: string;
  hideCopy?: boolean;
};
export function CodeBlock({
  code,
  language = "text",
  label,
  copyLabel,
  hideCopy,
  className,
  ...props
}: CodeBlockProps) {
  const pane = useRef<HTMLPreElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const element = pane.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    // Watch the code too, because content and font changes can alter its width independently.
    const observer = new ResizeObserver(() =>
      setOverflow(element.scrollWidth > element.clientWidth),
    );
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return (
    <figure {...props} className={withClassName("rai-code-block", className)}>
      <figcaption>
        {label}
        {!hideCopy && <CopyButton text={code} label={copyLabel} />}
      </figcaption>
      <pre
        ref={pane}
        tabIndex={overflow ? 0 : undefined}
        role={overflow ? "region" : undefined}
        aria-label={overflow ? label : undefined}
      >
        <code>{language === "json" ? <Json code={code} /> : code}</code>
      </pre>
    </figure>
  );
}

function Json({ code }: { code: string }) {
  const parts = code.split(
    /("(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
  );
  return parts.map((part, index) => {
    if (index % 2 === 0) return part;
    const type = part.startsWith('"')
      ? /^\s*:/.test(parts[index + 1] ?? "")
        ? "key"
        : "string"
      : "literal";
    return (
      <span key={index} data-token={type}>
        {part}
      </span>
    );
  });
}
