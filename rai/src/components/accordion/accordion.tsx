import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Accordion as Base } from "@base-ui/react/accordion";
import { ChevronDownIcon } from "lucide-react";
import { Icon } from "../icon/icon";

export const AccordionRoot = Base.Root;
export type AccordionItemProps = ComponentProps<typeof Base.Item>;
export function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <Base.Item {...props} className={withClassName("rai-accordion-item", className)} />;
}
export type AccordionTriggerProps = ComponentProps<typeof Base.Trigger> & {
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};
export function AccordionTrigger({
  className,
  children,
  headingLevel = 3,
  ...props
}: AccordionTriggerProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Base.Header render={<Heading />} className="rai-accordion-heading">
      <Base.Trigger {...props} className={withClassName("rai-accordion-trigger", className)}>
        {children}
        <Icon icon={ChevronDownIcon} className="rai-accordion-chevron" />
      </Base.Trigger>
    </Base.Header>
  );
}
export type AccordionPanelProps = ComponentProps<typeof Base.Panel>;
export function AccordionPanel({ className, ...props }: AccordionPanelProps) {
  return <Base.Panel {...props} className={withClassName("rai-accordion-panel", className)} />;
}
