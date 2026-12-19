# ALIMXL Creative: architecture (the 5-floor building)

Goal: an Adobe Illustrator class vector and print studio, built in the browser, for print shops (card, ID, cash memo, banner) first.
Order of work: finish the STRUCTURE of all 5 floors first, then fill each room (feature) one section at a time, then production hardening, then manual testing.

| Floor | Name | Lives in | What it owns |
|---|---|---|---|
| 1 | Foundation | `lib/creative/creative-model.mjs`, `core/units.mjs`, `core/color.mjs` | Document, artboards, layers, objects, units (mm), RGB/CMYK, history |
| 2 | Geometry | `core/matrix.mjs`, `creative-path.mjs`, `creative-snap.mjs`, `creative-view.mjs` | Transforms, Bezier paths, snapping, alignment, viewport maths |
| 3 | Tools | `ui/tool-registry.mjs` + handlers in `CreativeEditor.tsx` | One entry per tool; "ready" or "planned" |
| 4 | Interface | `ui/commands-spec.mjs`, `ui/menus.mjs`, `ui/panels.mjs`, `ui/shortcuts.mjs`, `components/Creative*.tsx` | Menus, shortcuts, panels, rulers, context bar |
| 5 | Production | `creative-svg.mjs`, `creative-pdf.mjs`, `io/exporters.mjs`, `creative-templates.mjs` | Text/Bangla, export/import, print marks, ecosystem links |

## Rules
1. Engine (`lib/creative/**`) is plain JavaScript. No React, no DOM. Every function returns a new value. Tested with `node --test`.
2. The screen only wires events. A new feature = (a) add the command or tool to the registry, (b) write engine function + test, (c) bind a handler in `CreativeEditor.tsx`.
3. Never type a menu label, shortcut or size inside a component. Registries are the single source of truth (tests enforce unique ids, unique shortcuts, valid menu items).
4. `lib/creative/core/features.mjs` is the master checklist. When a feature is finished, change its status there. The About dialog (Help > About) shows progress per floor.
5. Units are always mm inside the file. Conversion happens only at the edges (`core/units.mjs`).
6. Creative never imports another ALIMXL engine (Write, Present, Draw). Bridges go through files or embed helpers.

## How to add a feature (example: Polygon tool)
1. `tool-registry.mjs`: change `polygon` status to `ready`.
2. `creative-model.mjs`: add object type `polygon`; `creative-svg.mjs`: render it; tests first.
3. `CreativeEditor.tsx`: handle `tool === "polygon"` in pointer events.
4. `features.mjs`: set `tool-shapes2` to `partial` or `done`.
