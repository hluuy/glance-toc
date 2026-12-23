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
    if (key === "themeAccent" || key === "baseline") this.refreshDomState();
    await save;
  }
  async reset() {
    await this.glance.configure(defaults);
    this.update();
  }
  getSettingDefinitions(): SettingDefinitionItem<keyof Preferences>[] {
    const slider = (
      name: string,
      key: "openDelay" | "closeDelay" | "pixels" | "percent",
      unit: string,
      visible?: () => boolean,
    ): SettingDefinition<keyof Preferences> => ({
      name,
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
        heading: "목차 표시",
        items: [
          {
            name: "막대 위치",
            desc: "선택한 쪽의 여백이 20px보다 좁으면 명령으로 목차를 열 수 있습니다.",
            control: {
              type: "dropdown",
              key: "side",
              options: { right: "오른쪽", left: "왼쪽" },
            },
          },
          {
            name: "표시할 제목 깊이",
            desc: "선택한 단계까지 막대와 목록에 표시합니다.",
            control: {
              type: "dropdown",
              key: "depth",
              options: {
                1: "H1만",
                2: "H1–H2",
                3: "H1–H3",
                4: "H1–H4",
                5: "H1–H5",
                6: "H1–H6",
              },
            },
          },
          {
            name: "테마 강조색 사용",
            desc: "현재 위치의 막대와 제목 옆 강조선에 적용합니다.",
            control: { type: "toggle", key: "themeAccent" },
          },
          {
            name: "사용자 지정 강조색",
            visible: () => !this.glance.preferences.themeAccent,
            control: { type: "color", key: "color" },
          },
        ],
      },
      {
        type: "group",
        heading: "마우스 반응",
        items: [
          slider("열기 지연", "openDelay", "ms"),
          slider("닫기 지연", "closeDelay", "ms"),
        ],
      },
      {
        type: "group",
        heading: "읽는 위치 추적",
        items: [
          {
            name: "기준선 방식",
            desc: "제목이 기준선을 지나면 강조가 바뀝니다. 제목을 선택할 때도 이 선에 맞춥니다.",
            control: {
              type: "dropdown",
              key: "baseline",
              options: { pixels: "고정 거리", percent: "본문 높이 비율" },
            },
          },
          slider(
            "본문 상단에서 거리",
            "pixels",
            "px",
            () => this.glance.preferences.baseline === "pixels",
          ),
          slider(
            "본문 상단에서 비율",
            "percent",
            "%",
            () => this.glance.preferences.baseline === "percent",
          ),
        ],
      },
      {
        name: "모든 설정 초기화",
        desc: "이 보관함의 Glance TOC 설정을 기본값으로 되돌립니다.",
        render: (setting) => {
          setting.addButton((button) =>
            button.setButtonText("기본값 복원").onClick(() => this.reset()),
          );
        },
      },
    ];
  }
}
