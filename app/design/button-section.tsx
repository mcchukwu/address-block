import { Plus } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/ui/button";
import { KitSection } from "./kit-section";

export function ButtonSection() {
  const [saved, setSaved] = useState(0);

  return (
    <KitSection id="button" title="Button">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="lg"
          className="min-h-11 px-4"
          onClick={() => setSaved((count) => count + 1)}
        >
          Save
        </Button>
        <Button variant="outline" size="lg" className="min-h-11 px-4">
          Outline
        </Button>
        <Button variant="secondary" size="lg" className="min-h-11 px-4">
          Secondary
        </Button>
        <Button variant="ghost" size="lg" className="min-h-11 px-4">
          Ghost
        </Button>
        <Button variant="destructive" size="lg" className="min-h-11 px-4">
          Delete
        </Button>
        <Button variant="link" size="lg" className="min-h-11 px-4">
          Learn more
        </Button>
        <Button size="lg" className="min-h-11 px-4" disabled>
          Disabled
        </Button>
        <Button size="icon-lg" className="size-11" aria-label="Add cell">
          <Plus />
        </Button>
        <a
          href="#kit-button"
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "min-h-11 px-4",
          })}
        >
          Link button
        </a>
      </div>
      <p data-testid="saved-count" className="text-sm text-muted-foreground">
        Saved {saved} {saved === 1 ? "time" : "times"}
      </p>
    </KitSection>
  );
}
