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

// Some themes center normal paragraphs inside a full-width editor. Resolve
// their shared sizing rules without sampling virtualized lines or wide embeds.
export function centeredInset(
  width: number,
  line: string,
  max: string,
  margin: string,
  rem: number,
  em: number,
) {
  if (margin.trim() !== "auto" || width <= 0) return 0;
  function length(value: string) {
    const match = /^(\d+(?:\.\d+)?)(px|rem|em|%)$/.exec(value.trim());
    if (!match) return NaN;
    return (
      Number(match[1]) *
      (match[2] === "%"
        ? width / 100
        : match[2] === "rem"
          ? rem
          : match[2] === "em"
            ? em
            : 1)
    );
  }
  const content = Math.min(length(line), length(max));
  return content > 0 ? Math.max(0, (width - content) / 2) : 0;
}

export function measure(scroll: HTMLElement, body: HTMLElement, left = false) {
  const css = body.win.getComputedStyle(body);
  const inset =
    body.closest(".is-readable-line-width") &&
    css.getPropertyValue("--content-margin")
      ? centeredInset(
          body.clientWidth -
            parseFloat(css.paddingLeft) -
            parseFloat(css.paddingRight),
          css.getPropertyValue("--line-width"),
          css.getPropertyValue("--max-width"),
          css.getPropertyValue("--content-margin"),
          parseFloat(
            body.win.getComputedStyle(body.ownerDocument.documentElement)
              .fontSize,
          ),
          parseFloat(css.fontSize),
        )
      : 0;
  if (left) {
    const gutter = scroll.querySelector<HTMLElement>(":scope > .cm-gutters");
    const inner = Math.max(
      scroll.getBoundingClientRect().left + scroll.clientLeft,
      gutter?.getBoundingClientRect().right ?? -Infinity,
    );
    const edge =
      body.getBoundingClientRect().left +
      parseFloat(css.paddingLeft) +
      parseFloat(css.borderLeftWidth) +
      inset;
    const gap = Math.max(0, edge - inner);
    const hit = gap >= 20 ? Math.min(32, gap) : 0;
    return { inner, gap, hit, fixed: 0, h1: (hit * 24) / 32 };
  }
  const edge =
    body.getBoundingClientRect().right -
    parseFloat(css.paddingRight) -
    parseFloat(css.borderRightWidth) -
    inset;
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
