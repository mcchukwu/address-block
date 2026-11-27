import { useAppStore } from "../store";
import { LabeledSlider } from "@/ui/labeled-slider";
import {
  ACCENTS,
  Heading,
  MAP_TYPES,
  MOTIONS,
  Row,
  SelectRow,
  SIDES,
  SwitchRow,
  THEMES,
} from "./settings-field";

export function SettingsForm() {
  const settings = useAppStore((state) => state.settings);
  const setTheme = useAppStore((state) => state.setTheme);
  const setAccent = useAppStore((state) => state.setAccent);
  const setMotion = useAppStore((state) => state.setMotion);
  const setMapType = useAppStore((state) => state.setMapType);
  const setGridVisible = useAppStore((state) => state.setGridVisible);
  const setGridStrength = useAppStore((state) => state.setGridStrength);
  const setControlVisible = useAppStore((state) => state.setControlVisible);
  const setControlSide = useAppStore((state) => state.setControlSide);

  return (
    <div className="grid gap-1">
      <Heading>Appearance</Heading>
      <SelectRow
        label="Theme"
        value={settings.theme}
        options={THEMES}
        onChange={setTheme}
      />
      <SelectRow
        label="Accent"
        value={settings.accent}
        options={ACCENTS}
        onChange={setAccent}
      />
      <SelectRow
        label="Motion"
        value={settings.motion}
        options={MOTIONS}
        onChange={setMotion}
      />

      <Heading>Map</Heading>
      <SelectRow
        label="Map type"
        value={settings.mapType}
        options={MAP_TYPES}
        onChange={setMapType}
      />
      <SwitchRow
        label="Show grid"
        checked={settings.gridVisible}
        onChange={setGridVisible}
      />
      <Row label="Grid strength">
        <LabeledSlider
          label="Grid strength"
          className="w-36"
          value={[Math.round(settings.gridStrength * 100)]}
          onValueChange={(next) => setGridStrength((next[0] ?? 100) / 100)}
          min={0}
          max={100}
          step={5}
        />
      </Row>

      <Heading>Map controls</Heading>
      <SwitchRow
        label="Show zoom control"
        checked={settings.controls.zoom.visible}
        onChange={(visible) => setControlVisible("zoom", visible)}
      />
      <SelectRow
        label="Zoom control side"
        value={settings.controls.zoom.side}
        options={SIDES}
        onChange={(side) => setControlSide("zoom", side)}
      />
      <SwitchRow
        label="Show map type control"
        checked={settings.controls.mapType.visible}
        onChange={(visible) => setControlVisible("mapType", visible)}
      />
      <SelectRow
        label="Map type control side"
        value={settings.controls.mapType.side}
        options={SIDES}
        onChange={(side) => setControlSide("mapType", side)}
      />
    </div>
  );
}
