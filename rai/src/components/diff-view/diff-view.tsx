import { ArrowRightIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Icon } from "../icon/icon";

export type DiffChange = {
  /** A stable key, such as the field name. */
  field: string;
  /** The field's display name. Defaults to `field`. */
  label?: ReactNode;
  /** The old value. `null`, `undefined`, and empty strings read as "Not set". */
  before?: ReactNode;
  after?: ReactNode;
};

export type DiffViewLabels = {
  before?: string;
  after?: string;
  notSet?: string;
};

export type DiffViewProps = ComponentProps<"div"> & {
  changes: readonly DiffChange[];
  /** Shown when there are no changes. */
  empty?: ReactNode;
  labels?: DiffViewLabels;
};

function isSet(value: ReactNode) {
  return value != null && value !== "" && value !== false;
}

/**
 * Field-by-field changes to a record, old value then new. Screen readers hear "Before" and
 * "After" with each value, so the meaning does not depend on color or strikethrough.
 */
export function DiffView({
  changes,
  empty = "No changes",
  labels,
  className,
  ...props
}: DiffViewProps) {
  const before = labels?.before ?? "Before";
  const after = labels?.after ?? "After";
  const notSet = labels?.notSet ?? "Not set";
  return (
    <div {...props} className={withClassName("rai-diff", className)}>
      {changes.length === 0 ? (
        <p className="rai-diff-empty">{empty}</p>
      ) : (
        <dl className="rai-diff-list">
          {changes.map((change) => {
            const hadValue = isSet(change.before);
            const hasValue = isSet(change.after);
            const kind = !hadValue ? "added" : !hasValue ? "removed" : "changed";
            return (
              <div key={change.field} className="rai-diff-row" data-kind={kind}>
                <dt className="rai-diff-field">{change.label ?? change.field}</dt>
                <dd className="rai-diff-value" data-side="before">
                  <span className="rai-diff-side">{before}: </span>
                  {hadValue ? (
                    <del>{change.before}</del>
                  ) : (
                    <span className="rai-diff-unset">{notSet}</span>
                  )}
                </dd>
                <dd className="rai-diff-value" data-side="after">
                  <Icon icon={ArrowRightIcon} directional className="rai-diff-arrow" />
                  <span className="rai-diff-side">{after}: </span>
                  {hasValue ? (
                    <ins>{change.after}</ins>
                  ) : (
                    <span className="rai-diff-unset">{notSet}</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}
