import type { ReactNode } from "react";
import { MAP_TYPES } from "../map/types";
import type {
  ControlSide,
  MotionPreference,
  ThemePreference,
} from "../store-schema";
import { Button } from "@/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";
import { Switch } from "@/ui/switch";

interface Choice<T extends string> {
  value: T;
  label: string;
}

export { MAP_TYPES };

export const SIDES: ReadonlyArray<Choice<ControlSide>> = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export const MOTIONS: ReadonlyArray<Choice<MotionPreference>> = [
  { value: "system", label: "System" },
  { value: "reduced", label: "Reduced" },
  { value: "full", label: "Full" },
];

const THEMES: ReadonlyArray<Choice<ThemePreference>> = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span
        data-settings-label
        className="min-w-0 flex-1 text-sm leading-5 font-medium"
      >
        {label}
      </span>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h3 className="pt-2 text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
      {children}
    </h3>
  );
}

export function ThemeRow({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (value: ThemePreference) => void;
}) {
  return (
    <Row label="Theme">
      <div role="group" aria-label="Theme" className="flex items-center gap-1">
        {THEMES.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant={option.value === value ? "default" : "outline"}
            aria-pressed={option.value === value}
            className="min-h-11 px-2.5"
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </Row>
  );
}

export function SelectRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<Choice<T>>;
  onChange: (value: T) => void;
}) {
  return (
    <Row label={label}>
      <Select
        value={value}
        onValueChange={(next) => {
          const option = options.find((item) => item.value === next);
          if (option) {
            onChange(option.value);
          }
        }}
      >
        <SelectTrigger aria-label={label} className="min-h-11 w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Row>
  );
}

export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Row label={label}>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </Row>
  );
}
