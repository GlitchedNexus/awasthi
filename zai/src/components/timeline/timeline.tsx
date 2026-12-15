import { createContext, use, type ComponentProps, type ReactNode } from "react";
import { withClassName } from "../../class-name";
import { Icon, type LucideIcon } from "../icon/icon";

type TimeFormat = { locale?: string; timeZone?: string; formatTime?: (date: Date) => string };

const TimeFormatContext = createContext<TimeFormat>({});

export type TimelineProps = ComponentProps<"ol"> & {
  /**
   * Locale for timestamps. Set it, with `timeZone`, when you render on the server so the
   * server and browser produce the same text.
   */
  locale?: string;
  timeZone?: string;
  /** Replaces the default date and time format, for example with relative times. */
  formatTime?: (date: Date) => string;
};

/** An ordered list of events, such as review decisions and changes. Name it with `aria-label`. */
export function Timeline({ locale, timeZone, formatTime, className, ...props }: TimelineProps) {
  return (
    <TimeFormatContext value={{ locale, timeZone, formatTime }}>
      <ol {...props} className={withClassName("zai-timeline", className)} />
    </TimeFormatContext>
  );
}

export type TimelineItemProps = Omit<ComponentProps<"li">, "title"> & {
  /** What happened, for example "Approved". It must make sense without the icon or color. */
  title: ReactNode;
  /** Who did it. */
  actor?: ReactNode;
  /** When it happened: a `Date` or an ISO 8601 string. */
  time?: Date | string;
  icon?: LucideIcon;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
};

export function TimelineItem({
  title,
  actor,
  time,
  icon,
  tone = "neutral",
  children,
  className,
  ...props
}: TimelineItemProps) {
  const format = use(TimeFormatContext);
  const date = time == null ? undefined : new Date(time);
  const valid = date != null && !Number.isNaN(date.getTime());
  return (
    <li {...props} className={withClassName("zai-timeline-item", className)} data-tone={tone}>
      <span className="zai-timeline-marker">
        {icon ? <Icon icon={icon} /> : <span className="zai-timeline-dot" aria-hidden="true" />}
      </span>
      <div className="zai-timeline-header">
        <span className="zai-timeline-title">{title}</span>
        {actor != null && <span className="zai-timeline-actor">{actor}</span>}
        {valid && (
          <time
            className="zai-timeline-time"
            dateTime={date.toISOString()}
            title={absolute(date, format)}
          >
            {format.formatTime ? format.formatTime(date) : absolute(date, format)}
          </time>
        )}
      </div>
      {children != null && <div className="zai-timeline-body">{children}</div>}
    </li>
  );
}

function absolute(date: Date, { locale, timeZone }: TimeFormat) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date);
}
