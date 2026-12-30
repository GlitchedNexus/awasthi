import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { MenuRoot, MenuTrigger, MenuContent, MenuItem } from "../menu/menu";
import { Button, type ButtonProps } from "../button/button";
import { Icon } from "../icon/icon";
import { withClassName } from "../../internal/utils/class-name";

export type AppSwitcherProps = Omit<ButtonProps, "children" | "onSelect" | "value" | "onChange"> & {
  apps: readonly { id: string; label: string; disabled?: boolean }[];
  value: string;
  onValueChange: (id: string) => void;
  label?: string;
};
export function AppSwitcher({
  apps,
  value,
  onValueChange,
  label = "Switch app",
  disabled,
  className,
  ...props
}: AppSwitcherProps) {
  const active = apps.find((app) => app.id === value);
  return (
    <MenuRoot>
      <MenuTrigger
        render={
          <Button
            variant="secondary"
            disabled={disabled || !apps.length}
            {...props}
            className={withClassName("rai-app-switcher", className)}
            aria-label={active ? label + ", " + active.label : label}
          />
        }
      >
        <span>{active?.label ?? label}</span>
        <Icon icon={ChevronDownIcon} />
      </MenuTrigger>
      <MenuContent aria-label={label}>
        {apps.map((app) => (
          <MenuItem
            key={app.id}
            aria-current={app.id === value || undefined}
            disabled={app.disabled}
            onClick={() => {
              if (app.id !== value) onValueChange(app.id);
            }}
          >
            {app.label}
            {app.id === value && <Icon icon={CheckIcon} />}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  );
}
