// Helpers for "Send by email (attached)". Pure functions, no I/O.

export const MAIL_MAX_ATTACH_BYTES = 2_500_000;
export const MAIL_MAX_RECIPIENTS = 5;
export const MAIL_DAILY_RECIPIENTS = 20;

const EMAIL_RE = /^[^\s@<>(),;:"]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/** Splits "a@x.com, b@y.com" into a clean, de-duplicated list or explains what is wrong. */
export function parseRecipients(input) {
  const parts = String(input ?? "")
    .split(/[\s,;]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  const unique = [...new Set(parts)];
  if (unique.length === 0) return { ok: false, message: "Enter at least one email address." };
  if (unique.length > MAIL_MAX_RECIPIENTS) {
    return { ok: false, message: `You can send to up to ${MAIL_MAX_RECIPIENTS} addresses at a time.` };
  }
  const bad = unique.find((address) => address.length > 254 || !EMAIL_RE.test(address));
  if (bad) return { ok: false, message: `"${bad.slice(0, 60)}" is not a valid email address.` };
  return { ok: true, recipients: unique };
}

export function safeAttachmentName(name) {
  const base =
    String(name ?? "")
      .replace(/\.xlsx$/i, "")
      .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "_")
      .trim()
      .slice(0, 100) || "workbook";
  return `${base}.xlsx`;
}

export function cleanSubject(value, fallback) {
  const text = String(value ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 150);
  return text || fallback;
}

export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function decodedSize(base64) {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/** Checks the attachment text sent by the browser: valid base64, a zip (.xlsx) file, small enough. */
export function checkAttachment(base64) {
  if (typeof base64 !== "string" || base64.length < 8 || base64.length % 4 !== 0 || !B64_RE.test(base64)) {
    return { ok: false, message: "The attachment is not valid." };
  }
  if (!base64.startsWith("UEsDB")) return { ok: false, message: "The attachment is not an .xlsx file." };
  if (decodedSize(base64) > MAIL_MAX_ATTACH_BYTES) {
    return {
      ok: false,
      message: "This workbook is too large to email (limit about 2.5 MB). Use Copy share link instead.",
    };
  }
  return { ok: true };
}

export function bytesToBase64(bytes) {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

/** Builds the JSON body for the email service. replyTo is the signed-in sender, so replies reach them. */
export function buildMailPayload({ from, to, replyTo, senderName, subject, fileName, contentBase64 }) {
  const sender = String(senderName ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 80) || replyTo;
  const title = cleanSubject(subject, "ALIMXL Workbook");
  const text =
    `${sender} (${replyTo}) sent you the workbook "${title}" from ALIMXL.\n\n` +
    `The file is attached. Reply to this email to answer ${sender}.`;
  const html =
    `<p><strong>${escapeHtml(sender)}</strong> (${escapeHtml(replyTo)}) sent you the workbook ` +
    `&ldquo;${escapeHtml(title)}&rdquo; from ALIMXL.</p>` +
    `<p>The file is attached. Reply to this email to answer ${escapeHtml(sender)}.</p>`;
  return {
    from,
    to,
    reply_to: [replyTo],
    subject: title,
    text,
    html,
    attachments: [{ filename: safeAttachmentName(fileName || title), content: contentBase64 }],
  };
}
