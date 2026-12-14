import { connection, NextResponse } from "next/server";
import { readSession } from "../../../../lib/auth-session";
import { getSupabaseAdmin } from "../../../../lib/auth-db";
import { resolveCloudTier } from "../../../../lib/cloud-access";
import { limitsForTier } from "../../../../lib/cloud-limits.mjs";
import {
  MAIL_DAILY_RECIPIENTS,
  buildMailPayload,
  checkAttachment,
  parseRecipients,
} from "../../../../lib/share-mail.mjs";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const MAX_REQUEST_CHARS = 3_700_000;

function fail(error: string, status: number, code?: string) {
  return NextResponse.json(code ? { error, code } : { error }, { status, headers: NO_STORE });
}

/** Sends the workbook as an email attachment through Resend. Pro, signed-in users only. */
export async function POST(request: Request) {
  await connection();
  const session = await readSession();
  if (!session) return fail("Please sign in.", 401);

  const resolved = await resolveCloudTier(session.email);
  if ("error" in resolved) return resolved.error;
  if (!limitsForTier(resolved.tier)) return fail("Sending by email is a Pro feature.", 403, "pro-required");

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!apiKey || !from) return fail("Email sending is not set up on the server yet.", 503, "mail-not-configured");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_REQUEST_CHARS) return fail("This workbook is too large to email.", 413);

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("Could not read the request.", 400);
  }
  if (text.length > MAX_REQUEST_CHARS) return fail("This workbook is too large to email.", 413);

  let body: { to?: unknown; subject?: unknown; fileName?: unknown; contentBase64?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("Could not read the request.", 400);
  }

  const recipients = parseRecipients(body?.to);
  if (!recipients.ok) return fail(recipients.message, 400);
  const attachment = checkAttachment(body?.contentBase64);
  if (!attachment.ok) return fail(attachment.message, 400);

  const db = getSupabaseAdmin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const used = await db.from("share_mail_log").select("recipients").eq("user_id", session.id).gte("created_at", since);
  if (used.error) {
    console.error("[share-mail] quota check failed:", used.error);
    return fail("Could not send the email.", 500);
  }
  const sentToday = (used.data ?? []).reduce((sum, row) => sum + Number(row.recipients ?? 0), 0);
  if (sentToday + recipients.recipients.length > MAIL_DAILY_RECIPIENTS) {
    return fail(
      `Daily email limit reached (${MAIL_DAILY_RECIPIENTS} recipients in 24 hours). Try again later.`,
      429,
      "quota-mail",
    );
  }

  const payload = buildMailPayload({
    from,
    to: recipients.recipients,
    replyTo: session.email,
    senderName: session.name,
    subject: typeof body?.subject === "string" ? body.subject : "",
    fileName: typeof body?.fileName === "string" ? body.fileName : "",
    contentBase64: body?.contentBase64 as string,
  });

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[share-mail] could not reach the provider:", error);
    return fail("Could not reach the email service.", 502);
  }
  if (!response.ok) {
    console.error("[share-mail] provider rejected the message:", response.status, (await response.text()).slice(0, 500));
    return fail("The email service rejected the message. Please try again later.", 502);
  }

  const logged = await db
    .from("share_mail_log")
    .insert({ user_id: session.id, recipients: recipients.recipients.length });
  if (logged.error) console.error("[share-mail] log failed:", logged.error);

  return NextResponse.json({ ok: true, sent: recipients.recipients }, { headers: NO_STORE });
}
