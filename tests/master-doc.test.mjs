import test from "node:test";
import assert from "node:assert/strict";
import {
  createMaster, addSection, updateSection, removeSection, moveSection,
  parseBody, wordCount, totalWords, buildToc, compileHtml, escapeHtml,
} from "../lib/master-doc.mjs";

function sample() {
  let m = createMaster("Annual report", "Alim");
  m = addSection(m, "Introduction", "First line\ncontinues here.\n\n# Background\nMore text.");
  m = addSection(m, "Results", "Numbers.");
  return m;
}

test("sections get unique ids and default titles", () => {
  let m = addSection(createMaster("T"), "", "");
  m = addSection(m, "B", "");
  assert.deepEqual(m.sections.map((s) => s.id), [1, 2]);
  assert.equal(m.sections[0].title, "Section 1");
});

test("moveSection reorders and stops at the ends", () => {
  let m = sample();
  m = moveSection(m, 2, -1);
  assert.deepEqual(m.sections.map((s) => s.title), ["Results", "Introduction"]);
  assert.deepEqual(moveSection(m, m.sections[0].id, -1).sections.map((s) => s.id), m.sections.map((s) => s.id));
});

test("locked sections cannot be edited or removed, but can be unlocked", () => {
  let m = updateSection(sample(), 1, { locked: true });
  assert.equal(updateSection(m, 1, { body: "hack" }).sections[0].body.startsWith("First"), true);
  assert.equal(removeSection(m, 1).sections.length, 2);
  m = updateSection(m, 1, { locked: false });
  assert.equal(updateSection(m, 1, { body: "ok" }).sections[0].body, "ok");
  assert.equal(removeSection(m, 1).sections.length, 1);
});

test("parseBody joins lines, splits paragraphs and finds sub-headings", () => {
  const blocks = parseBody("a\nb\n\n# Head\nc\r\n\r\nd");
  assert.deepEqual(blocks, [
    { type: "p", text: "a b" }, { type: "h", text: "Head" }, { type: "p", text: "c" }, { type: "p", text: "d" },
  ]);
});

test("table of contents numbers sections and sub-headings", () => {
  const toc = buildToc(sample());
  assert.deepEqual(toc.map((t) => t.number), ["1", "1.1", "2"]);
  assert.equal(toc[1].level, 2);
});

test("word counts ignore the heading marker", () => {
  assert.equal(wordCount("  one two\nthree "), 3);
  const m = addSection(createMaster("T"), "A B", "# Head\nx y");
  assert.equal(totalWords(m), 5);
});

test("compiled html has title, contents, anchors and escapes text", () => {
  let m = addSection(createMaster("R&D <plan>"), "Intro", "Use <b> & more.\n\n# Part\nText");
  const html = compileHtml(m);
  assert.match(html, /R&amp;D &lt;plan&gt;/);
  assert.match(html, /href="#s1-1"/);
  assert.match(html, /Use &lt;b&gt; &amp; more\./);
  assert.equal(compileHtml(m, { toc: false }).includes("Contents"), false);
  assert.equal(escapeHtml(`"'`), "&quot;&#39;");
});
