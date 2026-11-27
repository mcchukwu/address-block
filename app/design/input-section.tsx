import { Input } from "@/ui/input";
import { KitSection } from "./kit-section";

export function InputSection() {
  return (
    <KitSection id="input" title="Input">
      <div className="grid gap-1.5">
        <label htmlFor="cell-name" className="text-sm font-medium">
          Cell name
        </label>
        <Input
          id="cell-name"
          className="min-h-11"
          placeholder="Four words"
        />
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="filled-input" className="text-sm font-medium">
          Filled input
        </label>
        <Input
          id="filled-input"
          className="min-h-11"
          defaultValue="alpha.bravo.charlie.delta"
        />
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="invalid-code" className="text-sm font-medium">
          Invalid code
        </label>
        <Input
          id="invalid-code"
          className="min-h-11"
          defaultValue="not-a-code"
          aria-invalid="true"
          aria-describedby="invalid-code-error"
        />
        <p id="invalid-code-error" className="text-sm text-destructive">
          Use base32 or four dotted words.
        </p>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="disabled-input" className="text-sm font-medium">
          Disabled input
        </label>
        <Input
          id="disabled-input"
          className="min-h-11"
          defaultValue="Locked"
          disabled
        />
      </div>
    </KitSection>
  );
}
