export function preceding(lines: number[], line: number) {
  let lo = 0,
    hi = lines.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (lines[mid] <= line) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

export function margin(innerRight: number, bodyRight: number, fixed: number) {
  const gap = Math.max(0, innerRight - bodyRight - (fixed > 0 ? 0 : 12));
  const hit = gap >= 20 ? Math.min(32, gap) : 0;
  return { gap, hit, h1: (hit * 24) / 32 };
}

export function measure(scroll: HTMLElement, body: HTMLElement, left = false) {
  const css = body.win.getComputedStyle(body);
  if (left) {
    const gutter = scroll.querySelector<HTMLElement>(":scope > .cm-gutters");
    const inner = Math.max(
      scroll.getBoundingClientRect().left + scroll.clientLeft,
      gutter?.getBoundingClientRect().right ?? -Infinity,
    );
    const edge =
      body.getBoundingClientRect().left +
      parseFloat(css.paddingLeft) +
      parseFloat(css.borderLeftWidth);
    const gap = Math.max(0, edge - inner);
    const hit = gap >= 20 ? Math.min(32, gap) : 0;
    return { inner, gap, hit, fixed: 0, h1: (hit * 24) / 32 };
  }
  const edge =
    body.getBoundingClientRect().right -
    parseFloat(css.paddingRight) -
    parseFloat(css.borderRightWidth);
  const frame = scroll.win.getComputedStyle(scroll);
  const fixed =
    scroll.offsetWidth -
    scroll.clientWidth -
    parseFloat(frame.borderRightWidth) -
    parseFloat(frame.borderLeftWidth);
  const right =
    scroll.getBoundingClientRect().left +
    scroll.clientLeft +
    scroll.clientWidth;
  return { fixed, ...margin(right, edge, fixed) };
}
