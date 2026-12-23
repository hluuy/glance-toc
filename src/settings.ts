export interface Preferences {
  side: "left" | "right";
  depth: number;
  openDelay: number;
  closeDelay: number;
  themeAccent: boolean;
  color: string;
  baseline: "pixels" | "percent";
  pixels: number;
  percent: number;
  themeFont: boolean;
  fontSize: number;
  spacing: number;
  opacity: number;
}

export const defaults: Readonly<Preferences> = Object.freeze({
  side: "right",
  depth: 6,
  openDelay: 100,
  closeDelay: 200,
  themeAccent: true,
  color: "#7856d8",
  baseline: "pixels",
  pixels: 24,
  percent: 15,
  themeFont: true,
  fontSize: 13,
  spacing: 12,
  opacity: 100,
});

export const limits = {
  openDelay: { min: 0, max: 1000, step: 25 },
  closeDelay: { min: 0, max: 1000, step: 25 },
  pixels: { min: 0, max: 200, step: 1 },
  percent: { min: 0, max: 50, step: 1 },
  depth: { min: 1, max: 6, step: 1 },
  fontSize: { min: 11, max: 20, step: 1 },
  spacing: { min: 4, max: 24, step: 2 },
  opacity: { min: 50, max: 100, step: 5 },
};

export function preferences(input: unknown): Preferences {
  if (!input || typeof input !== "object") return { ...defaults };
  const data = input as Record<string, unknown>;
  const number = (key: keyof typeof limits) => {
    const n = data[key];
    const { min, max, step } = limits[key];
    return typeof n === "number" && Number.isFinite(n)
      ? Math.max(min, Math.min(max, Math.round(n / step) * step))
      : defaults[key];
  };
  return {
    side: data.side === "left" ? "left" : "right",
    depth: number("depth"),
    openDelay: number("openDelay"),
    closeDelay: number("closeDelay"),
    themeAccent: data.themeAccent !== false,
    color:
      typeof data.color === "string" && /^#[0-9a-f]{6}$/i.test(data.color)
        ? data.color
        : defaults.color,
    baseline: data.baseline === "percent" ? "percent" : "pixels",
    pixels: number("pixels"),
    percent: number("percent"),
    themeFont: data.themeFont !== false,
    fontSize: number("fontSize"),
    spacing: number("spacing"),
    opacity: number("opacity"),
  };
}

export function baseline(settings: Preferences, height: number) {
  const offset =
    settings.baseline === "percent"
      ? (height * settings.percent) / 100
      : settings.pixels;
  return Math.max(0, Math.min(height - 1, offset));
}
