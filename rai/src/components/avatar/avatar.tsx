import type { ComponentProps } from "react";
import { withClassName } from "../../internal/utils/class-name";
import { Avatar as Base } from "@base-ui/react/avatar";
export type AvatarProps = Omit<ComponentProps<typeof Base.Root>, "children"> & {
  name: string;
  src?: string;
  initials?: string;
  size?: "sm" | "md" | "lg";
};

// Keep combining marks and joined characters with their base letter.
let graphemes: Intl.Segmenter | undefined;
function firstCharacter(word = "") {
  if (!Intl.Segmenter) return Array.from(word)[0];
  graphemes ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return graphemes.segment(word).containing(0)?.segment;
}

export function avatarInitials(name: string) {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? [words[0], words.at(-1)] : words)
    .map(firstCharacter)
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
      className={withClassName("rai-avatar", className)}
    >
      {src && <Base.Image src={src} alt="" className="rai-avatar-image" />}
      <Base.Fallback>{initials ?? avatarInitials(name)}</Base.Fallback>
    </Base.Root>
  );
}
