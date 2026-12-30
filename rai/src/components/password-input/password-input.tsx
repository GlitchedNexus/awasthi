import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Input, type InputProps } from "../input/input";
import { Icon } from "../icon/icon";
import { withClassName } from "../../internal/utils/class-name";

export type PasswordInputProps = Omit<InputProps, "type" | "children"> & {
  showLabel?: string;
  hideLabel?: string;
};
export function PasswordInput({
  className,
  showLabel = "Show password",
  hideLabel = "Hide password",
  disabled,
  ...props
}: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  return (
    <span className="rai-password">
      <Input
        autoComplete="current-password"
        {...props}
        disabled={disabled}
        className={withClassName("rai-password-input", className)}
        type={shown ? "text" : "password"}
      />
      <button
        type="button"
        disabled={disabled}
        aria-label={shown ? hideLabel : showLabel}
        onClick={() => setShown(!shown)}
      >
        <Icon icon={shown ? EyeOffIcon : EyeIcon} />
      </button>
    </span>
  );
}
