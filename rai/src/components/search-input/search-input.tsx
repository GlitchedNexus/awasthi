import { SearchIcon } from "lucide-react";
import { Icon } from "../icon/icon";
import { Input, type InputProps } from "../input/input";
import { withClassName } from "../../internal/utils/class-name";

export type SearchInputProps = Omit<InputProps, "type" | "children">;

export function SearchInput({ className, ...props }: SearchInputProps) {
  return (
    <span className="rai-search">
      <Icon icon={SearchIcon} />
      <Input {...props} type="search" className={withClassName("rai-search-input", className)} />
    </span>
  );
}
