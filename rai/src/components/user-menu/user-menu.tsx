import { Avatar, avatarInitials } from "../avatar/avatar";
import { MenuRoot, MenuTrigger, MenuContent } from "../menu/menu";
import { Button, type ButtonProps } from "../button/button";
import { withClassName } from "../../internal/utils/class-name";
export type UserMenuProps = Omit<ButtonProps, "name"> & {
  name: string;
  src?: string;
  label?: string;
};
export function UserMenu({
  name,
  src,
  label = "Account",
  children,
  className,
  ...props
}: UserMenuProps) {
  const initials = avatarInitials(name);
  return (
    <MenuRoot>
      <MenuTrigger
        render={
          <Button
            variant="secondary"
            aria-label={`${initials}, ${label}, ${name}`}
            {...props}
            className={withClassName("rai-user-menu", className)}
          />
        }
      >
        <Avatar initials={initials} aria-hidden="true" name={name} size="sm" src={src} />
      </MenuTrigger>
      <MenuContent aria-label={label} positionerProps={{ align: "end" }}>
        {children}
      </MenuContent>
    </MenuRoot>
  );
}
