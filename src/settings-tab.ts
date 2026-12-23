import { ui } from "./locale.ts";
import {
  PluginSettingTab,
  type SettingDefinitionItem,
  type SettingDefinition,
} from "obsidian";
import type Glance from "./main.ts";
import { defaults, limits, type Preferences } from "./settings.ts";

export class GlanceSettingsTab extends PluginSettingTab {
  constructor(private glance: Glance) {
    super(glance.app, glance);
  }
  getControlValue(key: string) {
    const value = this.glance.preferences[key as keyof Preferences];
    return key === "depth" ? String(value) : value;
  }
  async setControlValue(key: string, value: unknown) {
    if (!Object.hasOwn(defaults, key)) return;
    const save = this.glance.configure({
      [key]: key === "depth" ? Number(value) : value,
    });
    if (["themeAccent", "themeFont", "baseline"].includes(key))
      this.refreshDomState();
    await save;
  }
  async reset() {
    await this.glance.configure(defaults);
    this.update();
  }
  getSettingDefinitions(): SettingDefinitionItem<keyof Preferences>[] {
    const slider = (
      name: string,
      key: Exclude<keyof typeof limits, "depth">,
      unit: string,
      visible?: () => boolean,
      desc?: string,
    ): SettingDefinition<keyof Preferences> => ({
      name,
      desc,
      visible,
      control: {
        key,
        type: "slider",
        ...limits[key],
        defaultValue: defaults[key],
        displayFormat: (value) => value + unit,
      },
    });
    return [
      {
        type: "group",
        heading: ui.appearance,
        items: [
          {
            name: ui.side,
            desc: ui.sideHint,
            control: {
              type: "dropdown",
              key: "side",
              options: { right: ui.right, left: ui.left },
            },
          },
          {
            name: ui.depth,
            desc: ui.depthHint,
            control: {
              type: "dropdown",
              key: "depth",
              options: {
                1: ui.first,
                2: "H1–H2",
                3: "H1–H3",
                4: "H1–H4",
                5: "H1–H5",
                6: "H1–H6",
              },
            },
          },
          {
            name: ui.accent,
            desc: ui.accentHint,
            control: { type: "toggle", key: "themeAccent" },
          },
          {
            name: ui.color,
            visible: () => !this.glance.preferences.themeAccent,
            control: { type: "color", key: "color" },
          },
        ],
      },
      {
        type: "group",
        heading: ui.panel,
        items: [
          {
            name: ui.font,
            desc: ui.fontHint,
            control: { type: "toggle", key: "themeFont" },
          },
          slider(
            ui.fontSize,
            "fontSize",
            "px",
            () => !this.glance.preferences.themeFont,
          ),
          slider(ui.spacing, "spacing", "px"),
          slider(ui.opacity, "opacity", "%", undefined, ui.opacityHint),
        ],
      },
      {
        type: "group",
        heading: ui.mouse,
        items: [
          slider(ui.opening, "openDelay", "ms"),
          slider(ui.closing, "closeDelay", "ms"),
        ],
      },
      {
        type: "group",
        heading: ui.tracking,
        items: [
          {
            name: ui.baseline,
            desc: ui.baselineHint,
            control: {
              type: "dropdown",
              key: "baseline",
              options: { pixels: ui.pixels, percent: ui.percent },
            },
          },
          slider(
            ui.distance,
            "pixels",
            "px",
            () => this.glance.preferences.baseline === "pixels",
          ),
          slider(
            ui.ratio,
            "percent",
            "%",
            () => this.glance.preferences.baseline === "percent",
          ),
        ],
      },
      {
        name: ui.resetAll,
        desc: ui.resetHint,
        render: (setting) => {
          setting.addButton((button) =>
            button.setButtonText(ui.reset).onClick(() => this.reset()),
          );
        },
      },
    ];
  }
}
