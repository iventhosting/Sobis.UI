# Changelog

## [1.3.2] - 2026-12-30
### Added
- `SbsGrid` — columns can be widened or narrowed by dragging the header edge (mouse, pen, touch). Double-clicking the edge restores the automatic widths. Widths survive data refreshes and reset when the column set changes. On by default; turn off with `AllowColumnResize="false"`.

## [1.2.1] - 2026-12-24
### Fixed
- Dropdown panels (`SbsComboBox`, `SbsMultiSelect`, date and other popovers) no longer close when the page or a container scrolls: the panel stays attached to its trigger and closes only when the trigger leaves the viewport. Mouse-wheel over an open panel no longer scrolls the page behind it (at list start/end or over the search/header area).
- Selecting an option no longer reopens the dropdown when the component is placed inside a `<label>`.

## [1.2.0] - 2026-12-22
### Added
- `SbsRichTextBox` — lightweight rich-text (HTML fragment) input with bold, italic, underline and bullet list; no third-party editor. `Header` and `Toolbar` slots, read-only mode, placeholder, debounced value push (blur pushes at once), plain-text paste. Host applications must sanitize the HTML server-side before storing or showing it to others.

## [1.1.0] - 2026-12-21
### Added
- `SbsSortable<TItem>` — generic drag-and-drop reorderable list. Native HTML5 drag (no JS interop), keyboard/no-mouse reordering via up/down buttons, optional drag handle, vertical/horizontal orientation. Raises `OnReorder` with the new order (`SbsSortableEventArgs<TItem>`); the parent owns the collection. New enum `SbsSortableOrientation`.

## [1.0.0] - 2026-11-25
### Added
- Standalone `.NET 10` Razor Class Library (`Sobis.UI`) with zero Bootstrap dependency.
- Core architecture: `SbsComponentBase`, `SbsInputBase<TValue>`, `CssBuilder`, `StyleBuilder`, `SbsFormContext`, strongly-typed enums, and DI service abstractions (`ISbsAuthorizationProvider`, `ISbsLocalizer`, `ISbsToastService`, `ISbsConfirmService`, `ISbsDialogService`).
- 48 Razor components across Layout (12), Inputs (12), Data & Actions (3), Navigation (5), Overlays (6), and Display & Feedback (10).
- Dual-mode `SbsGrid` (declarative `<SbsGridColumn>` + imperative `Columns` list, Turkish-aware search, sorting, paging, footer aggregates, CSV/HTML print export).
- Compact enterprise Dark (default) and Light (`[data-theme="light"]`) CSS token system (`--sbs-*`).
- Standalone Blazor WebAssembly interactive documentation portal (`src/Sobis.UI.Docs`, hosted at https://www.sobistech.com).
- Automated verification suite (`tests/Sobis.UI.Tests`, 52 checks).
