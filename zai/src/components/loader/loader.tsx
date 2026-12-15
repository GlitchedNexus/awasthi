export type LoaderProps = {
  /**
   * Names what is loading for screen readers, for example "Loading applications". It is not
   * shown, so every loader looks the same whatever the label.
   */
  label?: string;
};

export function Loader({ label = "Loading" }: LoaderProps) {
  return (
    <output className="zai-loader" aria-label={label}>
      <span aria-hidden="true" className="zai-loader-dots" />
    </output>
  );
}
