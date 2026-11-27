import { KitSection } from "./kit-section";
import { LabeledSlider } from "@/ui/labeled-slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";
import { Switch } from "@/ui/switch";

export function FormSections() {
  return (
    <>
      <KitSection id="switch" title="Switch">
        <div className="flex items-center gap-3">
          <Switch id="grid-switch" />
          <label htmlFor="grid-switch" className="text-sm font-medium">
            Grid
          </label>
        </div>
        <div className="flex items-center gap-3">
          <Switch id="labels-switch" defaultChecked />
          <label htmlFor="labels-switch" className="text-sm font-medium">
            Labels
          </label>
        </div>
        <div className="flex items-center gap-3">
          <Switch id="locked-switch" defaultChecked disabled />
          <label htmlFor="locked-switch" className="text-sm font-medium">
            Locked
          </label>
        </div>
      </KitSection>

      <KitSection id="select" title="Select">
        <div className="grid gap-1.5">
          <span id="map-type-label" className="text-sm font-medium">
            Map type
          </span>
          <Select defaultValue="map">
            <SelectTrigger
              aria-labelledby="map-type-label"
              className="min-h-11 w-full"
            >
              <SelectValue placeholder="Choose map type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="map">Map</SelectItem>
              <SelectItem value="satellite">Satellite</SelectItem>
              <SelectItem value="terrain">Terrain</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <span id="empty-map-type-label" className="text-sm font-medium">
            Empty select
          </span>
          <Select>
            <SelectTrigger
              aria-labelledby="empty-map-type-label"
              className="min-h-11 w-full"
            >
              <SelectValue placeholder="Choose map type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="map">Map</SelectItem>
              <SelectItem value="satellite">Satellite</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <span id="locked-map-type-label" className="text-sm font-medium">
            Locked select
          </span>
          <Select disabled>
            <SelectTrigger
              aria-labelledby="locked-map-type-label"
              className="min-h-11 w-full"
            >
              <SelectValue placeholder="Locked" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="map">Map</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </KitSection>

      <KitSection id="slider" title="Slider">
        <div className="grid gap-2">
          <span className="text-sm font-medium">Grid strength</span>
          <LabeledSlider
            label="Grid strength"
            defaultValue={[40]}
            min={0}
            max={100}
            step={1}
          />
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-medium">Label strength</span>
          <LabeledSlider
            label="Label strength"
            defaultValue={[60]}
            min={0}
            max={100}
            step={1}
          />
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-medium">Glow strength</span>
          <LabeledSlider
            label="Glow strength"
            defaultValue={[30]}
            min={0}
            max={100}
            step={1}
            disabled
          />
        </div>
      </KitSection>
    </>
  );
}
