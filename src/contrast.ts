// Compare a custom 6-digit accent to the panel's resolved sRGB background.
function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function needsEdge(accent: string, background: string) {
  const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)$/.exec(
    background,
  );
  if (!rgb) return true;
  const a = luminance(
    [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)),
  );
  const b = luminance(rgb.slice(1, 4).map(Number));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 3;
}
