export const MAIL_MAX_ATTACH_BYTES: number;
export const MAIL_MAX_RECIPIENTS: number;
export const MAIL_DAILY_RECIPIENTS: number;

export function parseRecipients(
  input: unknown,
): { ok: true; recipients: string[] } | { ok: false; message: string };
export function safeAttachmentName(name: unknown): string;
export function cleanSubject(value: unknown, fallback: string): string;
export function escapeHtml(text: unknown): string;
export function decodedSize(base64: string): number;
export function checkAttachment(base64: unknown): { ok: true } | { ok: false; message: string };
export function bytesToBase64(bytes: Uint8Array): string;

export interface MailPayload {
  from: string;
  to: string[];
  reply_to: string[];
  subject: string;
  text: string;
  html: string;
  attachments: { filename: string; content: string }[];
}
export function buildMailPayload(args: {
  from: string;
  to: string[];
  replyTo: string;
  senderName: string;
  subject: string;
  fileName: string;
  contentBase64: string;
}): MailPayload;
