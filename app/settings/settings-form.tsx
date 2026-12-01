import { useAppStore } from "../store";
import { LabeledSlider } from "@/ui/labeled-slider";
import {
  Heading,
  MAP_TYPES,
  MOTIONS,
  Row,
  SelectRow,
  SIDES,
  SwitchRow,
  ThemeRow,
} from "./settings-field";

export function SettingsForm() {
  const settings = useAppStore((state) => state.settings);
  const setTheme = useAppStore((state) => state.setTheme);
  const setMotion = useAppStore((state) => state.setMotion);
  const setMapType = useAppStore((state) => state.setMapType);
  const setGridVisible = useAppStore((state) => state.setGridVisible);
  const setGridStrength = useAppStore((state) => state.setGridStrength);
  const setControlVisible = useAppStore((state) => state.setControlVisible);
  const setControlSide = useAppStore((state) => state.setControlSide);

  return (
    <div className="grid gap-0">
      <Heading>Appearance</Heading>
      <ThemeRow value={settings.theme} onChange={setTheme} />
      <Heading>Accessibility</Heading>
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
      <SwitchRow
        label="Show locate control"
        checked={settings.controls.locate.visible}
        onChange={(visible) => setControlVisible("locate", visible)}
      />
      <SwitchRow
        label="Show check spot"
        checked={settings.controls.checkSpot.visible}
        onChange={(visible) => setControlVisible("checkSpot", visible)}
      />
    </div>
  );
}
