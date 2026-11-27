import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Slider } from "./slider";

interface LabeledSliderProps extends ComponentProps<typeof Slider> {
  label: string;
}

export function LabeledSlider({ label, ...props }: LabeledSliderProps) {
  const container = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const thumbs = container.current?.querySelectorAll<HTMLElement>(
      '[role="slider"]',
    );
    if (!thumbs) {
      return;
    }
    thumbs.forEach((thumb, index) => {
      thumb.setAttribute(
        "aria-label",
        thumbs.length > 1 ? `${label} ${index + 1}` : label,
      );
    });
  }, [label]);

  return (
    <div ref={container} className="contents">
      <Slider aria-label={label} {...props} />
    </div>
  );
}
