import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";
import { Avatar as Base } from "@base-ui/react/avatar";
export type AvatarProps = Omit<ComponentProps<typeof Base.Root>, "children"> & {
  name: string;
  src?: string;
  initials?: string;
  size?: "sm" | "md" | "lg";
};
export function avatarInitials(name: string) {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? [words[0], words.at(-1)] : words)
    .map((word) => Array.from(word ?? "")[0])
    .join("")
    .toUpperCase();
}
export function Avatar({ name, src, initials, size = "md", className, ...props }: AvatarProps) {
  return (
    <Base.Root
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The image may be rendered as text initials.
      role="img"
      aria-label={name}
      {...props}
      data-size={size}
      className={withClassName("zai-avatar", className)}
    >
      {src && <Base.Image src={src} alt="" className="zai-avatar-image" />}
      <Base.Fallback>{initials ?? avatarInitials(name)}</Base.Fallback>
    </Base.Root>
  );
}
