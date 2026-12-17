import test from "node:test";
import assert from "node:assert/strict";
import {
  makeField, uniqueNames, buildFormXml, buildFormSchema, missingRequired, escapeXml,
} from "../lib/xml-form.mjs";

test("field names are slugged", () => {
  assert.equal(makeField("Full Name").name, "full-name");
  assert.equal(makeField("", "text", 2).name, "field-3");
});

test("duplicate names get a suffix", () => {
  const fields = [makeField("Email"), makeField("Email"), makeField("Email")];
  assert.deepEqual(uniqueNames(fields), ["email", "email-2", "email-3"]);
});

test("filled values appear in the XML and are escaped", () => {
  const field = makeField("Company");
  const xml = buildFormXml({ formName: "form", title: "Contact", fields: [field], values: { [field.id]: "A & B" } });
  assert.match(xml, /<form /);
  assert.match(xml, /A &amp; B/);
  assert.match(xml, /<label>Company<\/label>/);
});

test("required fields are marked", () => {
  const field = { ...makeField("Code"), required: true };
  assert.match(buildFormXml({ fields: [field] }), /required="true"/);
});

test("schema lists each element once with occurrence rules", () => {
  const schema = buildFormSchema({ fields: [{ ...makeField("Note"), required: true }] });
  assert.match(schema, /xs:schema/);
  assert.match(schema, /minOccurs="1"/);
  assert.equal((schema.match(/<xs:element /g) || []).length, 2);
});

test("missingRequired finds blank required values", () => {
  const a = { ...makeField("A"), required: true };
  const b = { ...makeField("B"), required: true };
  assert.deepEqual(missingRequired([a, b], { [a.id]: "ok" }).map((f) => f.id), [b.id]);
});

test("escapeXml covers all five entities", () => {
  assert.equal(escapeXml(`<&>"'`), "&lt;&amp;&gt;&quot;&apos;");
});
