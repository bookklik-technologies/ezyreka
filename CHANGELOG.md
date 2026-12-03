# Changelog

All notable changes to Ezyreka are documented here. The project follows
[Semantic Versioning](https://semver.org/); while in `0.x`, minor versions may
include breaking changes.

## 0.1.6 — 2026-12-03

### Added

- SenangStart Shapes updated to 0.1.3: 46 multi-tone (tonal) shapes join the
  Elements panel (223 shapes in total). Each layer is painted in the element
  fill at its own opacity, and cropped artwork is clipped to the element box.
- `registerShapes()` accepts multi-tone shapes via
  `layers: [{ path, opacity?, evenodd? }]` and `clip`, and exports the
  `ShapeDefinition` / `ShapeLayer` types.
- `getEditor(target)` returns the live editor mounted on an element or selector.
- `autoInit(root?)` accepts a root to scan, returns the created editors and
  isolates failures per container. `data-ezr-theme` sets the initial theme.
- `editor.canUndo()` / `editor.canRedo()` and the read-only `editor.destroyed`.
- `destroy` event, emitted once at the start of `destroy()`.
- TypeScript: `EditorEventMap` / `EditorEventName` for typed `on` / `once` /
  `off`, plus `once`, `container`, `history`, `getPage`, `toggleSelect`,
  `markDirty` and `pickImageFile` declarations.
- `npm run check` (typecheck, tests, build), used by `prepublishOnly`.
- CI workflow: typecheck, tests and build on Node 18/22/24, a stale-`dist/`
  check, and a docs build.

### Changed

- `@bookklik/senangstart-icons` and `@bookklik/senangstart-shapes` moved to
  `devDependencies`. Their data is generated into the bundle, so installing
  Ezyreka no longer pulls in any runtime dependencies.
- `exports` gains a `default` condition and a `./dist/*` subpath; the package
  declares `sideEffects: true` because importing it runs auto-init.
- `destroy()` is idempotent and also removes applied theme variables and the
  dark-theme class from the container.
- `npm run dev` serves the unminified bundle from memory instead of
  overwriting the committed `dist/` files.
- Generated shape geometry is rounded to two decimals (max deviation 0.005
  units in the 0–100 box). The bundle shrinks from about 240 KB to 205 KB
  gzipped (658 KB to 577 KB minified), and stays about 211 KB gzipped with
  the new tonal shapes.
- The README preview image uses an absolute URL so it renders on npm.

### Fixed

- The topbar filename field fully HTML-escapes document names loaded from
  untrusted JSON (previously only double quotes were escaped).
- `registerChartType()` is typed to return the registered preset (as it does).
- Docs import from `@bookklik/ezyreka` (previously the unpublished `ezyreka`).

## 0.1.5

- Removed the `iconStyle` option from the side panel and toolbar.

## 0.1.4

- Multi-page template support with validation.

## 0.1.3

- Hardened document loading, history and the editor lifecycle.
