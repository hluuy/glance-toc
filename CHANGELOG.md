# Changelog

All notable changes to **Glance TOC** are documented in this file.

## [1.1.0] - 2026-12-24

- Added commands to go to the next and previous heading without opening the outline. Assign hotkeys in Obsidian's settings.
- Added a note in the plugin settings on where to assign hotkeys.
- Fixed missing headings after switching notes when the layout changed while the note was loading.

## [1.0.1] - 2026-12-23

- Resolved the errors and warnings from the Obsidian community plugin review. Behavior is unchanged.
- Linted every source file, including test-only code.

## [1.0.0] - 2026-12-23

First public release. Earlier versions listed below were development builds and were not published.

- Refreshed the README screenshots and demo, and added a customization example.
- Limited `versions.json` to published releases.

## [0.10.2] - 2026-12-23

- Kept the rail within 16 px of the pane edge instead of centering it in wide margins.

## [0.10.1] - 2026-12-23

- Replaced the tracking method setting with a single distance from the top. The percentage option is gone, and saved distances are kept.

## [0.10.0] - 2026-12-23

- Added settings for the outline panel's font size, heading spacing and background opacity.
- Scaled the panel width with its font size.

## [0.9.1] - 2026-12-23

- Fixed Reading View jumps and tracking after edits, external updates and renames.
- Excluded comments and display math from the temporary outline and improved heading text formatting.
- Only start comment and display math blocks at the beginning of a line with up to three leading spaces. Ignore delimiters inside code and keep headings between literal markers in separate paragraphs.
- Fitted the outline panel to its longest heading, between 160 and 240 px, to cover less of the note.
- Resumed position tracking after programmatic scrolling once jump corrections settle.
- Raised the minimum Obsidian version to 1.16.2 and limited artifact attestation to public repositories.
- Added regression checks, a Reading View benchmark and a packaged installation smoke test.

## [0.9.0] - 2026-12-23

Release candidate prepared for Obsidian Community Plugins submission.

### Added
- English `README.md` and Korean `README.ko.md` documentation.
- MIT `LICENSE`, `versions.json`, and `CHANGELOG.md`.
- GitHub Actions workflows for CI verification (`lint`, `test`, `build`) and tagged draft releases.

### Changed
- Finalized plugin metadata (`author`, `authorUrl`, `minAppVersion: 1.16.0`) in `manifest.json` and `package.json`.

## [0.5.0] - 2026-12-23

### Added
- Automatic Korean and English localization based on Obsidian's app language (`getLanguage()`).
- Theme compatibility improvements for Minimal (including readable line length CSS variables) and AnuPpuccin in light and dark modes.
- Contrast-aware subtle border fallback when a custom accent color blends into the panel background.

## [0.4.1] - 2026-12-23

### Changed
- Replaced full-row active background highlight with a 3×14px rounded vertical accent bar and bold text next to the active heading.
- Removed redundant panel and non-truncated heading tooltips while keeping accessibility via `aria-labelledby` and full-title tooltips for truncated headings.

## [0.4.0] - 2026-12-23

### Changed
- Refined hover transitions, keyboard focus indicators, rail scaling/hiding at narrow margins, and long-document performance.
- Added automated validation for narrow margins (32px, 31px, 20px, 19px), component reload cycles, mode switching, and pop-out windows.

## [0.3.0] - 2026-12-23

### Added
- Vault settings tab using Obsidian's declarative settings API: bar side (right/left), heading depth (H1–H6), theme or custom accent color, open/close hover delays, tracking baseline (fixed pixels or viewport percentage), and restore defaults.

## [0.2.0] - 2026-12-23

### Added
- Support for Source Mode and Reading View alongside Live Preview.
- Independent state per split pane and pop-out OS window.
- Handling for folded sections, Reading View delayed rendering, and narrow-margin command-only fallback.

## [0.1.0] - 2026-12-23

### Added
- Initial floating Notion-style outline rail and hover panel for Live Preview.
- Cursor-independent scroll tracking, duplicate heading disambiguation by document position, live heading updates, and Markdown/link flattening.
