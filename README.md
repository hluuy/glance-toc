# Glance TOC

[한국어 문서 (Korean)](README.ko.md)

A lightweight, Notion-style floating table of contents for **Obsidian Desktop**. Glance at the edge of your note to see where you are, hover to inspect surrounding headings, and click to jump—without opening the sidebar or changing your note width.

![Glance TOC demo](docs/assets/demo.gif)

| Dark mode | Light mode |
| :---: | :---: |
| ![Glance TOC in dark mode](docs/assets/preview-dark.png) | ![Glance TOC in light mode](docs/assets/preview-light.png) |

## Features

- **Cursor-independent reading tracker**: Highlights the active heading based on scroll position rather than cursor placement, updating once per animation frame.
- **Works across all Markdown modes**: Supports Live Preview, Source Mode, and Reading View.
- **Multi-pane & pop-out window ready**: Tracks scroll, active heading, and hover state independently for every split pane and pop-out OS window. Does not inject into Hover Editor, popovers, Canvas cards, or embeds.
- **Accurate heading parsing**: Ignores fake headings inside code blocks, blockquotes, callouts, and lists; disambiguates duplicate headings by document position; flattens links and inline Markdown formatting.
- **Space-aware rail**: Automatically scales down between 20–32 px of available margin and hides cleanly below 20 px so it never blocks text selection or scrollbars.
- **Full keyboard navigation**: Open and navigate the outline without a mouse, even when the margin is too narrow to show the rail.
- **Theme & language aware**: Follows Obsidian CSS variables, supports light and dark modes (verified with Default, Minimal, and AnuPpuccin), and automatically switches between English and Korean based on Obsidian's language setting.
- **Private & non-destructive**: Makes zero network requests, collects no telemetry, and never modifies your notes.

## Installation

### From Community Plugins (once listed)

1. Open **Settings → Community plugins** in Obsidian.
2. Search for **Glance TOC** and install it.
3. Enable **Glance TOC**.

### Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/hluuy/glance-toc/releases) (or extract the release ZIP).
2. Place the three files in `<your-vault>/.obsidian/plugins/glance-toc/`.
3. Reload Obsidian and enable **Glance TOC** under **Settings → Community plugins**.

> When updating manually, keep your existing `data.json` file to preserve your preferences.

## Usage

- Hover over the floating bar on the edge of a Markdown note to open the outline panel (default: 100 ms open delay, 200 ms close delay).
- Click any heading to jump to it.
- Run **Glance TOC: Open table of contents** from the Command Palette (or bind a hotkey) to open the panel at any time—even when the rail is hidden due to narrow margins.

### Keyboard navigation

The currently read heading is marked with bold text and a 3×14 px vertical accent bar; keyboard focus is shown with a distinct outline. Focusing a truncated heading reveals its full text beside the panel.

| Key | Action |
| --- | --- |
| `↑` / `↓` | Select previous or next heading |
| `Home` / `End` | Jump to first or last heading |
| `Page Up` / `Page Down` | Scroll the outline list when longer than the panel |
| `Enter` | Jump to the selected heading and close |
| `Esc` | Close the panel and restore previous focus |
| `Tab` / `Shift+Tab` | Leave the panel without tabbing through every heading |

## Settings

Configure Glance TOC in **Settings → Glance TOC**. Changes apply immediately across all open panes in the vault and are saved to `.obsidian/plugins/glance-toc/data.json`.

![Glance TOC settings](docs/assets/settings-dark.png)

The panel can match your setup. This example uses a custom accent color, larger text, tighter spacing and a translucent background:

![Glance TOC with a custom accent color, larger text and a translucent panel](docs/assets/preview-custom.png)

| Setting | Default | Options |
| --- | --- | --- |
| **Bar position** | Right | Right, Left |
| **Heading depth** | H1–H6 | H1 only up to H1–H6 |
| **Use theme accent color** | On | Toggle off to pick a custom hex accent color |
| **Use theme font size** | On | Toggle off to pick 11–20 px. The panel width scales with the font size |
| **Heading spacing** | 12 px | 4–24 px (2 px steps) |
| **Background opacity** | 100% | 50–100% (5% steps) |
| **Open delay** | 100 ms | 0–1,000 ms (25 ms steps) |
| **Close delay** | 200 ms | 0–1,000 ms (25 ms steps) |
| **Where the current heading changes** | 24 px | 0–200 px from the top. Selected headings also move here |
| **Reset all settings** | — | Restores all defaults for the current vault |

If a custom accent color has low contrast against the panel background, Glance TOC keeps your color and adds a subtle border around the active marker for legibility.

## Compatibility & Known Limitations

- **Desktop only** (`isDesktopOnly: true`): Requires Obsidian **1.16.2** or later.
- **Verified environments**: Windows with Obsidian 1.16.2 across Default, Minimal 9.1.4, and AnuPpuccin 1.6.1 themes in both light and dark modes. Testing on macOS hardware is still pending.
- **Reading View folded sections**: If a target heading is inside a collapsed section in Reading View, Glance TOC jumps to the nearest visible parent heading and shows a notice. If delayed rendering prevents locating the heading within 1 second, the jump cancels cleanly without false highlighting.

## Development

Requires **Node.js 24+**.

```bash
npm ci
npm run lint
npm test
npm run build
```

- `npm run dev` — watch mode build.
- `npm run lint` — checks production sources with [`eslint-plugin-obsidianmd`](https://github.com/obsidianmd/eslint-plugin) (`--max-warnings 0`).
- `npm test` — runs unit tests for heading parsing, margin calculation, contrast, localization, and settings validation.
- `npm run accept`, `npm run settings`, `npm run themes`, `npm run perf` — automated desktop verification suites executed in an isolated `.lab/` vault via `obsidian-launcher` (never modifies user vaults).

## Documentation

- [Changelog](CHANGELOG.md)
- [v0.10.2 Validation Report (Korean)](docs/validation-0.10.2.md)
- [Product Specification (v3, Korean)](Glance-TOC-Spec_v3.md)

## License

[MIT](LICENSE) © 2026 hluuy
