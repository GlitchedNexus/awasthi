import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Avatar, type AvatarProps } from "../avatar/avatar";
export type AvatarGroupProps = Omit<ComponentProps<"ul">, "children"> & {
  members: readonly { id: string; name: string; src?: string; initials?: string }[];
  limit?: number;
  size?: AvatarProps["size"];
};
export function AvatarGroup({
  members,
  limit = 5,
  size = "sm",
  className,
  ...props
}: AvatarGroupProps) {
  const visible = members.slice(0, Math.max(0, limit));
  const rest = members.slice(visible.length);
  return (
    <ul {...props} className={withClassName("rai-avatar-group", className)}>
      {visible.map(({ id, ...member }) => (
        <li key={id}>
          <Avatar {...member} size={size} />
        </li>
      ))}
      {rest.length > 0 && (
        <li>
          <Avatar
            className="rai-avatar-count"
            size={size}
            name={rest.map((person) => person.name).join(", ")}
            initials={`+${rest.length}`}
          />
        </li>
      )}
    </ul>
  );
}
