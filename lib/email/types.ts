export type EmailAddress = { name?: string; address: string };

export type EmailStatus = "draft" | "queued" | "sent" | "failed";

export type EmailDraft = {
  id: string;
  userId: string;
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  html: string;
  text?: string;
  status: EmailStatus;
  createdAt: string;
  updatedAt: string;
};

export interface EmailProvider {
  send(message: EmailDraft): Promise<{ providerMessageId: string }>;
}
