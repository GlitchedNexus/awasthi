import { Logo } from "../logo/logo";
export type LoaderProps = {
  variant?: "dots" | "lattice";
  /**
   * Names what is loading for screen readers, for example "Loading applications". It is not
   * shown, so every loader looks the same whatever the label.
   */
  label?: string;
};

export function Loader({ label = "Loading", variant = "dots" }: LoaderProps) {
  return (
    <output className="zai-loader" aria-label={label}>
      {variant === "lattice" ? (
        <Logo size={20} className="zai-loader-mark" />
      ) : (
        <span aria-hidden="true" className="zai-loader-dots" />
      )}
    </output>
  );
}
