import { useRef, type ComponentProps } from "react";
import { Button } from "../button/button";
import { SearchInput } from "../search-input/search-input";
import { withClassName } from "../../internal/utils/class-name";

export type FilterBarProps = Omit<ComponentProps<"search">, "onChange" | "onReset"> & {
  /** Accessible name for the search region and input, also used as the placeholder. */
  label: string;
  query: string;
  onQueryChange: (value: string) => void;
  /** Reset additional filters after the query clears. Omit to hide the button. */
  onReset?: () => void;
  resetLabel?: string;
};

/** Controlled search with optional filters. The parent owns the results and filter values. */
export function FilterBar({
  label,
  query,
  onQueryChange,
  onReset,
  resetLabel = "Reset filters",
  children,
  className,
  ...props
}: FilterBarProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <search aria-label={label} {...props} className={withClassName("rai-filter-bar", className)}>
      <SearchInput
        ref={input}
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(event) => onQueryChange(event.currentTarget.value)}
      />
      {children}
      {onReset && (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            onQueryChange("");
            onReset();
            input.current?.focus();
          }}
        >
          {resetLabel}
        </Button>
      )}
    </search>
  );
}
