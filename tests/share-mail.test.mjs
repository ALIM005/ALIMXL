import test from "node:test";
import assert from "node:assert/strict";
import {
  bytesToBase64,
  buildMailPayload,
  checkAttachment,
  cleanSubject,
  parseRecipients,
  safeAttachmentName,
} from "../lib/share-mail.mjs";

const ZIP_BASE64 = bytesToBase64(new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 0]));

test("mail: recipients are split, lower-cased and de-duplicated", () => {
  const result = parseRecipients("A@x.com, b@y.org; a@x.com");
  assert.ok(result.ok);
  assert.deepEqual(result.recipients, ["a@x.com", "b@y.org"]);
});

test("mail: bad addresses and header injection are refused", () => {
  assert.ok(!parseRecipients("").ok);
  assert.ok(!parseRecipients("not-an-email").ok);
  assert.ok(!parseRecipients("a@b.com\nBcc: x@y.com").ok);
  assert.ok(!parseRecipients("1@a.com 2@a.com 3@a.com 4@a.com 5@a.com 6@a.com").ok);
});

test("mail: attachment names are safe", () => {
  assert.equal(safeAttachmentName("a/b:c"), "a_b_c.xlsx");
  assert.equal(safeAttachmentName(""), "workbook.xlsx");
  assert.equal(safeAttachmentName("হিসাব.xlsx"), "হিসাব.xlsx");
  assert.equal(cleanSubject("Hi\r\nBcc: x", "f"), "Hi Bcc: x");
});

test("mail: attachment check accepts a zip and refuses other data or huge files", () => {
  assert.ok(checkAttachment(ZIP_BASE64).ok);
  assert.ok(!checkAttachment("aGVsbG8gd29ybGQ=").ok);
  assert.ok(!checkAttachment("not base64!").ok);
  assert.ok(!checkAttachment("UEsD" + "A".repeat(3_400_000 - 4)).ok);
});

test("mail: base64 helper matches Buffer", () => {
  const bytes = new Uint8Array(70_000).map((_, i) => i % 251);
  assert.equal(bytesToBase64(bytes), Buffer.from(bytes).toString("base64"));
});

test("mail: payload sets reply-to, escapes html and attaches the file", () => {
  const payload = buildMailPayload({
    from: "ALIMXL <share@example.com>",
    to: ["a@x.com"],
    replyTo: "me@y.com",
    senderName: "<b>Me</b>",
    subject: "Q1 <report>",
    fileName: "Q1 report",
    contentBase64: ZIP_BASE64,
  });
  assert.deepEqual(payload.reply_to, ["me@y.com"]);
  assert.ok(!payload.html.includes("<b>Me</b>"));
  assert.ok(!payload.html.includes("<report>"));
  assert.equal(payload.attachments[0].filename, "Q1 report.xlsx");
  assert.equal(payload.attachments[0].content, ZIP_BASE64);
});
