import type { ComponentProps, ReactNode } from "react";
import { cn } from "cn";
import { Button } from "@/ui/button";
import { useWideScreen } from "../use-wide-screen";

interface ActionButtonProps extends ComponentProps<typeof Button> {
  icon: ReactNode;
  label: string;
  visibleLabel?: string;
}

export function ActionButton({
  icon,
  label,
  visibleLabel = label,
  className,
  variant = "outline",
  size = "lg",
  type = "button",
  ...props
}: ActionButtonProps) {
  const wide = useWideScreen();

  return (
    <span className="action-button relative flex w-full">
      <Button
        {...props}
        type={type}
        variant={variant}
        size={size}
        aria-label={label}
        className={cn("min-h-11 w-full gap-2 px-0", wide && "px-2", className)}
      >
        {icon}
        {wide ? <span className="truncate">{visibleLabel}</span> : null}
      </Button>
      {wide ? null : (
        <span
          role="tooltip"
          className="action-tooltip pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-md bg-foreground px-3 py-1.5 text-xs whitespace-nowrap text-background opacity-0"
        >
          {label}
        </span>
      )}
    </span>
  );
}
