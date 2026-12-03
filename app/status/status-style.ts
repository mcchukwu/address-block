import { CircleCheck, CircleX, TriangleAlert, Wrench } from "lucide-react";
import type { ServiceState } from "./content";

export const STATUS_LINK =
  "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

export const STATE_STYLE: Record<
  ServiceState,
  {
    label: string;
    icon: typeof CircleCheck;
    tone: string;
  }
> = {
  operational: {
    label: "Operational",
    icon: CircleCheck,
    tone: "text-success",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    tone: "text-info",
  },
  degraded: {
    label: "Degraded",
    icon: TriangleAlert,
    tone: "text-warning",
  },
  outage: {
    label: "Down",
    icon: CircleX,
    tone: "text-destructive",
  },
};

export const OVERALL_STYLE: Record<
  ServiceState,
  { icon: typeof CircleCheck; panel: string; iconTone: string }
> = {
  operational: {
    icon: CircleCheck,
    panel: "border-success/40 bg-success/10",
    iconTone: "text-success",
  },
  maintenance: {
    icon: Wrench,
    panel: "border-info/40 bg-info/10",
    iconTone: "text-info",
  },
  degraded: {
    icon: TriangleAlert,
    panel: "border-warning/40 bg-warning/10",
    iconTone: "text-warning",
  },
  outage: {
    icon: CircleX,
    panel: "border-destructive/40 bg-destructive/10",
    iconTone: "text-destructive",
  },
};
