import test from "node:test";
import assert from "node:assert/strict";
import { HTML_STARTERS, buildDocument, escapeHtml } from "../lib/html-doc.mjs";

test("document has doctype, title and body", () => {
  const html = buildDocument({ title: "Report", body: "<p>Hi</p>", css: "p{color:red}" });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /<title>Report<\/title>/);
  assert.match(html, /<p>Hi<\/p>/);
  assert.match(html, /p\{color:red\}/);
});

test("title is escaped but markup body is kept", () => {
  const html = buildDocument({ title: "<script>", body: "<b>ok</b>" });
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<b>ok<\/b>/);
});

test("language falls back to en", () => {
  assert.match(buildDocument({ lang: "" }), /lang="en"/);
  assert.match(buildDocument({ lang: "bn" }), /lang="bn"/);
});

test("every starter renders a full page", () => {
  for (const starter of HTML_STARTERS) {
    const html = buildDocument(starter);
    assert.match(html, /<!DOCTYPE html>/, starter.id);
    assert.match(html, new RegExp(`<title>${starter.title}</title>`), starter.id);
  }
});

test("escapeHtml handles quotes and ampersands", () => {
  assert.equal(escapeHtml('a & b "c"'), "a &amp; b &quot;c&quot;");
});
