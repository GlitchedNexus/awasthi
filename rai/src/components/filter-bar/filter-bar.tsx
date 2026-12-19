import { useRef, type ComponentProps } from "react";
import { Button } from "../button/button";
import { SearchInput } from "../search-input/search-input";
import { withClassName } from "../../class-name";
export type FilterBarProps = Omit<ComponentProps<"search">, "onChange" | "onReset"> & {
  label: string;
  query: string;
  onQueryChange: (value: string) => void;
  onReset?: () => void;
  resetLabel?: string;
};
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
