import { Slider as BaseSlider } from "@base-ui/react/slider";
import { withClassName } from "../../class-name";
import type { Ref } from "react";

type Values = number | readonly number[];
export type SliderProps<Value extends Values = number> = Omit<
  BaseSlider.Root.Props<Value>,
  "children" | "orientation"
> & {
  ref?: Ref<HTMLDivElement>;
  label: string;
  getThumbLabel?: (index: number) => string;
};

export function Slider<Value extends Values = number>({
  label,
  className,
  getThumbLabel,
  ...props
}: SliderProps<Value>) {
  const values = props.value ?? props.defaultValue;
  const count = Array.isArray(values) ? values.length : 1;
  return (
    <BaseSlider.Root<Value> {...props} className={withClassName("zai-slider", className)}>
      <div className="zai-slider-heading">
        <BaseSlider.Label>{label}</BaseSlider.Label>
        <BaseSlider.Value className="zai-metadata" />
      </div>
      <BaseSlider.Control className="zai-slider-control">
        <BaseSlider.Track className="zai-slider-track">
          <BaseSlider.Indicator className="zai-slider-indicator" />
          {Array.from({ length: count }, (_, index) => (
            <BaseSlider.Thumb
              key={index}
              index={index}
              className="zai-slider-thumb"
              aria-label={
                getThumbLabel?.(index) ??
                (count > 1
                  ? `${label} ${index === 0 ? "minimum" : index === count - 1 ? "maximum" : index + 1}`
                  : undefined)
              }
            />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
