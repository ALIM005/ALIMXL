import fs from "node:fs";

function patchFile(file, edits) {
  let s = fs.readFileSync(file, "utf8");
  const eol = s.includes("\r\n") ? "\r\n" : "\n";
  for (const edit of edits) s = edit(s, eol);
  fs.writeFileSync(file, s);
  console.log("patched:", file);
}
const need = (s, text) => {
  if (!s.includes(text)) throw new Error("anchor not found: " + text);
};

patchFile("components/RecoveryDrafts.tsx", [
  (s, eol) => {
    if (s.includes("exceedsDraftLimit")) throw new Error("RecoveryDrafts already patched");
    const a = "const message=(error:unknown)=>error instanceof Error?error.message:String(error);";
    need(s, a);
    const add = [
      "// createBackupText() is synchronous and fails above 25 MiB, so skip huge workbooks before any serialization.",
      "const MAX_AUTO_DRAFT_CELLS=250000;",
      'function exceedsDraftLimit(sheets:LocalWorkbook["sheets"]){',
      "  let count=0;",
      "  for(const sheet of sheets){",
      "    for(const key in sheet.cells){ if(key&&++count>MAX_AUTO_DRAFT_CELLS)return true; }",
      "  }",
      "  return false;",
      "}",
    ].join(eol);
    return s.replace(a, () => a + eol + add);
  },
  (s, eol) => {
    const a = "if(!snapshot || snapshot===previous.current || writing.current || lock.current)return;";
    need(s, a);
    const add = [
      "      if(exceedsDraftLimit(snapshot.sheets)){",
      "        previous.current=snapshot;",
      '        if(alive.current){setStatus("Recovery: \u09AC\u09A1\u09BC \u0993\u09AF\u09BC\u09BE\u09B0\u09CD\u0995\u09AC\u09C1\u0995 \u2014 \u09B8\u09CD\u09AC\u09DF\u0982\u0995\u09CD\u09B0\u09BF\u09DF draft \u09AC\u09A8\u09CD\u09A7");setError("");}',
      "        return;",
      "      }",
    ].join(eol);
    return s.replace(a, () => a + eol + add);
  },
  (s) => {
    const a = "} catch(cause){if(alive.current){setError(message(cause));setStatus(";
    need(s, a);
    return s.replace(a, () => "} catch(cause){if(/25 MiB/.test(message(cause)))previous.current=snapshot;if(alive.current){setError(message(cause));setStatus(");
  },
]);

patchFile("lib/print-i18n.ts", [
  (s) => {
    const re = /^([ \t]*)tooManyCells:[^\r\n]*/m;
    if (!re.test(s)) throw new Error("tooManyCells line not found");
    const bn = "\u09B6\u09BF\u099F\u099F\u09BF \u098F\u0995\u09AC\u09BE\u09B0\u09C7 \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0996\u09C1\u09AC \u09AC\u09A1\u09BC (\u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A {limit} \u0998\u09B0; \u09EE \u0995\u09B2\u09BE\u09AE\u09C7 \u09AA\u09CD\u09B0\u09BE\u09AF\u09BC \u09E8\u09EB,\u09E6\u09E6\u09E6 \u09B8\u09BE\u09B0\u09BF)\u0964 Print area \u0998\u09B0\u09C7 \u099B\u09CB\u099F \u09AA\u09B0\u09BF\u09B8\u09B0 \u09A6\u09BF\u09A8, \u09AF\u09C7\u09AE\u09A8 A1:J5000, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0985\u0982\u09B6\u09C7 \u0985\u0982\u09B6\u09C7 \u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F \u0995\u09B0\u09C1\u09A8\u0964";
    const en = "This sheet is too large to print at once (limit: {limit} cells, about 25,000 rows at 8 columns). Enter a smaller range in Print area, such as A1:J5000, and print it in parts.";
    const ar = "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u062D\u062F \u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0637\u0628\u0627\u0639\u0629: {limit}. \u0642\u0644\u0651\u0635 \u0646\u0637\u0627\u0642 \u0627\u0644\u0637\u0628\u0627\u0639\u0629.";
    return s.replace(re, (m, ind) => `${ind}tooManyCells: [${JSON.stringify(bn)}, ${JSON.stringify(en)}, ${JSON.stringify(ar)}],`);
  },
  (s, eol) => {
    const a = 'if (/print area|printArea/i.test(text)) return t("invalidPrintArea");';
    need(s, a);
    if (s.includes("axis scan limit")) throw new Error("print-i18n already patched");
    const add = [
      '  // Size-limit errors also contain the words "print area"; they must not be reported as an invalid range.',
      '  if (/too large|axis scan limit|200,000|200000/i.test(text) || text.normalize("NFC").includes("\u0985\u09A4\u09BF\u09B0\u09BF\u0995\u09CD\u09A4 \u09AC\u09A1\u09BC")) return t("tooManyCells", { limit: 200000 });',
    ].join(eol);
    return s.replace(a, () => add.trimStart() + eol + "  " + a);
  },
]);
