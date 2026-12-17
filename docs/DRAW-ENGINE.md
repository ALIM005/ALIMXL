# ALIMXL Draw: engine

Step 3 adds the engine only (no screen yet). It is plain JavaScript with no React and no DOM, so it can be
tested on its own and reused by every app that needs drawing (the future /draw page, Write, Spreadsheet, Present).

| File | Job |
|---|---|
| `lib/draw-model.mjs` | Document shape, limits, repair/import (`normalizeDocument`). Bump `DRAW_VERSION` when the shape changes. |
| `lib/draw-ops.mjs` | Edit operations (add, move, resize, align, reorder, duplicate, delete), `hitTest`, undo/redo history. Every function returns a new document. |
| `lib/draw-svg.mjs` | Export to SVG. Text is XML-escaped; every other value is a validated number, hex colour or fixed word. |

Rules

- Object types today: rect, ellipse, line, text, pencil. A new type needs: model + ops + SVG + tests, in that order.
- Limits live in `draw-model.mjs` (objects, layers, points, text length, coordinates). Importing a file never throws; bad objects are dropped and counted.
- Nothing here may import React, the DOM, or another module's engine.
- Next steps: the `/draw` page (screen), then Insert > Drawing in Write/Spreadsheet/Present.
