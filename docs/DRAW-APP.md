# ALIMXL Draw: screen (step 4a)

Open `/draw`, or use New > Drawing in Spreadsheet, Write or Present (it opens `/draw?new=1`, which starts a fresh drawing once).

| File | Job |
|---|---|
| `app/draw/page.tsx` | Route. |
| `components/DrawApp.tsx` | Your drawings (new, open file, delete) and opening the editor. |
| `components/DrawEditor.tsx` | Canvas, tools, properties panel, autosave, export (SVG, PNG, file). |
| `components/draw-css.ts` | Styles (`dr-` prefix). |
| `lib/draw-store.ts` | Saves drawings in this browser (IndexedDB `alimxl-draw`). |
| `lib/draw-tools.mjs` | Pure helpers: shape from a drag, resize math, text sizing. Tested. |

Keys: V select, R rectangle, E ellipse, L line, A arrow, P pencil, T text. Ctrl+Z / Ctrl+Y undo and redo, Ctrl+D duplicate, Ctrl+A select all, Delete remove, arrows nudge (Shift = 10). Shift while drawing keeps squares, circles and 45 degree lines.

Known limits (planned): no rotation handle, no layers panel, text box width is estimated, no group, no image import.
