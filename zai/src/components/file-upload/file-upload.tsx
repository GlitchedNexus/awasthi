import type { ComponentProps } from "react";
import { withClassName } from "../../class-name";
export type FileUploadProps = Omit<
  ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "children"
> & {
  onFilesChange?: (files: File[]) => void;
};
export function FileUpload({ className, onChange, onFilesChange, ...props }: FileUploadProps) {
  return (
    <input
      {...props}
      className={withClassName("zai-file-upload", className)}
      type="file"
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? []);
        onChange?.(event);
        onFilesChange?.(files);
      }}
    />
  );
}
