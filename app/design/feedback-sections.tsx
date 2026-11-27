import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Presence } from "@/ui/motion";
import { Skeleton } from "@/ui/skeleton";
import { KitSection } from "./kit-section";

export function FeedbackSections() {
  const [showPresence, setShowPresence] = useState(false);

  return (
    <>
      <KitSection id="skeleton" title="Skeleton">
        <div aria-hidden="true" className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="grid gap-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      </KitSection>

      <KitSection id="sonner" title="Sonner toast">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-11 px-4"
            onClick={() => toast.success("Cell saved")}
          >
            Show success
          </Button>
          <Button
            variant="outline"
            className="min-h-11 px-4"
            onClick={() => toast.info("Address copied")}
          >
            Show info
          </Button>
          <Button
            variant="outline"
            className="min-h-11 px-4"
            onClick={() => toast.warning("Low accuracy")}
          >
            Show warning
          </Button>
          <Button
            variant="outline"
            className="min-h-11 px-4"
            onClick={() => toast.error("Copy failed")}
          >
            Show error
          </Button>
          <Button
            variant="outline"
            className="min-h-11 px-4"
            onClick={() => toast.loading("Finding cell")}
          >
            Show loading
          </Button>
        </div>
      </KitSection>

      <KitSection id="presence" title="Presence">
        <Button
          variant="outline"
          className="min-h-11 px-4"
          onClick={() => setShowPresence((shown) => !shown)}
        >
          {showPresence ? "Hide presence" : "Show presence"}
        </Button>
        <Presence show={showPresence}>
          <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">
            Cell details
          </p>
        </Presence>
      </KitSection>
    </>
  );
}
