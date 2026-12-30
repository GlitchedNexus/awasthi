import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import type { ReactNode } from "react";
export type DescriptionListProps = Omit<ComponentProps<"dl">, "children"> & {
  items: readonly { term: string; description: ReactNode }[];
  stacked?: boolean;
};
export function DescriptionList({ items, stacked, className, ...props }: DescriptionListProps) {
  return (
    <dl
      {...props}
      data-stacked={stacked || undefined}
      className={withClassName("rai-description-list", className)}
    >
      {items.map(({ term, description }) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{description}</dd>
        </div>
      ))}
    </dl>
  );
}
