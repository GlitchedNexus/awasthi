export type LoaderProps = {
  label?: string;
};

export function Loader({ label = "Loading" }: LoaderProps) {
  return (
    <output className="zai-loader" aria-label={label}>
      <span aria-hidden="true" className="zai-loader-dots" />
    </output>
  );
}
