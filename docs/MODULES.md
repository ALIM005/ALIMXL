# Modules and the "New" menu

All document types shown in any New menu (Write, Spreadsheet, Present) come from ONE list:
`lib/document-types.mjs`.

- Add or enable a module: change its entry there (`path` set = available, `path: null` = soon).
- Never type a document-type label inside a component. `tests/document-types.test.mjs` fails if you do.
- Each module keeps its own engine (`lib/present-*`, Write, Spreadsheet, future `lib/draw/`).
  Shared pieces (registry, save/export helpers, header shell) are the only common code.
- Apps (Write, Present, Business, IELTS, Photo Studio) are listed on Home; document types are listed in New menus.
  Do not mix the two lists.
