import test from "node:test";
import assert from "node:assert/strict";
import { parseFormula, renderHtml, plainText, tokenize } from "../lib/formula-parse.mjs";

test("tokenizer splits commands and braces", () => {
  const tokens = tokenize("\\frac{1}{2}");
  assert.equal(tokens[0].type, "command");
  assert.equal(tokens[0].value, "frac");
});

test("fraction renders numerator and denominator", () => {
  const html = renderHtml(parseFormula("\\frac{a+b}{2}"));
  assert.match(html, /fx-num/);
  assert.match(html, /fx-den/);
  assert.equal(plainText(parseFormula("\\frac{a}{b}")), "a/b");
});

test("superscript and subscript attach to the previous atom", () => {
  const html = renderHtml(parseFormula("x^2 + y_1"));
  assert.match(html, /<sup><i>2<\/i><\/sup>/);
  assert.match(html, /<sub><i>1<\/i><\/sub>/);
});

test("square root and greek letters", () => {
  const html = renderHtml(parseFormula("\\sqrt{\\pi r^2}"));
  assert.match(html, /π/);
  assert.match(html, /fx-radicand/);
});

test("sum keeps its limits", () => {
  const ast = parseFormula("\\sum_{i=1}^{n} i");
  const html = renderHtml(ast);
  assert.match(html, /∑/);
  assert.equal((html.match(/class="fx-limit"/g) || []).length, 2);
});

test("unknown command stays readable", () => {
  const html = renderHtml(parseFormula("\\foo + 1"));
  assert.match(html, /foo/);
});

test("text command keeps words upright", () => {
  const html = renderHtml(parseFormula("\\text{Total} = 5"));
  assert.match(html, /fx-text/);
  assert.match(html, /Total/);
});
